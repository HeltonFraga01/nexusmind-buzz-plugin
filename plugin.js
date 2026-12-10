const Fu="127.0.0.1",Ou=`http://${Fu}:4199`,Du="~/.buzz/.scratch/router-telemetry.jsonl";function Ut(a){if(!a)return null;try{return JSON.parse(a)}catch{return null}}async function Nt(a,t){var e;if(!((e=a?.host)!=null&&e.spawn))throw new Error("ctx.host.spawn indispon\xEDvel neste runtime.");const o=["import os, sys, subprocess","script = os.path.expanduser('~/.buzz/REPOS/nexusmind-buzz-plugin/scripts/local_router.py')",`cmd = [sys.executable, script] + ${JSON.stringify(t)}`,"res = subprocess.run(cmd, capture_output=True, text=True)","print(res.stdout or res.stderr)","sys.exit(res.returncode)"].join(`
`);let n="";const r=await a.host.spawn("python",{args:[o],onStdout:i=>{n+=i}});return{code:Number(await r.exited),stdout:n.trim()}}async function Go(a){try{const{stdout:t}=await Nt(a,["--health-json"]),e=Ut(t),o=e?.body;return e!=null&&e.ok&&e?.status===200&&o!=null&&o.ok?{online:!0,service:o.service,version:o.version||"2.0",pid:o.pid,uptime_sec:o.uptime_sec,stats:o.stats,open_circuits:o.open_circuits||{},open_provider_circuits:o.open_provider_circuits||{},vip_sticky_policy:o.vip_sticky_policy,discovery_report:o.discovery_report||null,manualTierGroups:Array.isArray(o.manualTierGroups)?o.manualTierGroups:[],tierFallbackGroups:o.tierFallbackGroups||{}}:{online:!1,open_circuits:{},open_provider_circuits:{},tierFallbackGroups:{},error:e?.error||"Roteador local offline na porta 4199"}}catch(t){return{online:!1,open_circuits:{},open_provider_circuits:{},tierFallbackGroups:{},error:t?.message||"Roteador local offline na porta 4199"}}}async function vo(a){var t;try{const{stdout:e}=await Nt(a,["--metrics-json"]),o=Ut(e),n=o?.body;if(o!=null&&o.ok&&o?.status===200&&n!=null&&n.ok)return{online:!0,window_size:Number(n.window_size||0),ok_count:Number(n.ok_count||0),failed_count:Number(n.failed_count||0),success_rate_pct:Number(n.success_rate_pct??100),hops_recovered:Number(n.hops_recovered||0),p50_latency_ms:Number(n.p50_latency_ms||0),by_tier:n.by_tier||{},by_model:n.by_model||{},absorbed_errors:n.absorbed_errors||{},open_circuits:n.open_circuits||{},open_provider_circuits:n.open_provider_circuits||{},recent_events:Array.isArray(n.recent_events)?n.recent_events:[]}}catch{}if(typeof((t=a?.host)==null?void 0:t.readFile)=="function")for(const e of[Du,"/Users/heltonfraga/.buzz/.scratch/router-telemetry.jsonl"])try{const o=await a.host.readFile(e);if(!o)continue;const n=(typeof o=="string"?o:new TextDecoder().decode(o)).split(`
`).filter(u=>u.trim().length>0).slice(-300),r=[];for(const u of n){const g=Ut(u);g&&r.push(g)}const i=r.filter(u=>Number(u.status)===200).length,l=r.filter(u=>Number(u.status)===200&&Number(u.hop)>0).length,d=r.map(u=>Number(u.latency_ms||0)).filter(u=>u>0).sort((u,g)=>u-g),s=d.length>0?d[Math.floor(d.length/2)]:0,c={},m={},p={};for(const u of r){const g=String(u.requested_model||"unknown");if(c[g]=(c[g]||0)+1,u.actual_model){const y=`${u.actual_model} (${u.provider||"nexusmind"})`;m[y]=(m[y]||0)+1}for(const y of u.failed_attempts||[]){const v=`${y.model} HTTP ${y.status}`;p[v]=(p[v]||0)+1}}return{online:!1,window_size:r.length,ok_count:i,failed_count:r.length-i,success_rate_pct:r.length>0?Math.round(i/r.length*1e4)/100:100,hops_recovered:l,p50_latency_ms:s,by_tier:c,by_model:m,absorbed_errors:p,open_circuits:{},open_provider_circuits:{},recent_events:r.slice(-20).reverse()}}catch{}return{online:!1,window_size:0,ok_count:0,failed_count:0,success_rate_pct:100,hops_recovered:0,p50_latency_ms:0,by_tier:{},by_model:{},absorbed_errors:{},open_circuits:{},open_provider_circuits:{},recent_events:[]}}async function Hi(a){try{const{stdout:t}=await Nt(a,["--reset-circuits"]),e=Ut(t),o=e?.body;return e!=null&&e.ok&&e?.status===200&&o!=null&&o.ok?{ok:!0,message:`Circuitos limpos: ${o.models_cleared??0} modelo(s) e ${o.providers_cleared??0} provedor(es).`}:{ok:!1,message:e?.error||"Falha ao limpar circuitos."}}catch(t){return{ok:!1,message:t?.message||"Roteador local n\xE3o respondeu."}}}async function Uu(a){try{const{code:t}=await Nt(a,["--start-daemon"]);if(t!==0)return{ok:!1,message:`Falha ao iniciar roteador (exit ${t}).`};await new Promise(o=>setTimeout(o,900));const e=await Go(a);return e.online?{ok:!0,message:`Roteador Local v${e.version||"2.0"} ativo na porta 4199 (PID ${e.pid||"-"}).`}:{ok:!1,message:"Processo disparado, mas /health ainda n\xE3o respondeu. Verifique ~/.buzz/.scratch/local-router.log."}}catch(t){return{ok:!1,message:`Erro ao iniciar roteador: ${t?.message||String(t)}`}}}async function Lu(a){try{const{code:t}=await Nt(a,["--stop-daemon"]);return t===0?{ok:!0,message:"Roteador local parado."}:{ok:!1,message:`Falha ao parar roteador (exit ${t}).`}}catch(t){return{ok:!1,message:`Erro ao parar roteador: ${t?.message||String(t)}`}}}async function Ji(a){try{const{code:t,stdout:e}=await Nt(a,["--register-provider"]);return t===0?{ok:!0,message:"Provedor nexusmind_router registrado no Goose e no Pi."}:{ok:!1,message:`Falha ao registrar provedor (exit ${t}): ${e.slice(0,140)}`}}catch(t){return{ok:!1,message:`Erro ao registrar provedor: ${t?.message||String(t)}`}}}async function Ru(a,t={}){try{const e=["--discover-and-eval","--max-models",String(t.maxModels??80)];t.force&&e.push("--force");const{code:o,stdout:n}=await Nt(a,e),r=Ut(n);return o===0&&r!=null&&r.ok?{ok:!0,report:r,message:`Descoberta 4 APIs conclu\xEDda: ${r.totalCatalog4Apis??0} modelos no cat\xE1logo, ${r.activeCandidates??0} ativos, ${r.approvedCount??0} aprovados (${r.autoApprovedCount??0} Auto \xB7 ${r.vipApprovedCount??0} VIP).`}:{ok:!1,message:`Falha na descoberta/eval (exit ${o}): ${n.slice(0,140)}`}}catch(e){return{ok:!1,message:`Erro ao descobrir/testar modelos: ${e?.message||String(e)}`}}}async function qu(a){try{const{code:t,stdout:e}=await Nt(a,["--install-launchagent"]),o=Ut(e);return t===0&&o!=null&&o.ok?{ok:!0,message:o.loaded?`LaunchAgent instalado e ativo (${o.label}). Sobrevive a rein\xEDcios do Mac.`:`Plist gravado em ${o.plist_path}. Execute launchctl bootstrap se necess\xE1rio.`}:{ok:!1,message:`Falha ao instalar LaunchAgent (exit ${t}).`}}catch(t){return{ok:!1,message:`Erro ao instalar LaunchAgent: ${t?.message||String(t)}`}}}async function Qi(a,t){const e=Date.now();try{const{stdout:o}=await Nt(a,["--probe-tier",t]),n=Ut(o),r=n?.headers||{};return{tier:t,ok:!!(n!=null&&n.ok&&n?.status===200),status:Number(n?.status||0),actualModel:r["x-nexusmind-actual-model"]||null,provider:r["x-nexusmind-provider"]||null,hop:Number(r["x-nexusmind-fallback-hop"]||0),latencyMs:Number(n?.latency_ms||Date.now()-e),error:n!=null&&n.ok?void 0:String(n?.error||`HTTP ${n?.status||"ERR"}`).slice(0,140)}}catch(o){return{tier:t,ok:!1,status:0,actualModel:null,provider:null,hop:0,latencyMs:Date.now()-e,error:o?.message||"Falha de comunica\xE7\xE3o com roteador local"}}}async function ju(a,t){const e=Date.now(),{stdout:o}=await Nt(a,["--probe-quality-tier",t]),n=Ut(o);return!n||typeof n!="object"?{ok:!1,status:0,body:null,headers:{},latencyMs:Date.now()-e,error:o?o.slice(0,180):"Resposta inv\xE1lida do roteador local"}:{ok:!!(n.ok&&Number(n.status)>=200&&Number(n.status)<300),status:Number(n.status||0),body:n.body,headers:n.headers||{},latencyMs:Number(n.latency_ms||Date.now()-e),error:n.error?String(n.error):void 0}}async function Xi(a,t,e){try{const{code:o,stdout:n}=await Nt(a,["--set-tier-ladder",t,JSON.stringify(e)]),r=Ut(n);return o===0&&r!=null&&r.ok?{ok:!0,message:`Escada manual salva para ${t} (${e.length} modelo${e.length===1?"":"s"}). Roteador atualizado ao vivo.`}:{ok:!1,message:r?.error||`Falha ao salvar escada (exit ${o}): ${n.slice(0,140)}`}}catch(o){return{ok:!1,message:`Erro ao salvar escada manual: ${o?.message||String(o)}`}}}async function Bu(a,t){try{const{code:e,stdout:o}=await Nt(a,["--clear-tier-ladder",t]),n=Ut(o);return e===0&&n!=null&&n.ok?{ok:!0,message:`Tier ${t} restaurado para ordena\xE7\xE3o autom\xE1tica.`}:{ok:!1,message:n?.error||`Falha ao restaurar tier (exit ${e}).`}}catch(e){return{ok:!1,message:`Erro ao restaurar tier: ${e?.message||String(e)}`}}}async function Ku(a,t,e){try{const{code:o,stdout:n}=await Nt(a,["--qualify-model",t,e]),r=Ut(n);return o===0&&r!=null&&r.ok?{ok:!0,model:String(r.model||t),provider:String(r.provider||e),online:!!r.online,toolCallOk:!!r.toolCallOk,schemaFidelity:Number(r.schemaFidelity||0),evalApproved:!!r.evalApproved,evalScore:Number(r.evalScore||0),tierScores:r.tierScores||{},latencyMs:typeof r.latencyMs=="number"?r.latencyMs:null,policyState:r.policyState,qualifiedTiers:Array.isArray(r.qualifiedTiers)?r.qualifiedTiers:[],error:r.error||null,testedAt:r.testedAt}:{ok:!1,model:t,provider:e,online:!1,toolCallOk:!1,schemaFidelity:0,evalApproved:!1,evalScore:0,latencyMs:null,qualifiedTiers:[],error:r?.error||`Falha na qualifica\xE7\xE3o (exit ${o}): ${n.slice(0,120)}`}}catch(o){return{ok:!1,model:t,provider:e,online:!1,toolCallOk:!1,schemaFidelity:0,evalApproved:!1,evalScore:0,latencyMs:null,qualifiedTiers:[],error:o?.message||"Erro ao executar teste de qualifica\xE7\xE3o"}}}const Yi={"tier/vip-iris":"group/vip-iris","tier/diretoria":"group/vip-leadership"},Zi=["~/.buzz/.scratch/model-control-plane.json","/Users/heltonfraga/.buzz/.scratch/model-control-plane.json"],es="nexusmind_vip_policy_v1",Wu="/Users/heltonfraga/.buzz/.scratch/nexusmind-routing-policy.json",Jn=["gpt-6.1-terra","claude-sonnet-4-6","claude-sonnet-5-5","claude-opus-4-6","claude-opus-4-6-thinking","claude-opus-5-5"],Vo=["OrgFy Iris","OrgFy Bento","Conselho *"],Qn=["claude-sonnet-4-6","claude-sonnet-5-5","claude-opus-4-6","gpt-6.1-terra"],Xn={version:1,vipModels:[...Jn],blockedModels:[],vipAgentPatterns:[...Vo],vipFallbackChain:[...Qn],autoProtectAnthropic:!0,explicitAutoOverrides:[]};function Ct(a){return String(a||"").trim().toLowerCase()}function ut(a){const t=new Set,e=[];for(const o of a){const n=String(o||"").trim();if(!n)continue;const r=n.toLowerCase();t.has(r)||(t.add(r),e.push(n))}return e}function Gu(a,t){const e=Ct(a);return e?t==="nexusmind_anthropic"?!0:e==="gpt-6.1-terra"||e.startsWith("claude-opus")||e.startsWith("claude-sonnet-5")||e==="claude-sonnet-4-6"||e.startsWith("gpt-6")||e.startsWith("gpt-5"):!1}function sa(){var a,t,e,o;try{const n=(t=(a=globalThis?.localStorage)==null?void 0:a.getItem)==null?void 0:t.call(a,es);if(!n){const i=[];try{const l=(o=(e=globalThis?.localStorage)==null?void 0:e.getItem)==null?void 0:o.call(e,"nexusmind_routing_policy");if(l){const d=JSON.parse(l);Array.isArray(d?.autoAssignBlocked)&&i.push(...d.autoAssignBlocked.map(String))}}catch{}return{...Xn,blockedModels:ut(i)}}const r=JSON.parse(n);return{version:1,vipModels:Array.isArray(r?.vipModels)?ut(r.vipModels):[...Jn],blockedModels:Array.isArray(r?.blockedModels)?ut(r.blockedModels):[],vipAgentPatterns:Array.isArray(r?.vipAgentPatterns)&&r.vipAgentPatterns.length>0?ut([...r.vipAgentPatterns,"OrgFy Bento"]):[...Vo],vipFallbackChain:Array.isArray(r?.vipFallbackChain)&&r.vipFallbackChain.length>0?ut(r.vipFallbackChain):[...Qn],autoProtectAnthropic:r?.autoProtectAnthropic!==!1,explicitAutoOverrides:Array.isArray(r?.explicitAutoOverrides)?ut(r.explicitAutoOverrides):[]}}catch{return{...Xn}}}async function ho(a,t,e){var o,n,r,i;const l={version:1,vipModels:ut(t.vipModels||[]),blockedModels:ut(t.blockedModels||[]),vipAgentPatterns:ut(t.vipAgentPatterns||Vo),vipFallbackChain:ut(t.vipFallbackChain||Qn),autoProtectAnthropic:t.autoProtectAnthropic!==!1,explicitAutoOverrides:ut(t.explicitAutoOverrides||[])};let d=Array.isArray(e)?ut(e):[];if(!Array.isArray(e))try{const u=(n=(o=globalThis?.localStorage)==null?void 0:o.getItem)==null?void 0:n.call(o,"nexusmind_disabled_models");if(u){const g=JSON.parse(u);Array.isArray(g)&&(d=ut(g.map(String)))}}catch{}try{(i=(r=globalThis?.localStorage)==null?void 0:r.setItem)==null||i.call(r,es,JSON.stringify(l))}catch{}const s={updatedAt:new Date().toISOString(),vipModels:l.vipModels,blockedModels:ut([...l.blockedModels,...d]),disabledModels:d,vipPolicy:l},c=JSON.stringify(s,null,2)+`
`,m=a?.host;let p=!1;if(typeof m?.writeFile=="function")try{await m.writeFile(Wu,c),p=!0}catch{}if(!p&&typeof m?.spawn=="function")try{const u=["import os","path = os.path.expanduser('~/.buzz/.scratch/nexusmind-routing-policy.json')","os.makedirs(os.path.dirname(path), exist_ok=True)",`data = ${JSON.stringify(c)}`,"tmp = path + '.tmp'","with open(tmp, 'w', encoding='utf-8') as f: f.write(data)","os.replace(tmp, path)"].join(`
`);await(await m.spawn("python",{args:[u]})).exited}catch{}}function la(a,t=Xn){const e=Ct(a);if(!e)return!1;for(const o of t.vipAgentPatterns||Vo){const n=Ct(o);if(n){if(n.endsWith("*")){const r=n.slice(0,-1).trim();if(r&&(e.startsWith(r)||e.includes(r)))return!0}else if(e===n||e.includes(n))return!0}}return!1}function qa(a,t,e,o){const n=Ct(a);return!n||(o||[]).some(r=>Ct(r)===n)||(e.blockedModels||[]).some(r=>Ct(r)===n)?"blocked":(e.explicitAutoOverrides||[]).some(r=>Ct(r)===n)?"auto":(e.vipModels||[]).some(r=>Ct(r)===n)||e.autoProtectAnthropic&&t==="nexusmind_anthropic"?"vip":"auto"}function Ho(a,t,e){const o=Ct(t),n=d=>(d||[]).filter(s=>Ct(s)!==o),r=n(a.vipModels),i=n(a.blockedModels),l=n(a.explicitAutoOverrides);return e==="vip"?r.push(t):e==="blocked"?i.push(t):l.push(t),{...a,vipModels:ut(r),blockedModels:ut(i),explicitAutoOverrides:ut(l)}}function Yn(a,t){let e={...a,autoProtectAnthropic:!0,vipModels:ut([...a.vipModels,...Jn])};for(const o of t||[])Gu(o.id,o.primaryGroup)&&(e=Ho(e,o.id,"vip"));return e}function Jo(a,t){const e=String(t||"").trim();if(!e)return a;const o=Ct(e);return(a.vipAgentPatterns||[]).some(n=>Ct(n)===o)?{...a,vipAgentPatterns:a.vipAgentPatterns.filter(n=>Ct(n)!==o)}:{...a,vipAgentPatterns:ut([...a.vipAgentPatterns,e])}}function Qo(a){if(!Array.isArray(a))return[];const t=new Set,e=[];for(const o of a){if(!o||typeof o!="object")continue;const n=String(o.model||"").trim(),r=String(o.provider||"").trim()||"nexusmind_openai";if(!n)continue;const i=`${n.toLowerCase()}::${r.toLowerCase()}`;t.has(i)||(t.add(i),e.push({model:n,provider:r,...typeof o.score=="number"?{score:o.score}:{},...typeof o.manual=="boolean"?{manual:o.manual}:{}}))}return e}function ts(a){const t=(a&&typeof a=="object"?a.tierFallbackGroups:null)||{};return{"tier/vip-iris":Qo(t["group/vip-iris"]),"tier/diretoria":Qo(t["group/vip-leadership"]),manualTierGroups:Array.isArray(a?.manualTierGroups)?a.manualTierGroups.map(String):[],updatedAt:typeof a?.updatedAt=="string"?a.updatedAt:void 0}}function as(a,t,e){const o=a&&typeof a=="object"?{...a}:{},n=o.tierFallbackGroups&&typeof o.tierFallbackGroups=="object"?{...o.tierFallbackGroups}:{},r=Qo(e).map(l=>({...l,manual:!0}));n[t]=r;const i=new Set(Array.isArray(o.manualTierGroups)?o.manualTierGroups.map(String):[]);return i.add(t),{...o,updatedAt:new Date().toISOString(),manualTierGroups:Array.from(i),tierFallbackGroups:n}}function os(a,t){const e=String(a||"").split(/[,\n]+/).map(r=>r.trim()).filter(Boolean),o=new Set,n=[];for(const r of e){let i=r,l="";const d=r.match(/^(.+?)\s*\(([^)]+)\)\s*$/);if(d)i=d[1].trim(),l=d[2].trim();else if(r.includes("@")&&!r.startsWith("@")){const[c,m]=r.split("@",2);i=c.trim(),l=m.trim()}if(!i)continue;l||(l=String(t(i)||"nexusmind_openai").trim()),l.startsWith("nexusmind_")||(l=`nexusmind_${l}`);const s=i.toLowerCase();o.has(s)||(o.add(s),n.push({model:i,provider:l,manual:!0}))}return n}async function ns(a){const t=a?.host;if(typeof t?.readFile=="function")for(const e of Zi)try{const o=await t.readFile(e);if(!o)continue;const n=typeof o=="string"?o:new TextDecoder().decode(o),r=JSON.parse(n);if(r&&typeof r=="object")return r}catch{}if(typeof t?.spawn=="function")try{const e=["import os","p = os.path.expanduser('~/.buzz/.scratch/model-control-plane.json')","print(open(p, 'r', encoding='utf-8').read()) if os.path.exists(p) else print('')"].join(`
`);let o="";await(await t.spawn("python",{args:[e],onStdout:r=>{o+=r}})).exited;const n=o.trim();if(n){const r=JSON.parse(n);if(r&&typeof r=="object")return r}}catch{}return null}async function rs(a){const t=await ns(a);return t?ts(t):null}async function is(a,t,e){const o=Yi[t],n=Qo(e).map(i=>({model:i.model,provider:i.provider}));if(n.length===0)return{ok:!1,message:`Informe ao menos 1 modelo para ${t}.`,groupKey:o};const r=a?.host;if(typeof r?.spawn=="function"){const i=await Xi(a,o,n);return{ok:i.ok,message:i.message,groupKey:o}}if(typeof r?.writeFile=="function")try{const i=await ns(a)||{},l=as(i,o,n);return await r.writeFile(Zi[1],JSON.stringify(l,null,2)+`
`),{ok:!0,message:`Escada ${t} (${o}) gravada em model-control-plane.json (${n.length} modelos).`,groupKey:o}}catch(i){return{ok:!1,message:`Erro ao gravar model-control-plane.json: ${i?.message||i}`,groupKey:o}}return{ok:!1,message:"Host indispon\xEDvel para gravar model-control-plane.json.",groupKey:o}}const Xo=48e3;function ss(a,t=Xo){const e=String(a??""),o=Math.max(256,Math.floor(Number(t)||Xo));if(e.length<=o)return e;const n=p=>`

[... ${p} caracteres centrais omitidos para respeitar o limite de ${o} chars ...]

`,r=n(e.length),i=Math.max(64,o-r.length),l=Math.floor(i*.4),d=i-l,s=Math.max(0,e.length-l-d),c=n(s),m=e.slice(0,l)+c+e.slice(e.length-d);return m.length<=o?m:m.slice(0,o)}function Wt(a){const t=String(a||"").trim().toLowerCase();return t.includes(":free")||t.includes("-free")||t.includes("/free")||t.endsWith("free")||t.startsWith("pol/")||t.startsWith("pollinations/")}function ft(a){const t=String(a||"").trim().toLowerCase();return t?t==="haiku"||t==="flash"||t==="nex-n2-pro"||t==="grok-4.5"||t==="grok-4.5-latest"||t.startsWith("pol/")||t.startsWith("pollinations/")||t.includes("pol/community/")||t.includes("pollinations/community/")||t.includes("gemini-3.8-flash-medium")||t.includes("gemini-4-hydrogen-medium")||t.includes("mistral-large-4-1t-a52b")||t.includes("gemini-3-pro-low")||t.includes("gemini-3-pro-high")||t.includes("claude-sonnet-5-5")||t.includes("claude-opus-5-5")||t.includes("minimax-m3.1-flash")||t.startsWith("auto/")||t.includes("tab_flash")||t.includes("tab_jump")||t.includes("autocomplete")||t.includes("fim-")||t.includes("embedding")||t.includes("rerank")||t.includes("whisper")||t.includes("tts")||t.includes("imagen")||t.includes("-image")||t.includes("dall-e")||t.includes("moderation")||t.includes("safety-guard")||t.endsWith(":batch"):!0}function Yo(a,t){const e=String(a||"").toLowerCase();let o=55,n=50;return/(opus|gpt-5|gpt-6|claude-sonnet-5|claude-opus-5|gemini-3\.?5?-pro|gemini-2\.5-pro|grok-4\.5)/.test(e)?o=92:/(claude-sonnet-4-6|sonnet|deepseek-r1|deepseek-v3|qwen3-coder|mistral-large|grok-4|codestral)/.test(e)?o=84:/(gemini-3\.8-flash|gemini-2\.5-flash|haiku|flash|devstral|nemotron|kimi)/.test(e)?o=74:/(mini|lite|nano|8b|7b|3b)/.test(e)&&(o=58),t==="decision"||t==="tier1_fast"?/(flash|haiku|mini|fast|lite|gemma|devstral)/.test(e)?n=95:/(sonnet|mistral-large)/.test(e)?n=70:/(opus|thinking|r1)/.test(e)&&(n=35):t==="tier2_balanced"?/(claude-sonnet-4-6|sonnet|mistral-large|gemini-3\.8-flash-medium|grok-4|qwen3-coder)/.test(e)?n=95:/(pro|opus|flash)/.test(e)&&(n=75):t==="tier3_frontier"?/(opus|gpt-5|gpt-6|claude-sonnet-5|gemini-3\.?5?-pro|grok-4\.5)/.test(e)?n=98:/(sonnet-4-6|thinking|reasoning|mistral-large)/.test(e)?n=82:/(nano|tiny|mini|lite)/.test(e)&&(n=25):t==="reasoning"&&(/(thinking|reasoning|r1|opus-4-6|opus-5|o3|gpt-5)/.test(e)?n=98:/(sonnet|pro|grok-4)/.test(e)&&(n=75)),{capability:o,tierMatch:n}}function Vu(){var a,t;try{const e=(t=(a=globalThis?.localStorage)==null?void 0:a.getItem)==null?void 0:t.call(a,"nexusmind_disabled_models");if(!e)return new Set;const o=JSON.parse(e);return Array.isArray(o)?new Set(o.map(n=>String(n))):new Set}catch{return new Set}}async function ls(a,t,e){const o=a?.host;if(typeof o?.request!="function")return{online:!1,latencyMs:null,error:"ctx.host.request indispon\xEDvel"};const n=e.platformKey==="anthropic"||e.id==="nexusmind_anthropic",r=n?"https://api.nexusmind.digital/v1/messages":"https://api.nexusmind.digital/v1/chat/completions",i=n?{"x-api-key":e.defaultKey,Authorization:`Bearer ${e.defaultKey}`,"anthropic-version":"2023-06-01","Content-Type":"application/json","User-Agent":"BuzzDesktop/NexusMindRouter"}:{Authorization:`Bearer ${e.defaultKey}`,"Content-Type":"application/json","User-Agent":"BuzzDesktop/NexusMindRouter"},l=Date.now();try{const d=n?{model:t,messages:[{role:"user",content:"ok"}],max_tokens:16,tools:[{name:"ping",description:"healthcheck",input_schema:{type:"object",properties:{}}}]}:{model:t,messages:[{role:"user",content:"ok"}],max_tokens:5,tools:[{type:"function",function:{name:"ping",description:"healthcheck",parameters:{type:"object",properties:{}}}}]},s=await o.request({url:r,method:"POST",headers:i,body:JSON.stringify(d),timeoutMs:9e3}),c=Date.now()-l;return s?.status>=200&&s?.status<300?{online:!0,latencyMs:c}:{online:!1,latencyMs:c,error:`HTTP ${s?.status??"err"}`}}catch(d){return{online:!1,latencyMs:Date.now()-l,error:String(d?.message||d).slice(0,100)}}}async function yo(a,t,e={}){var o,n;const r=e.tier||"tier2_balanced";let i={};try{const h=(n=(o=globalThis?.localStorage)==null?void 0:o.getItem)==null?void 0:n.call(o,"nexusmind_routing_policy");h&&(i=JSON.parse(h)||{})}catch{}const l=!!e.is_vip,d=l?!1:e.prefer_free!==void 0?!!e.prefer_free:!!i.forceFree,s=l?!0:e.avoid_free!==!1&&!d,c=Math.max(1,Math.min(8,Number(e.max_probes||5))),m=Vu(),p=new Set((i.autoAssignBlocked||[]).map(h=>String(h||"").trim().toLowerCase()).filter(Boolean)),u=new Set([...(e.exclude_models||[]).map(h=>String(h||"").trim().toLowerCase()).filter(Boolean),...p]),g=a?.host,y=new Map;if(typeof g?.request=="function"&&await Promise.all(Object.values(t).filter(h=>!!h.defaultKey).map(async h=>{try{const C=await g.request({url:"https://api.nexusmind.digital/v1/models",method:"GET",headers:{Authorization:`Bearer ${h.defaultKey}`,"User-Agent":"BuzzDesktop/NexusMindRouter"},timeoutMs:8e3});if(C?.status>=200&&C?.status<300&&C!=null&&C.body){const b=JSON.parse(C.body);for(const w of Array.isArray(b?.data)?b.data:[]){const _=String(w?.id||"").trim();!_||ft(_)||m.has(_)||u.has(_.toLowerCase())||y.has(_)||y.set(_,{id:_,group:h})}}}catch{}})),y.size===0)for(const h of Object.values(t))!m.has(h.defaultModel)&&!u.has(h.defaultModel.toLowerCase())&&y.set(h.defaultModel,{id:h.defaultModel,group:h});let v=Array.from(y.values());if(d){const h=v.filter(C=>Wt(C.id));h.length>0&&(v=h)}else if(s){const h=v.filter(C=>!Wt(C.id));h.length>0&&(v=h)}const f=v.map(h=>{const{capability:C,tierMatch:b}=Yo(h.id,r),w=b*.65+C*.35;return{...h,capability:C,tierMatch:b,preScore:w}}).sort((h,C)=>C.preScore-h.preScore).slice(0,c),x=await Promise.all(f.map(async h=>{const C=await ls(a,h.id,h.group),b=r==="decision"||r==="tier1_fast"?8:3.5,w=C.latencyMs!==null?Math.min(35,C.latencyMs/1e3*b):35,_=C.online?Number((h.preScore-w).toFixed(2)):-1;return{model:h.id,group:h.group.id,platform:h.group.platformKey,tierMatch:h.tierMatch,capabilityScore:h.capability,latencyMs:C.latencyMs,combinedScore:_,online:C.online,isFree:Wt(h.id),error:C.error}}));x.sort((h,C)=>h.online!==C.online?h.online?-1:1:C.combinedScore!==h.combinedScore?C.combinedScore-h.combinedScore:(h.latencyMs??999999)-(C.latencyMs??999999));const S=x.find(h=>h.online)||null;return{ok:!!S,tier:r,selectedModel:S?.model||null,selectedGroup:S?.group||null,selectedPlatform:S?.platform||null,selectedLatencyMs:S?.latencyMs??null,selectedScore:S?.combinedScore??null,candidatesTested:x.length,ranking:x,message:S?`Melhor modelo para '${r}': ${S.model} (${S.group}, ${S.latencyMs}ms, score ${S.combinedScore}).`:`Nenhum dos ${x.length} modelos testados respondeu HTTP 200 para '${r}'.`}}async function ds(a,t,e){var o,n,r;const i=e.is_vip??la(e.agente,sa()),l=await yo(a,t,{...e,is_vip:i});if(!l.ok||!l.selectedModel)return{...l,applied:!1,agentKey:null,previousModel:null};const d=a?.agents,s=((o=d?.snapshot)==null?void 0:o.call(d))||{},c=[...s.running||[],...s.agents||[]],m=String(e.agente||"").trim().toLowerCase(),p=c.find(y=>String(y?.key||"").toLowerCase()===m||String(y?.name||"").toLowerCase()===m||String(y?.name||"").toLowerCase().includes(m));if(!p||typeof d?.save!="function")return{...l,applied:!1,agentKey:p?.key||null,previousModel:((n=p?.config)==null?void 0:n.model)||null,message:`${l.message} (Agente '${e.agente}' n\xE3o encontrado ou ctx.agents.save indispon\xEDvel).`};const u=((r=p?.config)==null?void 0:r.model)||null,g={...p.config&&typeof p.config=="object"?p.config:{},model:l.selectedModel,provider:l.selectedGroup||"nexusmind_antigravity"};return await d.save(p.key,{config:g}),{...l,applied:!0,agentKey:p.key,previousModel:u,message:`Agente '${p.name||p.key}' atualizado de '${u||"padr\xE3o"}' para '${l.selectedModel}' (${l.selectedGroup}, ${l.selectedLatencyMs}ms).`}}const us="nexusmind_decisions_config_v1",Hu="/Users/heltonfraga/.buzz/.scratch/nexusmind-decisions-config.json";function Zn(a){var t,e;const o={primaryModel:"claude-sonnet-4-6",fallbackModels:["claude-sonnet-5-5","gemini-2.5-flash","gemini-3.8-flash-medium"],autoRankFallback:!0};try{const n=(e=(t=globalThis?.localStorage)==null?void 0:t.getItem)==null?void 0:e.call(t,us);if(!n)return o;const r=JSON.parse(n),i=String(r?.primaryModel||"").trim(),l=i&&!ft(i)?i:o.primaryModel,d=Array.isArray(r?.fallbackModels)?r.fallbackModels.map(m=>String(m||"").trim()).filter(m=>!!m&&!ft(m)&&m!=="gpt-6.1-terra"&&m!=="grok-4.1-fast"):[],s=d.length>0?d:o.fallbackModels,c=r?.autoRankFallback!==!1;return{primaryModel:l,fallbackModels:s,autoRankFallback:c}}catch{return o}}function Ju(a,t){var e,o;try{(o=(e=globalThis?.localStorage)==null?void 0:e.setItem)==null||o.call(e,us,JSON.stringify(t))}catch{}try{const n=a?.host;typeof n?.writeFile=="function"&&n.writeFile(Hu,JSON.stringify(t,null,2))}catch{}}function cs(a,t,e){const o=String(a||"").toLowerCase(),n=Object.values(t),r=i=>n.find(l=>l.platformKey===i&&l.defaultKey)||n.find(l=>l.platformKey===i);if(o.includes("grok")){const i=t.nexusmind_grok||r("grok");if(i)return i}if(o.includes("claude")){const i=t.nexusmind_anthropic||r("anthropic");if(i)return i}if(o.includes("antigravity")||o.includes("thinking")||o.includes("-high")||o.includes("-medium")||o.includes("-low")){const i=t.nexusmind_antigravity||r("antigravity");if(i)return i}if(o.includes("gemini")){const i=t.nexusmind_gemini||r("gemini")||t.nexusmind_antigravity||r("antigravity");if(i)return i}return t.nexusmind_openai?t.nexusmind_openai:n.find(i=>!!i.defaultKey)||e}function Qu(a){var t,e,o,n;const r=new Set;for(const i of Object.values(a))i!=null&&i.defaultModel&&!ft(i.defaultModel)&&r.add(i.defaultModel);for(const i of["gemini-2.5-flash","gemini-3.8-flash-medium","claude-sonnet-4-6","claude-sonnet-5-5"])r.add(i);try{const i=(e=(t=globalThis?.localStorage)==null?void 0:t.getItem)==null?void 0:e.call(t,"nexusmind_model_ranking");if(i){const l=JSON.parse(i);for(const d of Array.isArray(l?.models)?l.models:[])d!=null&&d.model&&!ft(d.model)&&d?.online!==!1&&!(d!=null&&d.isDisabled)&&!Wt(d.model)&&r.add(String(d.model))}}catch{}try{const i=(n=(o=globalThis?.localStorage)==null?void 0:o.getItem)==null?void 0:n.call(o,"nexusmind_cached_models");if(i){const l=JSON.parse(i);for(const d of Array.isArray(l)?l:[])d!=null&&d.id&&!ft(d.id)&&!Wt(d.id)&&r.add(String(d.id))}}catch{}return Array.from(r)}function Xu(){var a,t;try{const e=(t=(a=globalThis?.localStorage)==null?void 0:a.getItem)==null?void 0:t.call(a,"nexusmind_model_ranking");if(!e)return[];const o=JSON.parse(e);return Array.isArray(o?.models)?o.models.filter(n=>n?.model&&n?.online!==!1&&!(n!=null&&n.isDisabled)&&!Wt(n.model)).slice(0,6).map(n=>String(n.model)):[]}catch{return[]}}function ps(a,t){const e=t.nexusmind_antigravity||Object.values(t)[0],o=e?.defaultModel||"gemini-3.8-flash-medium",n=new Set,r=()=>{for(const d of Array.from(n))try{d()}catch{}},i=a?.react,l=i!=null&&i.createElement?function(){const d=i.createElement,[s,c]=i.useState(()=>Zn()),[m,p]=i.useState(()=>Zn().fallbackModels.join(", ")),[u,g]=i.useState(""),[y,v]=i.useState({busy:!1,text:""}),f=i.useMemo(()=>Qu(t),[]),x=(w,_)=>{c(w),p(w.fallbackModels.join(", ")),Ju(a,w),r(),g(_)},S=()=>{const w=String(s.primaryModel||"").trim()||o,_=m.split(/[,\n]+/).map(T=>T.trim()).filter(T=>!!T&&T.toLowerCase()!==w.toLowerCase());x({primaryModel:w,fallbackModels:Array.from(new Set(_)),autoRankFallback:s.autoRankFallback},`Salvo: ${w} (+ ${_.length} fallback${_.length===1?"":"s"})`)},h=async()=>{v({busy:!0,text:"Testando modelos mais r\xE1pidos no NexusMind..."});try{const w=await yo(a,t,{tier:"decision",max_probes:5});if(w.ok&&w.selectedModel){const _=w.ranking.filter(z=>z.online&&z.model!==w.selectedModel).map(z=>z.model),T=Array.from(new Set([..._,...s.fallbackModels])).filter(z=>z!==w.selectedModel);x({primaryModel:w.selectedModel,fallbackModels:T.slice(0,5),autoRankFallback:!0},`Auto-selecionado: ${w.selectedModel} (${w.selectedLatencyMs}ms)`),v({busy:!1,ok:!0,text:`Online: ${w.selectedModel} (${w.selectedLatencyMs}ms)`})}else v({busy:!1,ok:!1,text:w.message})}catch(w){v({busy:!1,ok:!1,text:`Erro ao testar: ${w?.message||w}`})}},C=async()=>{const w=String(s.primaryModel||"").trim()||o,_=cs(w,t,e);v({busy:!0,text:`Pingando ${w} via ${_.id}...`});const T=await ls(a,w,_);v({busy:!1,ok:T.online,text:T.online?`OK \xB7 ${w} respondeu em ${T.latencyMs}ms (${_.id})`:`FALHA \xB7 ${w} (${T.error||"indispon\xEDvel"}) \u2014 failover autom\xE1tico entrar\xE1 em a\xE7\xE3o se ocorrer em produ\xE7\xE3o.`})},b={width:"100%",boxSizing:"border-box",padding:"8px 10px",borderRadius:"6px",border:"1px solid rgba(255,255,255,0.16)",backgroundColor:"rgba(0,0,0,0.28)",color:"#f3f4f6",fontSize:"12px",fontFamily:"monospace"};return d("div",{style:{display:"flex",flexDirection:"column",gap:"12px",padding:"14px",borderRadius:"10px",border:"1px solid rgba(255,255,255,0.12)",backgroundColor:"rgba(255,255,255,0.03)",maxWidth:"560px",width:"100%",boxSizing:"border-box"}},d("div",{style:{display:"flex",flexDirection:"column",gap:"6px"}},d("label",{style:{fontSize:"12px",fontWeight:"600",color:"#e5e7eb"}},"Modelo Principal (Customiz\xE1vel)"),d("input",{type:"text",value:s.primaryModel,placeholder:"Ex.: gemini-3.8-flash-medium, gpt-6.1-terra, claude-sonnet-5-5",onChange:w=>{g(""),c({...s,primaryModel:w.target.value})},style:b}),d("select",{value:f.includes(s.primaryModel)?s.primaryModel:"",onChange:w=>{w.target.value&&(g(""),c({...s,primaryModel:w.target.value}))},style:{...b,cursor:"pointer"}},d("option",{value:""},"\u2014 Escolher da lista do NexusMind Gateway \u2014"),...f.map(w=>d("option",{key:w,value:w},w)))),d("div",{style:{display:"flex",flexDirection:"column",gap:"6px"}},d("label",{style:{fontSize:"12px",fontWeight:"600",color:"#e5e7eb"}},"Cadeia de Fallback Autom\xE1tico (separados por v\xEDrgula)"),d("input",{type:"text",value:m,placeholder:"gpt-6.1-terra, claude-sonnet-5-5, grok-4.1-fast",onChange:w=>{g(""),p(w.target.value)},style:b})),d("label",{style:{display:"flex",alignItems:"center",gap:"8px",fontSize:"12px",color:"#cbd5e1",cursor:"pointer"}},d("input",{type:"checkbox",checked:s.autoRankFallback,onChange:w=>{g(""),c({...s,autoRankFallback:!!w.target.checked})}}),"Usar Ranking NexusMind automaticamente como failover se principal + fallbacks falharem"),d("div",{style:{display:"flex",alignItems:"center",gap:"8px",flexWrap:"wrap"}},d("button",{type:"button",onClick:S,style:{padding:"7px 14px",borderRadius:"6px",border:"none",backgroundColor:"#10b981",color:"#000",fontSize:"12px",fontWeight:"700",cursor:"pointer"}},"Salvar Modelo"),d("button",{type:"button",onClick:C,disabled:y.busy,style:{padding:"7px 12px",borderRadius:"6px",border:"1px solid rgba(56,189,248,0.45)",backgroundColor:"rgba(56,189,248,0.12)",color:"#38bdf8",fontSize:"12px",fontWeight:"600",cursor:y.busy?"wait":"pointer"}},y.busy?"Testando...":"Testar Modelo"),d("button",{type:"button",onClick:h,disabled:y.busy,style:{padding:"7px 12px",borderRadius:"6px",border:"1px solid rgba(255,255,255,0.16)",backgroundColor:"rgba(255,255,255,0.06)",color:"#e5e7eb",fontSize:"12px",fontWeight:"600",cursor:y.busy?"wait":"pointer"}},"\u26A1 Auto (Melhor Online)")),u&&d("div",{style:{fontSize:"11px",color:"#34d399",fontFamily:"monospace"}},u),y.text&&d("div",{style:{fontSize:"11px",color:y.ok===!1?"#fca5a5":y.ok===!0?"#34d399":"#93c5fd",fontFamily:"monospace"}},y.text))}:void 0;return{id:"nexusmind-fast",label:"NexusMind Fast Decisions",description:"Modelo customiz\xE1vel via NexusMind Gateway com fallback autom\xE1tico para Attention e roteamento OrgFy.",order:5,status:()=>e!=null&&e.defaultKey?"ready":"needs-setup",subscribe:d=>(n.add(d),()=>{n.delete(d)}),...l?{Settings:l}:{},decide:async(d,s)=>{var c;const m=a?.host;if(typeof m?.request!="function")return{outcome:"failed",reason:"unavailable"};const p=["Voc\xEA \xE9 um motor de decis\xE3o determin\xEDstico ultrarr\xE1pido. Responda APENAS um objeto JSON v\xE1lido (sem markdown, sem coment\xE1rios) mapeando cada chave de pergunta para sua resposta exata.","Perguntas:",...Object.entries(d.questions||{}).map(([f,x])=>{var S;return x.type==="yes_no"?`- "${f}" (yes_no): ${x.instructions} -> retorne {"type":"yes_no","probability": <numero 0..1>}`:x.type==="choice"?`- "${f}" (choice): ${x.instructions} | opcoes: ${JSON.stringify(x.options)} -> retorne {"type":"choice","choice":"<uma das chaves>","confidence":<0..1>,"probabilities":{}}`:`- "${f}" (score): ${x.instructions} | niveis 0..${(((S=x.levels)==null?void 0:S.length)||2)-1}: ${JSON.stringify(x.levels)} -> retorne {"type":"score","score":<numero 0..N-1>,"confidence":<0..1>,"probabilities":{}}`}),"","Texto para julgar (state):",ss(d.state,Xo)].join(`
`),u=async(f,x)=>{var S,h,C,b,w,_,T,z,N;if((S=s?.signal)!=null&&S.aborted)return{outcome:"failed",reason:"timeout"};const E=f.platformKey==="anthropic"||f.id==="nexusmind_anthropic",R=E?"https://api.nexusmind.digital/v1/messages":"https://api.nexusmind.digital/v1/chat/completions",A=E?{"x-api-key":f.defaultKey,Authorization:`Bearer ${f.defaultKey}`,"anthropic-version":"2023-06-01","Content-Type":"application/json","User-Agent":"BuzzDesktop/NexusMindDecisions"}:{Authorization:`Bearer ${f.defaultKey}`,"Content-Type":"application/json","User-Agent":"BuzzDesktop/NexusMindDecisions"},I=E?{model:x,max_tokens:600,system:"Retorne estritamente JSON v\xE1lido seguindo o schema solicitado.",messages:[{role:"user",content:p}]}:{model:x,temperature:0,max_tokens:600,response_format:{type:"json_object"},messages:[{role:"system",content:"Retorne estritamente JSON v\xE1lido seguindo o schema solicitado."},{role:"user",content:p}]},$=await m.request({url:R,method:"POST",headers:A,body:JSON.stringify(I),timeoutMs:Math.min(5500,Math.max(2e3,Number(d.timeoutMs||5500)))});if(!$||$.status<200||$.status>=300||!$.body)return null;const k=JSON.parse($.body),O=(E?String(((b=(C=(h=k?.content)==null?void 0:h.find)==null?void 0:C.call(h,re=>re?.type==="text"))==null?void 0:b.text)||((_=(w=k?.content)==null?void 0:w[0])==null?void 0:_.text)||"").trim():String(((N=(z=(T=k?.choices)==null?void 0:T[0])==null?void 0:z.message)==null?void 0:N.content)||"").trim()).replace(/^```(?:json)?\s*/i,"").replace(/```\s*$/i,"").trim(),F=O.indexOf("{"),H=O.lastIndexOf("}"),M=F>=0&&H>F?O.slice(F,H+1):O,L=JSON.parse(M);if(!L||typeof L!="object")return null;const V={};for(const[re,K]of Object.entries(d.questions||{})){const q=L[re];if(!q||typeof q!="object")return null;if(K.type==="yes_no"){const oe=Math.max(0,Math.min(1,Number(q.probability??(q.answer?1:0))));V[re]={type:"yes_no",probability:Number.isFinite(oe)?oe:.5}}else if(K.type==="choice"){const oe=Object.keys(K.options||{}),U=oe.includes(String(q.choice))?String(q.choice):oe[0],J=Number(q.confidence??.8),Q=Number.isFinite(J)?Math.max(0,Math.min(1,J)):.8,le={};if(q.probabilities&&typeof q.probabilities=="object"){for(const[be,j]of Object.entries(q.probabilities))if(oe.includes(be)){const se=Number(j);Number.isFinite(se)&&(le[be]=Math.max(0,Math.min(1,se)))}}Object.keys(le).length===0&&U&&(le[U]=Q),V[re]={type:"choice",choice:U,confidence:Q,probabilities:le}}else if(K.type==="score"){const oe=Array.isArray(K.levels)?K.levels.map(String):[],U=Math.max(1,oe.length-1),J=Number(q.score??0),Q=Number.isFinite(J)?Math.max(0,Math.min(U,J)):0,le=Number(q.confidence??.8),be=Number.isFinite(le)?Math.max(0,Math.min(1,le)):.8,j={};if(q.probabilities&&typeof q.probabilities=="object")for(const[se,ne]of Object.entries(q.probabilities)){const te=Number(ne);if(!Number.isFinite(te))continue;const ue=Math.max(0,Math.min(1,te));if(/^\d+$/.test(se)&&Number(se)>=0&&Number(se)<=U)j[se]=ue;else{const we=oe.findIndex(ke=>ke.toLowerCase()===se.toLowerCase());we>=0&&(j[String(we)]=ue)}}Object.keys(j).length===0&&(j[String(Math.round(Q))]=be),V[re]={type:"score",score:Q,confidence:be,probabilities:j}}}return{outcome:"answered",model:x,answers:V}},g=Zn(),y=[g.primaryModel,...g.fallbackModels,...g.autoRankFallback?Xu():[],...Object.values(t).map(f=>f.defaultModel)].map(f=>String(f||"").trim()).filter(Boolean),v=Array.from(new Set(y)).slice(0,6);try{for(const f of v){if((c=s?.signal)!=null&&c.aborted)return{outcome:"failed",reason:"timeout"};const x=cs(f,t,e);try{const S=await u(x,f);if(S)return S}catch{}}return{outcome:"failed",reason:"service_error"}}catch{return{outcome:"failed",reason:"invalid_response"}}}}}const Zo="https://nexusmind.digital/api/v1",Yu=`${Zo}/mcp`,er="nm_api_cache_v2:";function en(a){if(!a)return!1;const t=a.trim();return t.startsWith("mcp_at_")||t.startsWith("mcp_")}function Zt(a){if(!a)return"";const t=[];for(const[e,o]of Object.entries(a))if(!(o==null||o===""))if(Array.isArray(o)){const n=o.filter(r=>r!=null&&String(r)!=="");if(n.length===0)continue;t.push(`${encodeURIComponent(e)}=${encodeURIComponent(n.map(String).join(","))}`)}else t.push(`${encodeURIComponent(e)}=${encodeURIComponent(String(o))}`);return t.length>0?`?${t.join("&")}`:""}function ms(a,t){let e;try{e=a?JSON.parse(a):null}catch{return{ok:!1,error:{http_status:t,message:t>=200&&t<300?"Resposta JSON inv\xE1lida da API":`HTTP ${t}`}}}if(t<200||t>=300){const o=e&&typeof e.message=="string"&&e.message||e?.error&&typeof e.error.message=="string"&&e.error.message||`HTTP ${t}`;return{ok:!1,error:{http_status:t,message:o,code:typeof e?.code=="number"?e.code:void 0}}}if(e&&typeof e=="object"&&"code"in e){const o=Number(e.code);if(Number.isFinite(o)&&o!==0)return{ok:!1,error:{http_status:t,code:o,message:typeof e.message=="string"&&e.message?e.message:`Erro da API (code ${o})`}};if("data"in e)return{ok:!0,data:e.data}}return{ok:!0,data:e}}function Zu(a,t){var e,o,n,r,i,l,d;if(t<200||t>=300)return{ok:!1,error:{http_status:t,message:`MCP HTTP ${t}`}};let s=a.trim();if(s.startsWith("event:")||s.startsWith("data:")){const p=s.split(/\r?\n/).filter(u=>u.startsWith("data:")).map(u=>u.slice(5).trim()).filter(Boolean);p.length>0&&(s=p[p.length-1])}let c;try{c=JSON.parse(s)}catch{return{ok:!1,error:{http_status:t,message:"Resposta MCP JSON inv\xE1lida"}}}if(c!=null&&c.error)return{ok:!1,error:{http_status:t,code:typeof c.error.code=="number"?c.error.code:void 0,message:c.error.message||"Erro JSON-RPC MCP"}};if((e=c?.result)!=null&&e.isError){const p=((r=(n=(o=c.result)==null?void 0:o.content)==null?void 0:n[0])==null?void 0:r.text)||"MCP tool retornou isError";return{ok:!1,error:{http_status:t,message:String(p)}}}const m=(d=(l=(i=c?.result)==null?void 0:i.content)==null?void 0:l[0])==null?void 0:d.text;if(typeof m=="string"&&m.trim())try{const p=JSON.parse(m);if(p&&typeof p=="object")return"result"in p&&p.result&&typeof p.result=="object"&&"data"in p.result?{ok:!0,data:p.result.data}:"code"in p&&Number(p.code)!==0?{ok:!1,error:{http_status:t,code:Number(p.code),message:p.message||`MCP erro code ${p.code}`}}:"data"in p?{ok:!0,data:p.data}:{ok:!0,data:p}}catch{return{ok:!1,error:{http_status:t,message:"Conte\xFAdo interno MCP inv\xE1lido"}}}if(c!=null&&c.result&&typeof c.result=="object"&&"structuredContent"in c.result){const p=c.result.structuredContent;return p&&typeof p=="object"&&"data"in p?{ok:!0,data:p.data}:{ok:!0,data:p}}return{ok:!1,error:{http_status:t,message:"Resposta MCP sem payload"}}}function tn(a,t=Date.now()){if(!a)return"sem data";const e=Date.parse(a);if(!Number.isFinite(e))return"sem data";const o=Math.max(0,Math.floor((t-e)/1e3));if(o<45)return"agora";const n=Math.floor(o/60);if(n<60)return`h\xE1 ${n} min`;const r=Math.floor(n/60);return r<24?`h\xE1 ${r} h`:`h\xE1 ${Math.floor(r/24)} d`}function tr(a,t=Date.now()){var e,o,n;if(a.status==="live"){const r=tn(a.fetched_at,t),i=a.source==="mcp"?"MCP":"ao vivo";return r==="agora"?`${i} \xB7 agora`:`${i} \xB7 ${r}`}if(a.status==="stale"){const r=tn(a.fetched_at,t),i=(e=a.error)!=null&&e.http_status?` \xB7 HTTP ${a.error.http_status}`:"";return r==="agora"?`desatualizado${i}`:`desatualizado ${r}${i}`}if(a.status==="empty"){const r=tn(a.fetched_at,t);return r==="agora"?"sem registros \xB7 agora":`sem registros \xB7 ${r}`}return(o=a.error)!=null&&o.http_status?`erro HTTP ${a.error.http_status}`:(n=a.error)!=null&&n.message?`erro: ${a.error.message}`:"indispon\xEDvel"}function ar(a,t,e){const o=gs(e);if(t&&o){const n=fs(o,t);if(n)return{status:"stale",data:n.data,fetched_at:n.fetched_at,source:"cache",route:a}}return{status:"empty",data:null,fetched_at:null,source:"none",route:a}}function gs(a){if(a!==void 0)return a;try{if(typeof localStorage<"u")return localStorage}catch{}return null}function fs(a,t){if(!a)return null;try{const e=a.getItem(`${er}${t}`);if(!e)return null;const o=JSON.parse(e);if(o&&typeof o=="object"&&typeof o.fetched_at=="string"&&"data"in o)return o}catch{}return null}function ec(a,t,e){if(a)try{a.setItem(`${er}${t}`,JSON.stringify(e))}catch{}}function da(a,t){const e=(t.baseUrl||Zo).replace(/\/+$/,""),o=t.mcpUrl||`${e}/mcp`,n=t.timeoutMs??1e4,r=t.now||(()=>new Date),i=t.userAgent||"BuzzDesktop/NexusMindPlugin-v2",l=gs(t.storage);async function d(s){var c;const m=Zt(s.query),p=`${s.path}${m}`,u=`${e}${p}`,g=s.skipCache?null:fs(l,s.cacheKey),y=b=>g?{status:"stale",data:g.data,fetched_at:g.fetched_at,source:"cache",route:p,error:b}:{status:"error",data:null,fetched_at:null,source:"none",route:p,error:b},v=(b,w)=>{const _=r().toISOString();if(!s.skipCache){const T=s.sanitizeForCache?s.sanitizeForCache(b):b;ec(l,s.cacheKey,{data:T,fetched_at:_,source:w})}return{status:b==null||s.isEmpty&&s.isEmpty(b)?"empty":"live",data:b,fetched_at:_,source:w,route:p}};if(!((c=a?.host)!=null&&c.request))return y({http_status:null,message:"ctx.host.request indispon\xEDvel"});const f=await t.getToken(),x=typeof f=="string"?f.trim():"";if(!x)return y({http_status:401,message:"Token de autentica\xE7\xE3o ausente"});const S={Authorization:`Bearer ${x}`,Accept:"application/json","User-Agent":i};let h;s.method==="POST"&&s.body!==void 0&&(S["Content-Type"]="application/json",h=JSON.stringify(s.body));let C=null;try{const b=await a.host.request({url:u,method:s.method,headers:S,body:h,timeoutMs:n}),w=ms(b.body,b.status);if(w.ok)return v(w.data,"rest");C=w.error}catch(b){C={http_status:null,message:b!=null&&b.message?String(b.message):"Erro de rede ao consultar NexusMind"}}if(s.mcpFallback&&(C.http_status===401||C.http_status===403)&&en(x)&&s.mcpFallback)try{const b=s.mcpFallback.buildArguments?s.mcpFallback.buildArguments():{},w=await a.host.request({url:o,method:"POST",headers:{Authorization:`Bearer ${x}`,"Content-Type":"application/json",Accept:"application/json, text/event-stream","User-Agent":i},body:JSON.stringify({jsonrpc:"2.0",id:1,method:"tools/call",params:{name:s.mcpFallback.toolName,arguments:b}}),timeoutMs:n}),_=Zu(w.body,w.status);return _.ok?v(_.data,"mcp"):y(_.error)}catch(b){return y({http_status:C.http_status,message:b!=null&&b.message?String(b.message):C.message})}return y(C)}return{getUserProfile(){return d({method:"GET",path:"/user/profile",cacheKey:"user_profile",mcpFallback:{toolName:"user_get_profile"}})},getWalletBalance(){return d({method:"GET",path:"/wallet/balance",cacheKey:"wallet_balance"})},getPlatformQuotas(){return d({method:"GET",path:"/user/platform-quotas",cacheKey:"user_platform_quotas",isEmpty:s=>!Array.isArray(s?.platform_quotas)||s.platform_quotas.length===0})},getDashboardSnapshotV2(s){const c=Zt(s);return d({method:"GET",path:"/usage/dashboard/snapshot-v2",query:s,cacheKey:`dashboard_snapshot_v2:${c||"default"}`})},getDashboardStats(){return d({method:"GET",path:"/usage/dashboard/stats",cacheKey:"dashboard_stats",mcpFallback:{toolName:"user_get_dashboard"}})},getDashboardTrend(s){const c=Zt(s);return d({method:"GET",path:"/usage/dashboard/trend",query:s,cacheKey:`dashboard_trend:${c||"default"}`,isEmpty:m=>!Array.isArray(m?.trend)||m.trend.length===0})},getDashboardModels(s){const c=Zt(s);return d({method:"GET",path:"/usage/dashboard/models",query:s,cacheKey:`dashboard_models:${c||"default"}`,isEmpty:m=>!Array.isArray(m?.models)||m.models.length===0})},getUsageStats(s){const c=Zt(s);return d({method:"GET",path:"/usage/stats",query:s,cacheKey:`usage_stats:${c||"default"}`,mcpFallback:{toolName:"user_get_usage_stats",buildArguments:()=>s?{query:s}:{}}})},listUsage(s){const c=Zt(s);return d({method:"GET",path:"/usage",query:s,cacheKey:`usage_list:${c||"default"}`,isEmpty:m=>!Array.isArray(m?.items)||m.items.length===0,mcpFallback:{toolName:"user_list_usage",buildArguments:()=>s?{query:s}:{}}})},listUsageErrors(s){const c=Zt(s);return d({method:"GET",path:"/usage/errors",query:s,cacheKey:`usage_errors:${c||"default"}`,isEmpty:m=>!Array.isArray(m?.items)||m.items.length===0})},listApiKeys(s){const c=Zt(s);return d({method:"GET",path:"/keys",query:s,cacheKey:`api_keys:${c||"default"}`,sanitizeForCache:m=>({...m,items:Array.isArray(m?.items)?m.items.map(({key:p,...u})=>u):[]}),isEmpty:m=>!Array.isArray(m?.items)||m.items.length===0})},createApiKey(s){return d({method:"POST",path:"/keys",body:s,cacheKey:"api_keys_create",skipCache:!0})},listAvailableGroups(){return d({method:"GET",path:"/groups/available",cacheKey:"groups_available",isEmpty:s=>!Array.isArray(s)||s.length===0})},getUserGroupRates(){return d({method:"GET",path:"/groups/rates",cacheKey:"groups_rates",isEmpty:s=>!s||typeof s!="object"||Object.keys(s).length===0})},getApiKeysUsage(s){const c=[...s].sort((m,p)=>m-p);return d({method:"POST",path:"/usage/dashboard/api-keys-usage",body:{api_key_ids:s},cacheKey:`api_keys_usage:${c.join(",")||"empty"}`,isEmpty:m=>!(m!=null&&m.stats)||Object.keys(m.stats).length===0})},listAvailableChannels(){return d({method:"GET",path:"/channels/available",cacheKey:"channels_available",isEmpty:s=>!Array.isArray(s)||s.length===0})},getSubscriptionsSummary(){return d({method:"GET",path:"/subscriptions/summary",cacheKey:"subscriptions_summary",isEmpty:s=>!Array.isArray(s?.subscriptions)||s.subscriptions.length===0})},getChannelMonitorV2Snapshot(s){const c=Zt(s);return d({method:"GET",path:"/channel-monitor-v2/snapshot",query:s,cacheKey:`channel_monitor_v2_snapshot:${c||"default"}`})}}}const ja="buzz-agent:",ua="n\xE3o atribu\xEDdo";function or(a){if(typeof a!="string")return ua;const t=a.trim();if(!t||!t.toLowerCase().startsWith(ja))return ua;const e=t.slice(ja.length),o=e.indexOf(":");return(o===-1?e:e.slice(0,o)).trim().toLowerCase()||ua}function bo(a,t){if(!Array.isArray(a)||a.length===0)return null;const e=[...a].sort((i,l)=>i-l),o=e.length,n=Math.max(0,Math.min(o-1,Math.ceil(t/100*o)-1)),r=e[n];return Number.isInteger(r)?r:Math.round(r*1e3)/1e3}function an(a){if(typeof a=="boolean"||a==null)return 0;const t=Number(a);return!Number.isFinite(t)||t<=0?0:Math.trunc(t)}function vs(a){if(typeof a=="boolean"||a==null)return 0;const t=Number(a);return!Number.isFinite(t)||t<=0?0:t}function hs(a){if(typeof a=="boolean"||a==null)return null;const t=Number(a);return!Number.isFinite(t)||t<0?null:t}function nr(a){return Math.round(a*1e6)/1e6}function ys(a){if(!a||typeof a!="object")return!1;if(a.is_error===!0||typeof a.error=="string"&&a.error.trim().length>0||a.error&&typeof a.error=="object"&&Object.keys(a.error).length>0)return!0;const t=String(a.status||"").trim().toLowerCase();if(t==="error"||t==="failed"||t==="failure")return!0;for(const e of[a.status_code,a.http_status])if(typeof e=="number"&&Number.isFinite(e)&&e>=400)return!0;return!1}function bs(){return{requests:0,errorCount:0,inputTokens:0,outputTokens:0,cacheCreationTokens:0,cacheReadTokens:0,actualCost:0,totalCost:0,durations:[],firstTokens:[]}}function xs(a,t){a.requests+=1,ys(t)&&(a.errorCount+=1),a.inputTokens+=an(t.input_tokens),a.outputTokens+=an(t.output_tokens),a.cacheCreationTokens+=an(t.cache_creation_tokens),a.cacheReadTokens+=an(t.cache_read_tokens),a.actualCost+=vs(t.actual_cost),a.totalCost+=vs(t.total_cost);const e=hs(t.duration_ms);e!==null&&a.durations.push(e);const o=hs(t.first_token_ms);o!==null&&a.firstTokens.push(o)}function ks(a){const t=a.requests,e=a.errorCount,o=a.cacheCreationTokens+a.cacheReadTokens,n=a.inputTokens+a.outputTokens+o;return{requests:t,error_count:e,error_rate:t>0?nr(e/t):0,tokens:{input:a.inputTokens,output:a.outputTokens,cache_creation:a.cacheCreationTokens,cache_read:a.cacheReadTokens,cache:o,total:n},actual_cost:nr(a.actualCost),total_cost:nr(a.totalCost),duration_ms:{p50:bo(a.durations,50),p95:bo(a.durations,95)},first_token_ms:{p50:bo(a.firstTokens,50),p95:bo(a.firstTokens,95)}}}function xo(a){const t=new Map,e=bs();let o=0,n=0;for(const l of a||[]){if(!l||typeof l!="object")continue;const d=or(l.session_id);d===ua?n+=1:o+=1;let s=t.get(d);s||(s=bs(),t.set(d,s)),xs(s,l),xs(e,l)}const r=Array.from(t.entries()).map(([l,d])=>({agent:l,...ks(d)}));r.sort((l,d)=>d.actual_cost!==l.actual_cost?d.actual_cost-l.actual_cost:d.requests!==l.requests?d.requests-l.requests:l.agent<d.agent?-1:l.agent>d.agent?1:0);const i=ks(e);return{agents:r,totals:{...i,attributed_requests:o,unattributed_requests:n}}}const rr="http://127.0.0.1:4199";function on(a,t){const e=String(a||"").trim().toLowerCase(),o=String(t||"").trim().toLowerCase();return e.startsWith("tier/")||o==="nexusmind_router"}function ws(a,t){if(on(a,t?.id))return{url:`${rr}/v1/chat/completions`,isLocalRouter:!0,isAnthropic:!1,groupId:"nexusmind_router"};const e=t?.id==="nexusmind_anthropic";return{url:e?"https://api.nexusmind.digital/v1/messages":"https://api.nexusmind.digital/v1/chat/completions",isLocalRouter:!1,isAnthropic:e,groupId:t?.id||"nexusmind_openai"}}function ko(a,t){if(typeof t=="number"&&Number.isFinite(t)&&t>0)return t;const e=String(a||""),o=e.match(/\bHTTP\s*(\d{3})\b/i)||e.match(/\((\d{3})\)/);if(o){const n=Number(o[1]);if(Number.isFinite(n)&&n>=100&&n<=599)return n}}function ir(a,t,e){const o=ko(t,e),n=String(t||"").replace(/\s+/g," ").trim().slice(0,140),r=!!(o&&new RegExp(`\\b(?:HTTP\\s*)?${o}\\b`,"i").test(n));if(a!=="unknown"&&a!=="ok"){const i=o?`HTTP ${o} (${a})`:a;return!n||n.toLowerCase()===a?i:`${i} \xB7 ${n}`}return o&&n?r?n:`HTTP ${o} \xB7 ${n}`:o?`HTTP ${o} \xB7 Erro retornado pelo gateway`:n||"Erro sem detalhes retornados pelo gateway"}function tc(a,t,e){const o=String(a||"").toLowerCase();if(o.includes(":free")||o.includes("-free")||o.endsWith("free"))return 0;if(!Number.isFinite(t)&&!Number.isFinite(e))return null;const n=Math.max(0,Number(t||0)),r=Math.max(0,Number(e||0));if(n===0&&r===0)return null;let i=1,l=3;return o.includes("opus")?(i=15,l=75):o.includes("sonnet")?(i=3,l=15):o.includes("haiku")?(i=.8,l=4):o.includes("flash")?(i=.15,l=.6):o.includes("gemini")||o.includes("hydrogen")?(i=1.25,l=5):o.includes("gpt-6")||o.includes("gpt-5")?(i=2.5,l=10):o.includes("grok")&&(i=.5,l=1.5),Number((n/1e6*i+r/1e6*l).toFixed(6))}const _s="nexusmind_quality_bench_v1",ac="/Users/heltonfraga/.buzz/.scratch/nexusmind-quality-bench.json",oc="/Users/heltonfraga/.buzz/REPOS/orgfy/docs/eval-modelos-onda5.md";async function Ss(a,t,e){const o=a?.host;if(typeof o?.writeFile=="function")try{return await o.writeFile(t,e),!0}catch{}if(typeof o?.spawn=="function")try{const n=btoa(unescape(encodeURIComponent(e))),r=`import base64, os; p=${JSON.stringify(t)}; os.makedirs(os.path.dirname(p), exist_ok=True); open(p, 'wb').write(base64.b64decode(${JSON.stringify(n)}))`;return await(await o.spawn("python",{args:[r]})).exited,!0}catch{}return!1}function nc(a){const t=Object.values(a).filter(o=>o&&o.model).sort((o,n)=>o.toolCallOk!==n.toolCallOk?o.toolCallOk?-1:1:n.qualityScore!==o.qualityScore?n.qualityScore-o.qualityScore:(o.latencyMs??999999)-(n.latencyMs??999999)),e=["# Eval R5.1 \u2014 Qualidade & Tool-Calling (NexusMind Gateway)","",`_Atualizado manualmente via NexusMind Gateway em ${new Date().toISOString()}_`,"","| Provider | Model | Resposta | Tool Call | Card conclu\xEDdo (end-to-end) | Lat\xEAncia M\xE9dia (ms) | Custo Total (USD) | Erro Amostra |","| :--- | :--- | ---: | ---: | :--- | ---: | ---: | :--- |"];for(const o of t){const n=o.online?"10/10":"0/10",r=o.toolCallOk?"10/10":"0/10",i=typeof o.latencyMs=="number"?String(Math.round(o.latencyMs)):"\u2014",l=typeof o.estimatedCostUsd=="number"?`$${o.estimatedCostUsd.toFixed(5)}`:"\u2014",d=o.errorMsg?String(o.errorMsg).replace(/\|/g,"/").replace(/\n/g," ").slice(0,90):"\u2014";e.push(`| ${o.group} | ${o.model} | ${n} | ${r} | score ${o.qualityScore}/100 | ${i} | ${l} | ${d} |`)}return e.join(`
`)+`
`}async function sr(a,t){if(!t||Object.keys(t).length===0)return!1;const e=nc(t);return Ss(a,oc,e)}function Ca(a,t){const e=String(a||"").toLowerCase();return e.includes("weekly limit")||e.includes("limit")&&e.includes("resets")?"weekly_limit":e.includes("malformed_function_call")||e.includes("malformed function")||e.includes("invalid tool")||e.includes("tool_use")&&e.includes("invalid")?"malformed_tool":e.includes("stream ended")||e.includes("upstream response stream")||e.includes("unexpected eof")||e.includes("premature close")?"stream_cut":t===404||e.includes("resource not found")||e.includes("(404)")||e.includes("model not found")?"not_found":t===429||e.includes("429")||e.includes("rate limit")||e.includes("too many requests")||e.includes("quota")?"rate_limit":t===401||t===403||e.includes("unauthorized")||e.includes("invalid api key")||e.includes("forbidden")?"auth_error":e.includes("timeout")||e.includes("timed out")||e.includes("aborted")||e.includes("etimedout")?"timeout":typeof t=="number"&&t>=500||/\b50[0234]\b/.test(e)||e.includes("server error")||e.includes("bad gateway")?"server_error":"unknown"}function Ba(){var a,t;try{const e=(t=(a=globalThis?.localStorage)==null?void 0:a.getItem)==null?void 0:t.call(a,_s);if(!e)return{};const o=JSON.parse(e);return o&&typeof o=="object"?o:{}}catch{return{}}}async function lr(a,t){var e,o;try{(o=(e=globalThis?.localStorage)==null?void 0:e.setItem)==null||o.call(e,_s,JSON.stringify(t))}catch{}const n=JSON.stringify({updatedAt:new Date().toISOString(),count:Object.keys(t).length,results:t},null,2);await Ss(a,ac,n)}async function dr(a,t,e){var o,n,r,i;const l=new Date().toISOString(),d=a?.host,s=ws(t,e),{url:c,isLocalRouter:m,isAnthropic:p,groupId:u}=s;if(m&&typeof d?.spawn!="function"&&typeof d?.request!="function")return{model:t,group:u,testedAt:l,online:!1,toolCallOk:!1,streamOk:!1,latencyMs:null,qualityScore:0,endpoint:c,errorKind:"unknown",errorMsg:"ctx.host.spawn e ctx.host.request indispon\xEDveis para roteador local"};if(!m&&typeof d?.request!="function")return{model:t,group:u,testedAt:l,online:!1,toolCallOk:!1,streamOk:!1,latencyMs:null,qualityScore:0,endpoint:c,errorKind:"unknown",errorMsg:"ctx.host.request indispon\xEDvel"};const g=String(e?.defaultKey||"").trim(),y=m?{Authorization:"Bearer local-router","Content-Type":"application/json","User-Agent":"BuzzDesktop/NexusMindQualityBench"}:p?{"x-api-key":e.defaultKey,Authorization:`Bearer ${e.defaultKey}`,"anthropic-version":"2023-06-01","Content-Type":"application/json","User-Agent":"BuzzDesktop/NexusMindQualityBench"}:{Authorization:`Bearer ${e.defaultKey}`,"Content-Type":"application/json","User-Agent":"BuzzDesktop/NexusMindQualityBench"},v=p?{model:t,max_tokens:120,messages:[{role:"user",content:'Chame a ferramenta check_status com {"service":"orgfy"} agora.'}],tools:[{name:"check_status",description:"Verifica o status de um servi\xE7o da f\xE1brica",input_schema:{type:"object",properties:{service:{type:"string"}},required:["service"]}}]}:{model:t,max_tokens:120,temperature:0,messages:[{role:"user",content:'Chame a ferramenta check_status com {"service":"orgfy"} agora.'}],tools:[{type:"function",function:{name:"check_status",description:"Verifica o status de um servi\xE7o da f\xE1brica",parameters:{type:"object",properties:{service:{type:"string"}},required:["service"]}}}],tool_choice:"auto"},f=Date.now();try{let x=0,S="",h=null,C=0,b=null,w=null;if(m&&typeof d?.spawn=="function"){const $=await ju(a,t);x=$.status,C=$.latencyMs,b=((o=$.headers)==null?void 0:o["x-nexusmind-actual-model"])||null,w=((n=$.headers)==null?void 0:n["x-nexusmind-provider"])||null,$.body&&typeof $.body=="object"?(h=$.body,S=JSON.stringify($.body)):typeof $.body=="string"?S=$.body:$.error&&(S=$.error)}else{const $=await d.request({url:c,method:"POST",headers:y,body:JSON.stringify(v),timeoutMs:m?25e3:14e3});C=Date.now()-f,x=Number($?.status||0),S=String($?.body||"");const k=$?.headers||{};b=k["x-nexusmind-actual-model"]||k["X-NexusMind-Actual-Model"]||null,w=k["x-nexusmind-provider"]||k["X-NexusMind-Provider"]||null}if(!x||x<200||x>=300){const $=Ca(S,x||void 0),k=!m&&(!g||/api_key_required/i.test(S))&&(x===401||$==="auth_error");return{model:t,group:u,testedAt:l,online:!1,toolCallOk:!1,streamOk:!1,latencyMs:C,qualityScore:0,httpStatus:x||void 0,endpoint:c,resolvedModel:b,resolvedProvider:w,errorKind:k?"auth_error":$,errorMsg:k?"Chave local ausente para este grupo (cole a chave na aba Modelos)":`HTTP ${x||"err"} \xB7 ${S.slice(0,140)}`}}if(!h)try{h=JSON.parse(S)}catch{return{model:t,group:u,testedAt:l,online:!1,toolCallOk:!1,streamOk:!1,latencyMs:C,qualityScore:0,httpStatus:x,endpoint:c,resolvedModel:b,resolvedProvider:w,errorKind:"stream_cut",errorMsg:"Resposta JSON truncada/inv\xE1lida"}}if(h!=null&&h.error){const $=typeof h.error=="string"?h.error:JSON.stringify(h.error),k=Ca($,x);return{model:t,group:u,testedAt:l,online:!1,toolCallOk:!1,streamOk:!1,latencyMs:C,qualityScore:0,httpStatus:x,endpoint:c,resolvedModel:b,resolvedProvider:w,errorKind:k,errorMsg:$.slice(0,140)}}let _=!1,T=!1;if(p){const $=Array.isArray(h?.content)?h.content:[],k=$.find(O=>O?.type==="tool_use"&&O?.name==="check_status");k&&k.input&&typeof k.input=="object"?(_=!0,T=!0):$.some(O=>O?.type==="text"&&String(O?.text||"").trim().length>0)&&(T=!0)}else{const $=(i=(r=h?.choices)==null?void 0:r[0])==null?void 0:i.message,k=(Array.isArray($?.tool_calls)?$.tool_calls:[]).find(O=>{var F;return((F=O?.function)==null?void 0:F.name)==="check_status"});if(k)try{const O=typeof k.function.arguments=="string"?JSON.parse(k.function.arguments):k.function.arguments;O&&typeof O=="object"&&(_=!0,T=!0)}catch{_=!1,T=!0}else typeof $?.content=="string"&&$.content.trim().length>0&&(T=!0)}const z=Math.max(0,Math.min(25,Math.round(25-C/1e3*2.5))),N=(_?45:0)+(T?30:0)+z,E=h?.usage||{},R=Number(E.input_tokens??E.prompt_tokens??0)||0,A=Number(E.output_tokens??E.completion_tokens??0)||0,I=tc(b||t,R,A);return{model:t,group:u,testedAt:l,online:!0,toolCallOk:_,streamOk:T,latencyMs:C,qualityScore:N,inputTokens:R,outputTokens:A,estimatedCostUsd:I,httpStatus:x,endpoint:c,resolvedModel:b,resolvedProvider:w,errorKind:"ok",..._?{}:{errorMsg:"Respondeu texto mas n\xE3o executou tool_call estruturado"}}}catch(x){const S=Date.now()-f,h=String(x?.message||x),C=ko(h);return{model:t,group:u,testedAt:l,online:!1,toolCallOk:!1,streamOk:!1,latencyMs:S,qualityScore:0,httpStatus:C,endpoint:c,errorKind:Ca(h,C),errorMsg:h.slice(0,140)}}}async function wo(a,t,e){const o={...Ba()},n=t.length;let r=0;const i=[...t],l=async()=>{for(;i.length>0;){const d=i.shift();if(!d)break;const s=await dr(a,d.model,d.group);o[d.model]=s,r+=1;try{e?.(r,n,s)}catch{}}};return await Promise.all([l(),l()]),await lr(a,o),o}const Ns="https://nexusmind.digital/api/v1/mcp/oauth/token",Cs=90,Ms=600,ca="Sess\xE3o expirada. Clique em Conectar conta",As="Conta NexusMind",ur=["~/.buzz/.nexusmind_auth_session.json","/Users/heltonfraga/.buzz/.nexusmind_auth_session.json"];function _o(a){if(!a||typeof a!="object")return null;const t=a.account&&typeof a.account=="object"?a.account:a,e=typeof t.id=="number"&&Number.isFinite(t.id)?t.id:void 0,o=typeof t.username=="string"&&t.username.trim().length>0?t.username.trim():void 0,n=typeof t.email=="string"&&t.email.trim().length>0?t.email.trim():void 0,r=typeof t.updated_at=="number"&&Number.isFinite(t.updated_at)?t.updated_at:void 0;return e===void 0&&!o&&!n?null:{...e!==void 0?{id:e}:{},...o?{username:o}:{},...n?{email:n}:{},...r!==void 0?{updated_at:r}:{}}}function cr(a,t){const e=[a?.username,a?.email,t?.username,t?.email];for(const o of e)if(typeof o=="string"&&o.trim().length>0)return o.trim();return As}async function pr(a){var t;if(!((t=a?.host)!=null&&t.readFile))return null;for(const e of ur)try{const o=await a.host.readFile(e);if(!o)continue;const n=typeof o=="string"?o:new TextDecoder().decode(o),r=JSON.parse(n);if(r&&typeof r=="object")return{path:e,data:r}}catch{}return null}async function nn(a,t){var e,o;try{typeof localStorage<"u"&&(localStorage.removeItem("nexusmind_mcp_token"),localStorage.removeItem("nexusmind_auth_session"))}catch{}const n=JSON.stringify(t,null,2);if((e=a?.host)!=null&&e.spawn)try{const r=`
import os, json
path = os.path.expanduser("~/.buzz/.nexusmind_auth_session.json")
os.makedirs(os.path.dirname(path), exist_ok=True)
content = ${JSON.stringify(n)}
fd = os.open(path, os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o600)
with os.fdopen(fd, "w", encoding="utf-8") as f:
    f.write(content)
os.chmod(path, 0o600)
`;if(await(await a.host.spawn("python",{args:[r]})).exited===0)return!0}catch{}for(const r of ur)try{if((o=a?.host)!=null&&o.writeFile)return await a.host.writeFile(r,n),!0}catch{}return!1}function rc(a){var t;const e=a?.access_token||a?.token||((t=a?.token_data)==null?void 0:t.access_token);return typeof e=="string"?e.trim():""}function rn(a){var t;const e=((t=a?.token_data)==null?void 0:t.refresh_token)||a?.refresh_token;return typeof e=="string"?e.trim():""}function ic(a){var t;const e=a?.client_id||((t=a?.token_data)==null?void 0:t.client_id);return typeof e=="string"?e.trim():""}function mr(a){var t;const e=[(t=a?.token_data)==null?void 0:t.updated_at,a?.updated_at,a?.started_at];for(const o of e){const n=Number(o);if(Number.isFinite(n)&&n>0)return n}return 0}function Ts(a){var t;const e=((t=a?.token_data)==null?void 0:t.expires_in)??a?.expires_in,o=Number(e);return Number.isFinite(o)&&o>0?o:Ms}function sc(a,t){if(a!==400&&a!==401)return!1;const e=String(t||"").trim();if(!e)return!1;try{const o=JSON.parse(e),n=String(o?.error||o?.code||"").toLowerCase(),r=String(o?.error_description||o?.message||"").toLowerCase();if(n==="invalid_grant"||r.includes("invalid_grant"))return!0}catch{}return e.toLowerCase().includes("invalid_grant")}function gr(a,t={}){const e=t.tokenUrl||Ns,o=t.proactiveMarginSec??Cs,n=t.timeoutMs??15e3,r=t.userAgent??"BuzzDesktop/NexusMindPlugin",i=t.now??(()=>Date.now());let l=null,d=null,s=!1,c=null;const m=new Set;async function p(){const b=await pr(a),w=b?.data??null;if(w&&d){const _=mr(w),T=mr(d),z=rn(w),N=rn(d);return(_>T||z&&z!==N&&!m.has(z))&&(d=w),d}return w?(d=w,w):d}function u(b){if(!s||!b)return;const w=rn(b);w&&w!==c&&!m.has(w)&&(s=!1,c=null)}async function g(b,w,_){var T,z;const N=_o(b);if(!((T=a?.host)!=null&&T.request))return{token:null,expired:!1,error:"ctx.host.request indispon\xEDvel para renovar sess\xE3o",transientError:!0,httpStatus:null,refreshed:!1,account:N};const E=new URLSearchParams({grant_type:"refresh_token",refresh_token:w,client_id:_}).toString();try{const R=await a.host.request({url:e,method:"POST",headers:{"Content-Type":"application/x-www-form-urlencoded",Accept:"application/json","User-Agent":r},body:E,timeoutMs:n});if(R.status>=200&&R.status<300&&R.body){let A=null;try{A=JSON.parse(R.body)}catch{return{token:null,expired:!1,error:"Resposta inv\xE1lida ao renovar token OAuth",transientError:!0,httpStatus:R.status,refreshed:!1,account:N}}const I=typeof A?.access_token=="string"?A.access_token.trim():"";if(!I)return{token:null,expired:!1,error:"Servidor OAuth n\xE3o retornou access_token",transientError:!0,httpStatus:R.status,refreshed:!1,account:N};const $=typeof A?.refresh_token=="string"&&A.refresh_token.trim().length>0?A.refresh_token.trim():w,k=typeof A?.expires_in=="number"&&A.expires_in>0?A.expires_in:Ts(b),O=Math.floor(i()/1e3);$!==w&&m.add(w);const F={...b,status:"authorized",client_id:_,access_token:I,token:I,updated_at:O,token_data:{...b.token_data&&typeof b.token_data=="object"?b.token_data:{},access_token:I,refresh_token:$,expires_in:k,token_type:A?.token_type||((z=b?.token_data)==null?void 0:z.token_type)||"Bearer",updated_at:O},...N?{account:N}:{}};return await nn(a,F),d=F,s=!1,c=null,{token:I,expired:!1,error:null,transientError:!1,httpStatus:R.status,refreshed:!0,account:N}}return sc(R.status,R.body)?(m.add(w),s=!0,c=w,{token:null,expired:!0,error:ca,transientError:!1,httpStatus:R.status,refreshed:!1,account:N}):{token:null,expired:!1,error:`Falha tempor\xE1ria ao renovar sess\xE3o (HTTP ${R.status})`,transientError:!0,httpStatus:R.status,refreshed:!1,account:N}}catch(R){return{token:null,expired:!1,error:R!=null&&R.message?String(R.message):"Erro de rede ao renovar sess\xE3o",transientError:!0,httpStatus:null,refreshed:!1,account:N}}}async function y(b={}){if(l)return l;const w=await p();u(w);const _=_o(w);if(s)return{token:null,expired:!0,error:ca,transientError:!1,httpStatus:401,refreshed:!1,account:_};if(!w)return{token:null,expired:!1,error:null,transientError:!1,httpStatus:null,refreshed:!1,account:null};const T=rc(w),z=rn(w),N=ic(w),E=mr(w),R=Ts(w),A=Math.floor(i()/1e3),I=R-(A-E),$=typeof b.failedToken=="string"?b.failedToken.trim():"";if(b.force&&$&&T&&T!==$&&I>=o)return{token:T,expired:!1,error:null,transientError:!1,httpStatus:null,refreshed:!0,account:_};const k=!!(z&&N),O=k&&I<o;if(!(b.force||O))return{token:T||null,expired:!1,error:null,transientError:!1,httpStatus:null,refreshed:!1,account:_};if(!k)return{token:b.force?null:T||null,expired:!1,error:null,transientError:!1,httpStatus:null,refreshed:!1,account:_};if(m.has(z))return{token:null,expired:s,error:s?ca:"Refresh token j\xE1 utilizado",transientError:!s,httpStatus:s?401:null,refreshed:!1,account:_};if(l)return l;const F=g(w,z,N).finally(()=>{l===F&&(l=null)});return l=F,F}async function v(b={}){return(await y(b)).token}async function f(b){if(!b||typeof b!="object")return!1;const w=typeof b.id=="number"&&Number.isFinite(b.id)?b.id:void 0,_=typeof b.username=="string"&&b.username.trim().length>0?b.username.trim():void 0,T=typeof b.email=="string"&&b.email.trim().length>0?b.email.trim():void 0;if(w===void 0&&!_&&!T)return!1;if(l)try{await l}catch{}const z=await p();if(!z||typeof z!="object")return!1;const N=_o(z),E={...N?.id!==void 0?{id:N.id}:{},...N!=null&&N.username?{username:N.username}:{},...N!=null&&N.email?{email:N.email}:{},...w!==void 0?{id:w}:{},..._?{username:_}:{},...T?{email:T}:{},updated_at:Math.floor(i()/1e3)};if(N&&N.id===E.id&&N.username===E.username&&N.email===E.email)return!0;const R={...z,account:E},A=await nn(a,R);return A&&(d=R),A}async function x(){const b=await p();return _o(b)}async function S(b){var w;if(l)try{await l}catch{}const _=((w=await pr(a))==null?void 0:w.data)||{},T=Math.floor(i()/1e3),z={..._.token_data&&typeof _.token_data=="object"?_.token_data:{},access_token:b.access_token,...b.refresh_token?{refresh_token:b.refresh_token}:{},...b.expires_in?{expires_in:b.expires_in}:{},updated_at:T},N={..._,status:"authorized",access_token:b.access_token,token:b.access_token,...b.client_id?{client_id:b.client_id}:{},...b.source?{source:b.source}:{},updated_at:T,token_data:z};s=!1,c=null,m.clear();const E=await nn(a,N);return d=N,E}function h(){l=null,d=null,s=!1,c=null,m.clear()}function C(){return{expired:s,error:s?ca:null,inFlight:!!l}}return{getAccessToken:v,getAccessTokenResult:y,saveAccountIdentity:f,getSavedAccount:x,syncAuthorizedSession:S,reset:h,getState:C}}const sn=new WeakMap;function Lt(a,t){if(a&&(typeof a=="object"||typeof a=="function")){let e=sn.get(a);return e||(e=gr(a,t),sn.set(a,e)),e}return gr(a,t)}function Is(a){if(a&&(typeof a=="object"||typeof a=="function")){const t=sn.get(a);t&&t.reset(),sn.delete(a)}}async function pa(a){return Lt(a).getAccessToken()}const zs="https://api.nexusmind.digital/api/v1/mcp",So="nm_mcp_v1:",lc="nm_mcp_day_v1:",Mt="Sess\xE3o expirada. Clique em Conectar conta",dc="Sem medi\xE7\xE3o de sa\xFAde ainda",fr=6,uc=5,ln=100;function No(){try{if(typeof localStorage<"u"&&localStorage)return localStorage}catch{}return null}function Ka(a,t){if(!a)return null;try{const e=a.getItem(t);if(!e)return null;const o=JSON.parse(e);if(o&&typeof o=="object"&&typeof o.fetched_at=="string"&&"data"in o)return o}catch{}return null}function dn(a,t,e){if(a)try{a.setItem(t,JSON.stringify(e))}catch{}}function $s(a,t){const e=String(t||"").trim(),o=e.toLowerCase();return a===401||o.includes("invalid token")||o.includes("unauthorized")||o.includes("token expired")||o.includes("expired token")||o.includes("missing token")||o.includes("invalid_token")?Mt:a===403?"Sem permiss\xE3o para acessar este recurso na conta NexusMind.":a&&a>=500?`Servi\xE7o NexusMind temporariamente indispon\xEDvel (HTTP ${a}).`:e||(a?`Falha na consulta MCP (HTTP ${a}).`:"Falha ao consultar NexusMind via MCP.")}function Ma(a,t){if(a===401)return!0;const e=String(t||"").toLowerCase();return e.includes("invalid token")||e.includes("unauthorized")||e.includes("token expired")||e.includes("expired token")||e.includes("invalid_token")}function vr(a,t){if(a===404||a===501)return!0;const e=String(t||"").toLowerCase();return e.includes("unknown tool")||e.includes("tool not found")||e.includes("method not found")||e.includes("not found: user_get_model_catalog")||e.includes("not found: user_reveal_api_key")||e.includes("user_reveal_api_key")&&e.includes("not found")||e.includes("unrecognized tool")||e.includes("unsupported tool")}function $t(a,t){return typeof t=="boolean"?t:en(a)}function hr(a){var t,e;const o=String(a||"").trim();if(!o)return{ok:!1,message:"Resposta vazia do servidor MCP"};let n=null;try{n=JSON.parse(o)}catch{const l=o.split(/\r?\n/).map(d=>d.trim()).filter(d=>d.startsWith("data:")).map(d=>d.slice(5).trim()).filter(d=>d.length>0&&d!=="[DONE]");for(let d=l.length-1;d>=0;d--)try{n=JSON.parse(l[d]);break}catch{}}if(!n||typeof n!="object")return{ok:!1,message:"Resposta MCP fora do formato JSON-RPC esperado"};if(n.error){const l=String(((t=n.error)==null?void 0:t.message)||"Erro JSON-RPC no servidor MCP"),d=Number((e=n.error)==null?void 0:e.code)===401||Ma(null,l);return{ok:!1,message:d?Mt:l,isUnauthorized:d}}const r=n.result??n;if(r&&typeof r=="object"&&r.isError){const l=(Array.isArray(r.content)?r.content.map(s=>s?.text||"").join(" ").trim():"")||String(r.message||"Ferramenta MCP retornou erro"),d=Ma(null,l);return{ok:!1,message:d?Mt:l,isUnauthorized:d}}let i=null;if(r&&typeof r=="object"&&r.structuredContent!==void 0)i=r.structuredContent;else if(Array.isArray(r?.content)){const l=r.content.find(d=>typeof d?.text=="string"&&d.text.trim().length>0);if(l)try{i=JSON.parse(l.text)}catch{i=l.text}}else i=r;if(i&&typeof i=="object"){if("code"in i&&typeof i.code=="number"&&i.code!==0){const l=String(i.message||i.error||`Erro c\xF3digo ${i.code}`),d=i.code===401||Ma(null,l);return{ok:!1,message:d?Mt:l,isUnauthorized:d}}if("result"in i&&i.result&&typeof i.result=="object"&&"data"in i.result)return{ok:!0,data:i.result.data};if("data"in i&&i.data!==void 0&&("code"in i||"message"in i||Object.keys(i).length<=3))return{ok:!0,data:i.data}}return{ok:!0,data:i}}function yr(a,t){const e=/^(\d{4})-(\d{2})-(\d{2})$/.exec(String(a||"").trim()),o=/^(\d{4})-(\d{2})-(\d{2})$/.exec(String(t||"").trim());if(!e||!o)return[];const n=Date.UTC(Number(e[1]),Number(e[2])-1,Number(e[3])),r=Date.UTC(Number(o[1]),Number(o[2])-1,Number(o[3]));if(!Number.isFinite(n)||!Number.isFinite(r)||r<n)return[];const i=[],l=864e5,d=366;for(let s=n,c=0;s<=r&&c<d;s+=l,c++){const m=new Date(s),p=m.getUTCFullYear(),u=String(m.getUTCMonth()+1).padStart(2,"0"),g=String(m.getUTCDate()).padStart(2,"0");i.push(`${p}-${u}-${g}`)}return i}function Gt(a=Date.now()){const t=new Date(a);return`${t.getFullYear()}-${String(t.getMonth()+1).padStart(2,"0")}-${String(t.getDate()).padStart(2,"0")}`}function br(){try{const a=Intl.DateTimeFormat().resolvedOptions().timeZone;if(a)return a}catch{}return"UTC"}function un(a,t={}){const e=br(),o=t.timezone&&t.timezone!==e?t.timezone:"",n=[t.api_key_id?`k${t.api_key_id}`:"",t.group_id?`g${t.group_id}`:"",t.model?`m${t.model}`:"",o?`tz${o}`:""].filter(Boolean).join("|");return`${lc}${n?`${n}:`:""}${a}`}function Ps(a,t){const e=a!==void 0?a:No();if(!e)return null;const o=yr(t.start_date,t.end_date);if(o.length===0)return null;const n=[];let r=null;for(const i of o){const l=un(i,t),d=Ka(e,l);d!=null&&d.data&&(n.push(d.data),(!r||d.fetched_at>r)&&(r=d.fetched_at))}return n.length===0||!r?null:{points:n,fetched_at:r,hitCount:n.length,totalDays:o.length,complete:n.length===o.length}}function xr(a,t,e={},o=new Date().toISOString(),n="shared:daily_curve"){const r=a!==void 0?a:No();if(!(!r||!Array.isArray(t)))for(const i of t){const l=String(i?.date||"").slice(0,10);if(!/^\d{4}-\d{2}-\d{2}$/.test(l))continue;const d=un(l,e);dn(r,d,{fetched_at:o,data:{...i,date:l},route:n})}}function Es(a,t){const e=a!==void 0?a:No();return e?Ka(e,`${So}${t}`):null}function kr(a,t,e,o=new Date().toISOString(),n="shared:cache"){const r=a!==void 0?a:No();r&&dn(r,`${So}${t}`,{fetched_at:o,data:e,route:n})}async function cn(a,t,e){const o=Math.max(1,Math.floor(t||1)),n=new Array(a.length);let r=0;const i=Array.from({length:Math.min(o,a.length)},async()=>{for(;;){const l=r++;if(l>=a.length)break;n[l]=await e(a[l],l)}});return await Promise.all(i),n}function pe(a,t=0){const e=Number(a);return Number.isFinite(e)?e:t}function Fs(a){const t=new Map;for(const e of a||[]){const o=String(e?.model||"").trim()||"desconhecido";let n=t.get(o);n||(n={model:o,requests:0,input_tokens:0,output_tokens:0,cache_creation_tokens:0,cache_read_tokens:0,total_tokens:0,cost:0,actual_cost:0},t.set(o,n));const r=pe(e?.input_tokens),i=pe(e?.output_tokens),l=pe(e?.cache_read_tokens),d=pe(e?.cache_creation_tokens),s=pe(e?.total_tokens,r+i+l+d),c=pe(e?.total_cost??e?.cost),m=pe(e?.actual_cost,c);n.requests+=1,n.input_tokens+=r,n.output_tokens+=i,n.cache_creation_tokens+=d,n.cache_read_tokens+=l,n.total_tokens+=s,n.cost+=c,n.actual_cost+=m}return Array.from(t.values()).sort((e,o)=>o.actual_cost!==e.actual_cost?o.actual_cost-e.actual_cost:o.requests!==e.requests?o.requests-e.requests:e.model.localeCompare(o.model))}function Os(a,t={}){var e;const o=new Map;for(const n of a||[]){const r=n?.group_id,i=typeof r=="number"&&Number.isFinite(r)?r:null,l=String(n?.group_name||((e=n?.group)==null?void 0:e.name)||"").trim()||(i!==null&&t[i]?t[i]:"")||String(n?.platform||"").trim()||(i!==null?`Grupo #${i}`:"Sem grupo"),d=i!==null?`id:${i}`:`name:${l.toLowerCase()}`;let s=o.get(d);s||(s={group_id:i,group_name:l,requests:0,total_tokens:0,cost:0,actual_cost:0},o.set(d,s));const c=pe(n?.input_tokens),m=pe(n?.output_tokens),p=pe(n?.cache_read_tokens),u=pe(n?.cache_creation_tokens),g=pe(n?.total_tokens,c+m+p+u),y=pe(n?.total_cost??n?.cost),v=pe(n?.actual_cost,y);s.requests+=1,s.total_tokens+=g,s.cost+=y,s.actual_cost+=v}return Array.from(o.values()).sort((n,r)=>r.actual_cost!==n.actual_cost?r.actual_cost-n.actual_cost:r.requests!==n.requests?r.requests-n.requests:n.group_name.localeCompare(r.group_name))}function Ds(a,t=Gt()){const e={};for(const o of a||[]){const n=Number(o?.api_key_id);if(!Number.isFinite(n)||n<=0)continue;e[n]||(e[n]={requests:0,tokens:0,cost:0,actual_cost:0,today_requests:0,today_actual_cost:0});const r=pe(o?.input_tokens),i=pe(o?.output_tokens),l=pe(o?.total_tokens,r+i),d=pe(o?.total_cost??o?.cost),s=pe(o?.actual_cost,d);e[n].requests+=1,e[n].tokens+=l,e[n].cost+=d,e[n].actual_cost+=s;const c=String(o?.created_at||"").trim();if(c&&t){const m=Date.parse(c);(Number.isFinite(m)?Gt(m):c.slice(0,10))===t&&(e[n].today_requests+=1,e[n].today_actual_cost+=s)}}return e}function Us(a){return`amostra das \xFAltimas ${Math.max(0,Math.floor(a))} requisi\xE7\xF5es`}function ma(a){const t={};for(const[e,o]of Object.entries(a))o==null||o===""||(t[e]=o);return t}function Pt(a,t){const e=(t.mcpUrl||zs).replace(/\/+$/,""),o=t.storage!==void 0?t.storage:No(),n=t.timeoutMs??15e3,r=t.userAgent??"BuzzDesktop/2.3",i=t.now??(()=>Date.now()),l=t.sessionManager??Lt(a);let d=1;const s=async()=>{var m;const p=await t.getToken();if(typeof p=="string"&&p.trim().length>0)return p.trim();if((m=a?.host)!=null&&m.readFile){const u=await l.getAccessToken().catch(()=>null);if(typeof u=="string"&&u.trim().length>0)return u.trim()}return""};async function c(m,p={},u={}){var g,y;const v=`mcp:${m}`,f=u.cacheKey?`${So}${u.cacheKey}`:null,x=f&&!u.bypassCache?Ka(o,f):null,S=(b,w)=>{const _=$s(b,w),T=Ma(b,w);return!T&&x?{status:"stale",data:x.data,fetched_at:x.fetched_at,source:"cache",route:v,error:{http_status:b,message:_}}:{status:"error",data:null,fetched_at:null,source:"none",route:v,error:{http_status:T?401:b,message:_}}};if(!((g=a?.host)!=null&&g.request))return S(null,"ctx.host.request indispon\xEDvel neste runtime");const h=async b=>{const w=d++;return a.host.request({url:e,method:"POST",headers:{Authorization:`Bearer ${b}`,"Content-Type":"application/json",Accept:"application/json, text/event-stream","User-Agent":r},body:JSON.stringify({jsonrpc:"2.0",id:w,method:"tools/call",params:{name:m,arguments:p}}),timeoutMs:n})};let C=await s();if(!C)return S(401,Mt);try{let b=!1,w=await h(C);if((N=>{if(N.status===401)return!0;if(N.status>=200&&N.status<300){const E=hr(N.body);if(!E.ok&&E.isUnauthorized)return!0}return!1})(w)&&!b)if(b=!0,t.refreshToken){const N=await t.refreshToken(C).catch(()=>null);if(typeof N=="string"&&N.trim().length>0&&N.trim()!==C)C=N.trim(),w=await h(C);else return S(401,Mt)}else{const N=await l.getAccessTokenResult({force:!0,failedToken:C}).catch(()=>null);if(N!=null&&N.expired)return S(401,Mt);if(N!=null&&N.transientError)return S(N.httpStatus,N.error||"Falha tempor\xE1ria ao renovar sess\xE3o");if(N!=null&&N.token&&N.token!==C)C=N.token,w=await h(C);else return S(401,Mt)}if(w.status===401)return S(401,Mt);if(w.status<200||w.status>=300){let N=`HTTP ${w.status}`;try{const E=w.body?JSON.parse(w.body):null;N=((y=E?.error)==null?void 0:y.message)||E?.message||E?.error||N}catch{}return S(w.status,String(N))}const _=hr(w.body);if(!_.ok)return S(_.isUnauthorized?401:w.status,_.message);const T=u.transform?u.transform(_.data):_.data,z=new Date(i()).toISOString();return f&&dn(o,f,{fetched_at:z,data:T,route:v}),u.isEmpty&&u.isEmpty(T)?{status:"empty",data:T,fetched_at:z,source:"mcp",route:v}:{status:"live",data:T,fetched_at:z,source:"mcp",route:v}}catch(b){return S(null,b!=null&&b.message?String(b.message):"Erro de rede ao consultar MCP")}}return{mcpUrl:e,callTool:c,getProfile:async m=>{const p=await c("user_get_profile",{},{cacheKey:"user_profile",bypassCache:m?.bypassCache,transform:u=>{const g=u!=null&&u.user&&typeof u.user=="object"?u.user:u||{};return{id:typeof g.id=="number"?g.id:void 0,username:g.username||g.name||void 0,email:g.email||void 0,balance:typeof g.balance=="number"?g.balance:void 0,role:g.role||void 0,status:g.status||void 0,allowed_groups:Array.isArray(g.allowed_groups)?g.allowed_groups:void 0,concurrency:typeof g.concurrency=="number"?g.concurrency:void 0}}});return p.status==="live"&&p.data&&l.saveAccountIdentity(p.data).catch(()=>{}),p},getDashboard:m=>c("user_get_dashboard",{},{cacheKey:"user_dashboard",bypassCache:m?.bypassCache,transform:p=>{const u=p&&typeof p=="object"?p:{};return{total_api_keys:pe(u.total_api_keys),active_api_keys:pe(u.active_api_keys),total_requests:pe(u.total_requests),total_input_tokens:pe(u.total_input_tokens),total_output_tokens:pe(u.total_output_tokens),total_cache_creation_tokens:pe(u.total_cache_creation_tokens),total_cache_read_tokens:pe(u.total_cache_read_tokens),total_cache_tokens:pe(u.total_cache_tokens),total_tokens:pe(u.total_tokens),total_cost:pe(u.total_cost),total_actual_cost:pe(u.total_actual_cost,pe(u.total_cost)),today_requests:pe(u.today_requests),today_input_tokens:pe(u.today_input_tokens),today_output_tokens:pe(u.today_output_tokens),today_cache_creation_tokens:pe(u.today_cache_creation_tokens),today_cache_read_tokens:pe(u.today_cache_read_tokens),today_cache_tokens:pe(u.today_cache_tokens),today_tokens:pe(u.today_tokens),today_cost:pe(u.today_cost),today_actual_cost:pe(u.today_actual_cost,pe(u.today_cost)),average_duration_ms:pe(u.average_duration_ms),rpm:pe(u.rpm),tpm:pe(u.tpm)}}}),getUsageStats:async(m={},p)=>{const u=ma({api_key_id:m.api_key_id,group_id:m.group_id,model:m.model,start_date:m.start_date,end_date:m.end_date,timezone:m.timezone,period:m.period,stream:m.stream}),g=br(),y=ma({...u,timezone:m.timezone&&m.timezone!==g?m.timezone:void 0}),v=`usage_stats:${JSON.stringify(y)}`,f=m.todayDateKey||Gt(i());if(m.end_date&&m.end_date<f&&!(p!=null&&p.bypassCache)){const x=Ka(o,`${So}${v}`);if(x!=null&&x.data){const S=x.data;return{status:pe(S.total_requests)===0&&pe(S.total_tokens)===0&&pe(S.total_actual_cost)===0?"empty":"live",data:S,fetched_at:x.fetched_at,source:"cache",route:"mcp:user_get_usage_stats"}}}return c("user_get_usage_stats",Object.keys(u).length>0?{query:u}:{},{cacheKey:v,bypassCache:p?.bypassCache,transform:x=>{const S=x&&typeof x=="object"?x:{},h=pe(S.total_cost??S.cost),C=pe(S.total_actual_cost??S.actual_cost,h);return{...S,total_requests:pe(S.total_requests??S.requests),total_input_tokens:pe(S.total_input_tokens??S.input_tokens),total_output_tokens:pe(S.total_output_tokens??S.output_tokens),total_cache_tokens:pe(S.total_cache_tokens??S.cache_tokens),total_tokens:pe(S.total_tokens??S.tokens),total_cost:h,total_actual_cost:C,average_duration_ms:pe(S.average_duration_ms??S.avg_duration_ms)}},isEmpty:x=>pe(x.total_requests)===0&&pe(x.total_tokens)===0&&pe(x.total_actual_cost)===0})},listUsage:(m={},p)=>{const u=Math.min(ln,Math.max(1,Number(m.page_size||100))),g=ma({page:m.page??1,page_size:u,api_key_id:m.api_key_id,group_id:m.group_id,model:m.model,start_date:m.start_date,end_date:m.end_date,timezone:m.timezone,period:m.period,stream:m.stream});return c("user_list_usage",{query:g},{cacheKey:`usage_list:${JSON.stringify(g)}`,bypassCache:p?.bypassCache,transform:y=>{const v=Array.isArray(y)?y:Array.isArray(y?.items)?y.items:Array.isArray(y?.data)?y.data:[],f=pe(y?.total,v.length),x=pe(y?.page_size,u)||u;return{items:v,total:f,page:pe(y?.page,Number(m.page||1)),page_size:x,pages:y?.pages!==void 0?pe(y.pages):Math.max(1,Math.ceil(f/x))}},isEmpty:y=>!Array.isArray(y.items)||y.items.length===0})},listApiKeys:(m={},p)=>{const u=Math.min(ln,Math.max(1,Number(m.page_size||100))),g=ma({page:m.page??1,page_size:u,search:m.search,status:m.status,group_id:m.group_id});return c("user_list_api_keys",{query:g},{cacheKey:`api_keys:${JSON.stringify(g)}`,bypassCache:p?.bypassCache,transform:y=>{const v=(Array.isArray(y)?y:Array.isArray(y?.items)?y.items:Array.isArray(y?.keys)?y.keys:Array.isArray(y?.data)?y.data:[]).map(S=>{if(!S||typeof S!="object")return S;const{key:h,...C}=S;return C}),f=pe(y?.total,v.length),x=pe(y?.page_size,u)||u;return{items:v,total:f,page:pe(y?.page,Number(m.page||1)),page_size:x,pages:y?.pages!==void 0?pe(y.pages):Math.max(1,Math.ceil(f/x))}},isEmpty:y=>!Array.isArray(y.items)||y.items.length===0})},revealApiKey:m=>{const p=Math.floor(Number(m));return c("user_reveal_api_key",{id:p},{bypassCache:!0})},createApiKey:(m,p)=>{const u=typeof m.group_id=="number"?`g${m.group_id}`:"g0",g=Math.random().toString(36).slice(2,10),y=p?.idempotencyKey&&p.idempotencyKey.trim()||`buzz-key-${u}-${i()}-${g}`,v=ma({name:m.name,group_id:m.group_id,quota:m.quota,expires_in_days:m.expires_in_days,ip_whitelist:m.ip_whitelist,ip_blacklist:m.ip_blacklist});return c("user_create_api_key",{idempotency_key:y,body:v},{bypassCache:!0})},listGroups:m=>c("user_list_groups",{},{cacheKey:"user_groups",bypassCache:m?.bypassCache,transform:p=>Array.isArray(p)?p:Array.isArray(p?.groups)?p.groups:Array.isArray(p?.items)?p.items:Array.isArray(p?.data)?p.data:[],isEmpty:p=>!Array.isArray(p)||p.length===0}),getPlatformQuotas:m=>c("user_get_platform_quotas",{},{cacheKey:"platform_quotas",bypassCache:m?.bypassCache,transform:p=>{if(Array.isArray(p))return{platform_quotas:p,quotas:p};const u=p&&typeof p=="object"?p:{},g=Array.isArray(u.platform_quotas)?u.platform_quotas:Array.isArray(u.quotas)?u.quotas:Array.isArray(u.items)?u.items:[];return{...u,platform_quotas:g}}}),getModelCatalog:(m={},p)=>{const u=ma({if_none_match:m.if_none_match});return c("user_get_model_catalog",Object.keys(u).length>0?{query:u}:{},{bypassCache:p?.bypassCache??!0})},fetchDailyUsageCurve:async m=>{const p="mcp:user_get_usage_stats(daily_curve)",u=yr(m.start_date,m.end_date);if(u.length===0)return{status:"empty",data:{trend:[],start_date:m.start_date,end_date:m.end_date,granularity:"day"},fetched_at:new Date(i()).toISOString(),source:"mcp",route:p};const g=m.todayDateKey||Gt(i()),y=Math.min(fr,Math.max(1,Number(m.concurrency??fr)));let v=null,f=!1,x=!1,S=null,h=null;const C=await cn(u,y,async N=>{var E,R;const A=N<g,I=un(N,m);if(A&&!m.bypassCache){const M=Ka(o,I);if(M!=null&&M.data)return x=!0,(!h||M.fetched_at>h)&&(h=M.fetched_at),{ok:!0,point:M.data}}if(v)return{ok:!1,error:v};const $=ma({start_date:N,end_date:N,timezone:m.timezone,api_key_id:m.api_key_id,group_id:m.group_id,model:m.model}),k=await c("user_get_usage_stats",{query:$},{bypassCache:!0});if(k.status==="error"){if(((E=k.error)==null?void 0:E.http_status)===401?v=k.error:!S&&k.error&&(S=k.error),((R=k.error)==null?void 0:R.http_status)!==401){const M=Ka(o,I);if(M!=null&&M.data)return x=!0,{ok:!0,point:M.data}}return{ok:!1,error:k.error||{http_status:null,message:"Erro ao consultar dia"}}}const O=k.data||{},F={date:N,requests:pe(O.total_requests),input_tokens:pe(O.total_input_tokens),output_tokens:pe(O.total_output_tokens),cache_creation_tokens:pe(O.total_cache_creation_tokens),cache_read_tokens:pe(O.total_cache_read_tokens,pe(O.total_cache_tokens)),total_tokens:pe(O.total_tokens),cost:pe(O.total_cost),actual_cost:pe(O.total_actual_cost,pe(O.total_cost))},H=k.fetched_at||new Date(i()).toISOString();return f=!0,(!h||H>h)&&(h=H),dn(o,I,{fetched_at:H,data:F,route:p}),{ok:!0,point:F}});if(v)return{status:"error",data:null,fetched_at:null,source:"none",route:p,error:v};const b=[];let w=0;for(const N of C)N.ok?b.push(N.point):w+=1;if(b.length===0)return{status:"error",data:null,fetched_at:null,source:"none",route:p,error:S||{http_status:null,message:"N\xE3o foi poss\xEDvel carregar a curva de uso via MCP."}};const _={trend:b,start_date:m.start_date,end_date:m.end_date,granularity:"day"},T=b.some(N=>N.requests>0||N.total_tokens>0||N.actual_cost>0),z=h||new Date(i()).toISOString();return w>0&&!f?{status:"stale",data:_,fetched_at:z,source:"cache",route:p,error:S||void 0}:{status:T?"live":"empty",data:_,fetched_at:z,source:f?"mcp":x?"cache":"mcp",route:p,...S&&w>0?{error:S}:{}}},fetchPaginatedUsageLogs:async(m={},p={})=>{var u,g,y,v,f,x;const S="mcp:user_list_usage(paginated)",h=Math.min(ln,Math.max(1,Number(m.pageSize??ln))),C=Math.max(1,Number(m.maxPages??uc)),b=F=>c("user_list_usage",{query:ma({page:F,page_size:h,start_date:m.start_date,end_date:m.end_date,timezone:m.timezone,period:m.period,api_key_id:m.api_key_id,group_id:m.group_id,model:m.model,stream:m.stream})},{cacheKey:`usage_list_p${F}_${h}_${m.start_date||""}_${m.end_date||""}_${m.model||""}_${m.api_key_id||""}_${m.group_id||""}`,bypassCache:m.bypassCache,transform:H=>{const M=Array.isArray(H)?H:Array.isArray(H?.items)?H.items:Array.isArray(H?.data)?H.data:[],L=pe(H?.total,M.length),V=pe(H?.page_size,h)||h;return{items:M,total:L,page:pe(H?.page,F),page_size:V,pages:H?.pages!==void 0?pe(H.pages):Math.max(1,Math.ceil(L/V))}}}),w=[];let _=0,T=0,z=!1,N=null,E=!1;const R=await b(1);if(R.status==="error")return{status:"error",data:null,fetched_at:null,source:"none",route:S,error:R.error};R.status==="stale"&&(E=!0),R.fetched_at&&(N=R.fetched_at);const A=Array.isArray((u=R.data)==null?void 0:u.items)?R.data.items:[];w.push(...A),T=1,typeof((g=R.data)==null?void 0:g.total)=="number"&&R.data.total>_&&(_=R.data.total);const I=typeof((y=R.data)==null?void 0:y.pages)=="number"&&R.data.pages>0?R.data.pages:_>0?Math.ceil(_/h):null;if(A.length>=h&&C>1&&(I===null||I>1)){const F=I!==null?Math.min(C,I):C,H=[];for(let M=2;M<=F;M++)H.push(M);if(H.length>0){const M=await cn(H,fr,L=>b(L));for(let L=0;L<M.length;L++){const V=M[L];if(V.status==="error"){if(((v=V.error)==null?void 0:v.http_status)===401)return{status:"error",data:null,fetched_at:null,source:"none",route:S,error:V.error};z=!0;break}V.status==="stale"&&(E=!0),V.fetched_at&&(!N||V.fetched_at>N)&&(N=V.fetched_at);const re=Array.isArray((f=V.data)==null?void 0:f.items)?V.data.items:[];if(w.push(...re),T+=1,typeof((x=V.data)==null?void 0:x.total)=="number"&&V.data.total>_&&(_=V.data.total),re.length<h)break}}}(_>w.length||I!==null&&I>C||T===C&&w.length>=C*h)&&(z=!0);const $=Math.max(_,w.length);$>w.length&&(z=!0);const k={items:w,total:$,pagesFetched:T,maxPages:C,pageSize:h,truncated:z,sampleSize:w.length,notice:z&&w.length>0?Us(w.length):null,byModel:Fs(w),byGroup:Os(w,p),byApiKey:Ds(w,Gt(i())),byAgent:xo(w)},O=N||new Date(i()).toISOString();return w.length===0?{status:"empty",data:k,fetched_at:O,source:E?"cache":"mcp",route:S}:{status:E?"stale":"live",data:k,fetched_at:O,source:E?"cache":"mcp",route:S}}}}function Ls(a){const t=String(a||"").trim().toLowerCase();return t?t.includes("openai")?"OpenAI":t.includes("anthropic")||t.includes("claude")?"Claude":t.includes("antigravity")?"Antigravity":t.includes("gemini")?"Gemini":t.includes("grok")?"Grok":a.replace(/^nexusmind_/,""):"Roteador local"}function cc(a){if(a.length===0)return null;const t=[...a].sort((e,o)=>e-o);return t[Math.floor(t.length/2)]}async function Rs(a,t={}){const e=t.now??(()=>Date.now()),o="local:router-telemetry",n=new Map;try{const l=await vo(a),d=Array.isArray(l?.recent_events)?l.recent_events:[];for(const s of d){const c=String(s.provider||"nexusmind_router").trim()||"nexusmind_router";let m=n.get(c);m||(m={id:c,label:Ls(c),ok:0,total:0,latencies:[],source:"local_router"},n.set(c,m)),m.total+=1,Number(s.status)>=200&&Number(s.status)<300&&(m.ok+=1);const p=Number(s.latency_ms);Number.isFinite(p)&&p>0&&m.latencies.push(p)}}catch{}try{const l=t.qualityBench??Ba();for(const d of Object.values(l||{})){if(!d||typeof d!="object")continue;const s=String(d.group||"quality_bench").trim()||"quality_bench";let c=n.get(s);c||(c={id:s,label:Ls(s),ok:0,total:0,latencies:[],source:"quality_bench"},n.set(s,c)),c.total+=1,d.online&&d.toolCallOk!==!1&&(c.ok+=1),typeof d.latencyMs=="number"&&Number.isFinite(d.latencyMs)&&d.latencyMs>0&&c.latencies.push(d.latencyMs)}}catch{}const r=Array.from(n.values()).filter(l=>l.total>0).map(l=>({id:l.id,label:l.label,availabilityPct:Math.round(l.ok/l.total*1e3)/10,p50Ms:cc(l.latencies),requests:l.total,source:l.source})).sort((l,d)=>d.requests-l.requests),i=new Date(e()).toISOString();return r.length===0?{status:"empty",data:[],fetched_at:i,source:"none",route:o}:{status:"live",data:r,fetched_at:i,source:"mcp",route:o}}function ea(a){if(typeof a!="string")return!1;const t=a.trim();return!(t.length<8||t.includes("***")||t.includes("...")||t.includes("\u2022\u2022"))}function pc(){try{const a=new URL(Zo),t=a.hostname.startsWith("api.")?a.hostname:`api.${a.hostname}`;return`${a.protocol}//${t}`}catch{return"https://api.nexusmind.digital"}}const vt=pc(),lt=`${vt}/v1`,Wa=`${vt}/v1beta`,qs=`${vt}/antigravity/v1beta`;function Ga(a){return`${a}_API_KEY`}const wr=Object.freeze({openai:{platformKey:"openai",label:"OpenAI",logoKey:"openai",accentToken:"var(--accent-9)",accentSoftToken:"var(--accent-3)",accentBorderToken:"var(--accent-7)",engine:"openai",baseUrl:lt,piApi:"openai-responses",piBaseUrl:lt,apiKeyEnv:Ga("OPENAI"),defaultModel:"gpt-6.1-terra",defaultCtx:131072,defaultOut:8192,isGeneric:!1},anthropic:{platformKey:"anthropic",label:"Anthropic",logoKey:"claude",accentToken:"var(--accent-9)",accentSoftToken:"var(--accent-3)",accentBorderToken:"var(--accent-7)",engine:"anthropic",baseUrl:vt,piApi:"anthropic-messages",piBaseUrl:vt,apiKeyEnv:Ga("ANTHROPIC"),defaultModel:"claude-sonnet-4-6",defaultCtx:2e5,defaultOut:8192,isGeneric:!1},gemini:{platformKey:"gemini",label:"Gemini",logoKey:"gemini",accentToken:"var(--accent-9)",accentSoftToken:"var(--accent-3)",accentBorderToken:"var(--accent-7)",engine:"openai",baseUrl:lt,nativeBaseUrl:Wa,piApi:"google-generative-ai",piBaseUrl:Wa,apiKeyEnv:Ga("GEMINI"),defaultModel:"gemini-2.5-flash",defaultCtx:1048576,defaultOut:65536,isGeneric:!1},antigravity:{platformKey:"antigravity",label:"Antigravity",logoKey:"gemini",accentToken:"var(--accent-9)",accentSoftToken:"var(--accent-3)",accentBorderToken:"var(--accent-7)",engine:"openai",baseUrl:lt,nativeBaseUrl:qs,piApi:"google-generative-ai",piBaseUrl:qs,apiKeyEnv:Ga("ANTIGRAVITY"),defaultModel:"gemini-2.5-flash",defaultCtx:1048576,defaultOut:65536,isGeneric:!1},grok:{platformKey:"grok",label:"Grok",logoKey:"grok",accentToken:"var(--accent-9)",accentSoftToken:"var(--accent-3)",accentBorderToken:"var(--accent-7)",engine:"openai",baseUrl:lt,piApi:"openai-completions",piBaseUrl:lt,apiKeyEnv:Ga("GROK"),defaultModel:"grok-4.5",defaultCtx:131072,defaultOut:8192,isGeneric:!1}}),mc=Object.freeze({openai:"nexusmind_openai",anthropic:"nexusmind_anthropic",gemini:"nexusmind_gemini",antigravity:"nexusmind_antigravity",grok:"nexusmind_grok"});function Rt(a,t){const e=String(a||"").trim().toLowerCase();if(e==="claude")return"anthropic";if(e==="xai")return"grok";if(e==="google"||e==="google-ai"||e==="vertex-gemini")return"gemini";if(e)return e;const o=String(t||"").trim().toLowerCase();return o.includes("antigravity")?"antigravity":o.includes("gemini")?"gemini":o.includes("claude")||o.includes("anthropic")?"anthropic":o.includes("grok")||o.includes("xai")?"grok":o.includes("openai")||o.includes("gpt")?"openai":"custom"}function _r(a){return String(a||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]+/g,"_").replace(/^_+|_+$/g,"").slice(0,40)||"group"}function Co(a,t){const e=Rt(a,t),o=wr[e];if(o)return o;const n=e==="custom"?String(t||"").trim()||"Grupo":e.charAt(0).toUpperCase()+e.slice(1),r=_r(e==="custom"?t||"custom":e).toUpperCase();return{platformKey:e,label:n,logoKey:"generic",accentToken:"var(--accent-9)",accentSoftToken:"var(--accent-3)",accentBorderToken:"var(--accent-7)",engine:"openai",baseUrl:lt,piApi:"openai-completions",piBaseUrl:lt,apiKeyEnv:Ga(`NEXUSMIND_${r}`),defaultModel:"",defaultCtx:131072,defaultOut:8192,isGeneric:!0}}function Mo(a,t){const e=Rt(a.platform,a.name),o=mc[e];if(o&&!t.has(o))return t.add(o),o;const n=_r(a.name||e),r=n.startsWith("nexusmind_")?n:`nexusmind_${n}`;if(!t.has(r))return t.add(r),r;const i=`${r}_${a.id}`;return t.add(i),i}function gc(a){return typeof a!="number"||!Number.isFinite(a)||a<=0?"1x":`${Number(a.toFixed(2))}x`}function js(a){const t=Array.isArray(a.keys)?a.keys:[],e=a.rates&&typeof a.rates=="object"?a.rates:{},o=a.localKeys&&typeof a.localKeys=="object"?a.localKeys:{},n=new Map;for(const m of t)!m||typeof m.group_id!="number"||String(m.status||"active").toLowerCase()!=="active"||n.has(m.group_id)||n.set(m.group_id,m);const r=!!a.onlyKeyedGroups&&n.size>0,i=new Map;for(const m of Array.isArray(a.groups)?a.groups:[])if(m&&typeof m.id=="number"){if(r&&!n.has(m.id))continue;i.set(m.id,m)}for(const m of t)if(m!=null&&m.group&&typeof m.group.id=="number"){if(r&&!n.has(m.group.id))continue;i.has(m.group.id)||i.set(m.group.id,m.group)}const l={openai:1,anthropic:2,antigravity:3,grok:4,gemini:5},d=Array.from(i.values()).sort((m,p)=>{const u=l[Rt(m.platform,m.name)]??99,g=l[Rt(p.platform,p.name)]??99;return u!==g?u-g:String(m.name||"").localeCompare(String(p.name||""))}),s=new Set,c=[];for(const m of d){const p=Mo(m,s),u=Co(m.platform,m.name),g=n.get(m.id)||null,y=typeof o[p]=="string"?o[p].trim():"",v=typeof g?.key=="string"?g.key.trim():"",f=ea(v)?v:ea(y)?y:"",x=!!f,S=!!(g||x),h=String(m.name||u.label).trim()||u.label,C=S&&!x?`chave ${h} sem segredo neste computador`:null,b=String(m.status||"active").toLowerCase(),w=b==="active",_=w&&S;let T=null;w?S?C&&(T=C):T="Sem chave ativa vinculada a este grupo":T=`Grupo inativo na conta (${b})`;const z=e[String(m.id)],N=typeof z=="number"&&Number.isFinite(z)&&z>0?z:typeof m.rate_multiplier=="number"&&Number.isFinite(m.rate_multiplier)&&m.rate_multiplier>0?m.rate_multiplier:1,E=h.toLowerCase().startsWith("nexusmind")?h:`NexusMind ${h}`;c.push({id:p,groupId:m.id,platformKey:u.platformKey,platformLabel:u.label,groupName:h,displayName:E,description:String(m.description||"").trim()||`Grupo ${h} (${u.label}) via NexusMind Gateway`,logoKey:u.logoKey,accentToken:u.accentToken,accentSoftToken:u.accentSoftToken,accentBorderToken:u.accentBorderToken,rateMultiplier:N,subscriptionType:String(m.subscription_type||"standard"),isExclusive:!!m.is_exclusive,status:b,hasActiveKey:S,hasLocalSecret:x,missingSecretWarning:C,enabled:_,disabledReason:T,activeKeyId:g?.id??null,activeKeyName:g?.name??null,defaultKey:f,defaultModel:u.defaultModel,defaultCtx:u.defaultCtx,defaultOut:u.defaultOut,engine:u.engine,baseUrl:u.baseUrl,nativeBaseUrl:u.nativeBaseUrl,piApi:u.piApi,piBaseUrl:u.piBaseUrl,apiKeyEnv:u.apiKeyEnv,isGenericPlatform:u.isGeneric,isOfflineFallback:!1})}return c}function Sr(a={}){return[{id:"nexusmind_openai",platform:"openai",name:"Saldo OpenAI"},{id:"nexusmind_anthropic",platform:"anthropic",name:"Saldo Claude"},{id:"nexusmind_antigravity",platform:"antigravity",name:"Antigravity-Saldo"},{id:"nexusmind_grok",platform:"grok",name:"Grok"},{id:"nexusmind_gemini",platform:"gemini",name:"Gemini-Saldo"}].map(t=>{const e=Co(t.platform,t.name),o=typeof a[t.id]=="string"?a[t.id].trim():"",n=ea(o);return{id:t.id,groupId:null,platformKey:e.platformKey,platformLabel:e.label,groupName:t.name,displayName:`NexusMind ${t.name}`,description:`${t.name} (modo offline \u2014 sem conex\xE3o)`,logoKey:e.logoKey,accentToken:e.accentToken,accentSoftToken:e.accentSoftToken,accentBorderToken:e.accentBorderToken,rateMultiplier:1,subscriptionType:"standard",isExclusive:!1,status:"offline",hasActiveKey:n,hasLocalSecret:n,missingSecretWarning:n?null:`chave ${t.name} sem segredo neste computador`,enabled:n,disabledReason:n?null:"Sem conex\xE3o e sem chave local em auth.json",activeKeyId:null,activeKeyName:null,defaultKey:n?o:"",defaultModel:e.defaultModel,defaultCtx:e.defaultCtx,defaultOut:e.defaultOut,engine:e.engine,baseUrl:e.baseUrl,nativeBaseUrl:e.nativeBaseUrl,piApi:e.piApi,piBaseUrl:e.piBaseUrl,apiKeyEnv:e.apiKeyEnv,isGenericPlatform:e.isGeneric,isOfflineFallback:!0}})}function Nr(a){const t={};for(const e of a)e!=null&&e.id&&(t[e.id]=e);return t}async function Cr(a,t){var e;const o=await t.getToken(),n=$t(o,t.preferMcp);let r,i,l=null;if(n){const g=Pt(a,{mcpUrl:t.mcpUrl,getToken:()=>o,storage:t.storage,timeoutMs:t.timeoutMs,now:t.now?()=>t.now().getTime():void 0}),[y,v]=await Promise.all([g.listGroups(),g.listApiKeys({page:1,page_size:100})]);r=y,i=v}else{const g=da(a,{baseUrl:t.baseUrl,getToken:()=>o,storage:t.storage,timeoutMs:t.timeoutMs,now:t.now}),[y,v,f]=await Promise.all([g.listAvailableGroups(),g.listApiKeys({page:1,page_size:100}),g.getUserGroupRates()]);r=y,i=v,l=f}const d=Array.isArray(r.data)?r.data:[],s=Array.isArray((e=i.data)==null?void 0:e.items)?i.data.items:[],c=l!=null&&l.data&&typeof l.data=="object"?l.data:null;if((r.status==="error"||r.status==="empty")&&d.length===0&&s.length===0)return{status:r.status==="error"?"error":"empty",data:null,fetched_at:r.fetched_at||i.fetched_at||null,source:r.source,route:n?"mcp:user_list_api_keys":"/groups/available",error:r.error||i.error};const m=t.onlyKeyedGroups!==void 0?t.onlyKeyedGroups:s.length>0,p=js({groups:d,keys:s,rates:c,localKeys:t.localKeys,onlyKeyedGroups:m}),u=r.status==="stale"||i.status==="stale";return{status:p.length===0?"empty":u?"stale":"live",data:p,fetched_at:r.fetched_at||i.fetched_at||(t.now?t.now():new Date).toISOString(),source:r.source!=="none"?r.source:i.source,route:n?"mcp:user_list_api_keys":"/groups/available",...r.error||i.error?{error:r.error||i.error}:{}}}function Bs(a){const t={};for(const e of a)e!=null&&e.id&&(t[e.id]={id:e.id,groupName:e.groupName,platform:e.platformKey,engine:e.engine,api_key_env:e.apiKeyEnv,base_url:e.baseUrl,...e.nativeBaseUrl?{native_base_url:e.nativeBaseUrl}:{},display_name:e.displayName,description:e.description,default_ctx:e.defaultCtx,default_out:e.defaultOut,default_model:e.defaultModel,pi_api:e.piApi,pi_baseUrl:e.piBaseUrl,rate_multiplier:e.rateMultiplier,enabled:e.enabled,has_active_key:e.hasActiveKey,has_local_secret:e.hasLocalSecret,missing_secret_warning:e.missingSecretWarning});return t}const Ks="O servidor NexusMind ainda n\xE3o suporta leitura autom\xE1tica de chaves existentes (user_reveal_api_key); novas chaves foram criadas apenas para grupos ativos sem chave local.",Ws=`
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
`;function Gs(a,t){if(a===410)return!0;const e=String(t||"").toLowerCase();return e.includes("not active")||e.includes("revoked")||e.includes("inactive")||e.includes("expired")||e.includes("disabled")||e.includes("410")}function fc(a){if(!a)return()=>!1;const t=new Set,e=new Set,o=(n,r)=>{!n||typeof n!="object"||n.enabled!==!1&&(r&&r.trim()&&e.add(r.trim().toLowerCase()),typeof n.id=="number"&&Number.isFinite(n.id)?t.add(n.id):typeof n.id=="string"&&n.id.trim()&&e.add(n.id.trim().toLowerCase()),typeof n.groupId=="number"&&Number.isFinite(n.groupId)&&t.add(n.groupId),typeof n.provider_id=="string"&&n.provider_id.trim()&&e.add(n.provider_id.trim().toLowerCase()))};if(a instanceof Set)for(const n of a)typeof n=="number"&&Number.isFinite(n)?t.add(n):typeof n=="string"&&n.trim()&&e.add(n.trim().toLowerCase());else if(Array.isArray(a))for(const n of a)typeof n=="number"&&Number.isFinite(n)?t.add(n):typeof n=="string"&&n.trim()?e.add(n.trim().toLowerCase()):n&&typeof n=="object"&&o(n);else if(typeof a=="object")for(const[n,r]of Object.entries(a))r===!0?n.trim()&&e.add(n.trim().toLowerCase()):r&&typeof r=="object"&&o(r,n);return t.size===0&&e.size===0?()=>!1:n=>{if(typeof n.id=="number"&&t.has(n.id))return!0;const r=String(n.provider_id||"").trim().toLowerCase();return!!(r&&e.has(r))}}function Vs(a,t){const e={};if(!Array.isArray(a)||!Array.isArray(t))return e;const o=new Map;for(const n of t)if(n&&typeof n.id=="number"&&Number.isFinite(n.id)&&typeof n.provider_id=="string"){const r=n.provider_id.trim();r&&o.set(n.id,r)}for(const n of a){if(!n||typeof n!="object"||String(n.status??"active").trim().toLowerCase()!=="active")continue;const r=typeof n.group_id=="number"&&Number.isFinite(n.group_id)?n.group_id:null;if(r===null)continue;const i=o.get(r);if(!i)continue;const l=typeof n.key=="string"?n.key.trim():"";l&&(e[i]||(e[i]=l))}return e}function pn(a,t){const e={};if(!t)return e;const o=a||{};for(const[n,r]of Object.entries(t)){const i=typeof r=="string"?r.trim():"";!n||!i||o[n]!==i&&(e[n]=i)}return e}async function Va(a,t){var e;const o={};for(const[i,l]of Object.entries(t||{})){const d=String(i||"").trim(),s=typeof l=="string"?l.trim():"";d&&s&&(o[d]=s)}const n=Object.keys(o);if(n.length===0)return{written:0,providers:[]};if(!((e=a?.host)!=null&&e.spawn))throw new Error("ctx.host.spawn indispon\xEDvel para gravar segredos locais com 0600");const r=await a.host.spawn("python",{args:[Ws,JSON.stringify(o)]});return r&&r.exited&&await r.exited,{written:n.length,providers:n}}function Mr(a){const t=String(a.name||"").trim();return t?`Buzz ${t}`:`Buzz Grupo ${a.id}`}async function Hs(a){var t,e,o,n,r,i,l,d,s;const{mcpClient:c,groups:m,activeGroups:p,existingLocalKeys:u,saveLocalKeys:g,ctx:y,knownAccountKeys:v}=a,f=[],x=[],S=[],h=[];if(!Array.isArray(m)||m.length===0)return{secrets:{},revealedProviders:f,createdProviders:x,skippedProviders:S,revealUnsupported:!1,warning:null,errors:h};const C=fc(p);let b=[];if(Array.isArray(v))b=[...v];else{const A=await c.listApiKeys({page:1,page_size:100},{bypassCache:!0}).catch(()=>null);if(!A||A.status==="error")return{secrets:{},revealedProviders:f,createdProviders:x,skippedProviders:S,revealUnsupported:!1,warning:null,errors:[{groupId:0,providerId:"",message:((t=A?.error)==null?void 0:t.message)||"Falha ao listar chaves da conta via MCP"}]};b=Array.isArray((e=A.data)==null?void 0:e.items)?A.data.items:[]}const w=new Map;for(const A of b){if(!A||typeof A!="object"||String(A.status??"active").trim().toLowerCase()!=="active")continue;const I=typeof A.group_id=="number"&&Number.isFinite(A.group_id)?A.group_id:null;if(I===null)continue;const $=w.get(I)||[];$.push(A),w.set(I,$)}const _=u||{},T={};let z=typeof c.revealApiKey!="function";const N=(A,I)=>{const $=Mr(I).toLowerCase();return[...A].sort((k,O)=>{const F=String(k?.name||"").trim().toLowerCase(),H=String(O?.name||"").trim().toLowerCase(),M=F===$?0:F.startsWith("buzz ")?1:2,L=H===$?0:H.startsWith("buzz ")?1:2;return M!==L?M-L:Number(k?.id??0)-Number(O?.id??0)})},E=async A=>{var I;const $=A.provider_id.trim();if(T[$])return;if(typeof c.createApiKey!="function"){h.push({groupId:A.id,providerId:$,message:"Cliente MCP n\xE3o suporta user_create_api_key"});return}const k=Mr(A),O=await c.createApiKey({name:k,group_id:A.id}).catch(()=>null);if(O&&O.status==="live"&&O.data&&typeof O.data.key=="string"&&O.data.key.trim()){const F=O.data.key.trim();T[$]=F,x.push($);const H=w.get(A.id)||[];H.push({id:O.data.id,name:O.data.name||k,status:"active",group_id:A.id,key:F}),w.set(A.id,H);return}h.push({groupId:A.id,providerId:$,message:((I=O?.error)==null?void 0:I.message)||`Falha ao criar chave para ${A.name}`})};for(const A of m){if(!A||typeof A.id!="number"||!Number.isFinite(A.id)||!((o=A.provider_id)!=null&&o.trim()))continue;const I=A.provider_id.trim(),$=!!(typeof _[I]=="string"&&_[I].trim()),k=N(w.get(A.id)||[],A),O=C(A);if(k.length===0){O?await E(A):S.push(I);continue}const F=k.find(H=>typeof H.key=="string"&&H.key.trim().length>0);if(F&&typeof F.key=="string"){T[I]=F.key.trim(),f.push(I);continue}if(!z&&typeof c.revealApiKey=="function"){let H=!1,M=!0,L=!1;for(const V of k){const re=Number(V.id);if(!Number.isFinite(re)||re<=0)continue;const K=await c.revealApiKey(re).catch(()=>null);if(K&&K.status==="live"&&K.data&&typeof K.data.key=="string"&&K.data.key.trim()){T[I]=K.data.key.trim(),f.push(I),H=!0,M=!1;break}if(K&&vr((n=K.error)==null?void 0:n.http_status,(r=K.error)==null?void 0:r.message)){z=!0,M=!1;break}if(!(K&&Gs((i=K.error)==null?void 0:i.http_status,(l=K.error)==null?void 0:l.message))){M=!1,L=!0,h.push({groupId:A.id,providerId:I,message:((d=K?.error)==null?void 0:d.message)||`Falha ao revelar chave do grupo ${A.name}`});break}}if(H||L)continue;if(M){O?await E(A):S.push(I);continue}}z&&($||!O?S.push(I):await E(A))}const R=pn(_,T);return Object.keys(R).length>0&&(g?await g(R):(s=y?.host)!=null&&s.spawn&&await Va(y,R)),{secrets:R,revealedProviders:f,createdProviders:x,skippedProviders:S,revealUnsupported:z,warning:z?Ks:null,errors:h}}async function Ar(a){var t,e;const{mcpClient:o,apiClient:n,group:r,saveLocalKeys:i}=a,l=o||n,d=String(a.keyName||Mr(r)).trim()||`Buzz Grupo ${r.id}`;if(!l||typeof l.createApiKey!="function")return{ok:!1,providerId:r.provider_id,groupId:r.id,error:`Cliente indispon\xEDvel para criar chave de ${r.name}`};if(o&&typeof o.listApiKeys=="function"){const m=await o.listApiKeys({page:1,page_size:100},{bypassCache:!0}).catch(()=>null),p=(Array.isArray((t=m?.data)==null?void 0:t.items)?m.data.items:[]).find(u=>u&&u.group_id===r.id&&String(u.status??"active").trim().toLowerCase()==="active"&&String(u.name||"").trim().toLowerCase()===d.toLowerCase());if(p){let u=typeof p.key=="string"?p.key.trim():"";if(!u&&typeof o.revealApiKey=="function"&&Number(p.id)>0){const g=await o.revealApiKey(Number(p.id)).catch(()=>null);g&&g.status==="live"&&g.data&&typeof g.data.key=="string"&&g.data.key.trim()&&(u=g.data.key.trim())}if(u)return await i({[r.provider_id]:u}),{ok:!0,keyId:p.id,keyName:p.name||d,providerId:r.provider_id,groupId:r.id,reusedExisting:!0}}}const s=await l.createApiKey({name:d,group_id:r.id});if(s.status!=="live"||!s.data)return{ok:!1,providerId:r.provider_id,groupId:r.id,error:((e=s.error)==null?void 0:e.message)||`Falha ao criar chave para ${r.name}`};const c=typeof s.data.key=="string"?s.data.key.trim():"";return c?(await i({[r.provider_id]:c}),{ok:!0,keyId:s.data.id,keyName:s.data.name||d,providerId:r.provider_id,groupId:r.id}):{ok:!1,providerId:r.provider_id,groupId:r.id,error:"A API criou a chave, mas n\xE3o retornou o segredo."}}const Tr="nm_model_catalog_snapshot_v1",Js=5*60*1e3,Qs=10*60*1e3,Aa="chave sem segredo neste computador",Ir="as mudan\xE7as nos modelos entram em vigor depois de reiniciar o Buzz";let zr=null;function Ao(a){zr=a}function $r(){return zr}const vc=new Uint32Array([1116352408,1899447441,3049323471,3921009573,961987163,1508970993,2453635748,2870763221,3624381080,310598401,607225278,1426881987,1925078388,2162078206,2614888103,3248222580,3835390401,4022224774,264347078,604807628,770255983,1249150122,1555081692,1996064986,2554220882,2821834349,2952996808,3210313671,3336571891,3584528711,113926993,338241895,666307205,773529912,1294757372,1396182291,1695183700,1986661051,2177026350,2456956037,2730485921,2820302411,3259730800,3345764771,3516065817,3600352804,4094571909,275423344,430227734,506948616,659060556,883997877,958139571,1322822218,1537002063,1747873779,1955562222,2024104815,2227730452,2361852424,2428436474,2756734187,3204031479,3329325298]);function hc(a){if(typeof TextEncoder<"u")return new TextEncoder().encode(a);const t=[];for(let e=0;e<a.length;e++){let o=a.charCodeAt(e);o<128?t.push(o):o<2048?t.push(192|o>>6,128|o&63):t.push(224|o>>12,128|o>>6&63,128|o&63)}return new Uint8Array(t)}function yc(a){const t=hc(a),e=t.length*8,o=Math.ceil((t.length+9)/64)*64,n=new Uint8Array(o);n.set(t),n[t.length]=128;const r=new DataView(n.buffer);r.setUint32(o-8,Math.floor(e/4294967296),!1),r.setUint32(o-4,e>>>0,!1);let i=1779033703,l=3144134277,d=1013904242,s=2773480762,c=1359893119,m=2600822924,p=528734635,u=1541459225;const g=new Uint32Array(64);for(let y=0;y<o;y+=64){for(let _=0;_<16;_++)g[_]=r.getUint32(y+_*4,!1);for(let _=16;_<64;_++){const T=(g[_-15]>>>7|g[_-15]<<25)^(g[_-15]>>>18|g[_-15]<<14)^g[_-15]>>>3,z=(g[_-2]>>>17|g[_-2]<<15)^(g[_-2]>>>19|g[_-2]<<13)^g[_-2]>>>10;g[_]=g[_-16]+T+g[_-7]+z>>>0}let v=i,f=l,x=d,S=s,h=c,C=m,b=p,w=u;for(let _=0;_<64;_++){const T=(h>>>6|h<<26)^(h>>>11|h<<21)^(h>>>25|h<<7),z=h&C^~h&b,N=w+T+z+vc[_]+g[_]>>>0,E=(v>>>2|v<<30)^(v>>>13|v<<19)^(v>>>22|v<<10),R=v&f^v&x^f&x,A=E+R>>>0;w=b,b=C,C=h,h=S+N>>>0,S=x,x=f,f=v,v=N+A>>>0}i=i+v>>>0,l=l+f>>>0,d=d+x>>>0,s=s+S>>>0,c=c+h>>>0,m=m+C>>>0,p=p+b>>>0,u=u+w>>>0}return[i,l,d,s,c,m,p,u].map(y=>y.toString(16).padStart(8,"0")).join("")}function Pr(a){if(a===null||typeof a!="object")return JSON.stringify(a);if(Array.isArray(a))return`[${a.map(e=>Pr(e)).join(",")}]`;const t=a;return`{${Object.keys(t).sort().map(e=>`${JSON.stringify(e)}:${Pr(t[e])}`).join(",")}}`}function Er(a){const t={keys:[...a.keys].sort((e,o)=>e.id-o.id).map(e=>({id:e.id,name:e.name,status:e.status,group_id:e.group_id,expires_at:e.expires_at})),groups:[...a.groups].sort((e,o)=>e.id-o.id||e.provider_id.localeCompare(o.provider_id)).map(e=>({id:e.id,provider_id:e.provider_id,name:e.name,platform:e.platform,rate_multiplier:e.rate_multiplier,has_key:e.has_key,has_local_secret:e.has_local_secret,accounts:e.accounts,models:[...e.models].sort((o,n)=>o.id.localeCompare(n.id)).map(o=>({id:o.id,price:o.price,context_window:o.context_window,max_output:o.max_output,input:[...o.input].sort(),reasoning:o.reasoning,available:o.available}))}))};return yc(Pr(t))}function ga(a){if(a==null||a==="")return null;const t=Number(a);return Number.isFinite(t)?t:null}function Fr(a,t=1){const e=Number(a);return Number.isFinite(e)&&e>0?e:t}function bc(a){const t=String(a||"").trim().toLowerCase();return t==="litellm"||t==="models.dev"||t==="openrouter"||t==="override"||t==="channel"||t==="none"?t:"none"}function xc(a,t){if(!a||typeof a!="object")return{input_per_mtok:null,output_per_mtok:null,cache_read_per_mtok:null,cache_write_per_mtok:null,source:"none",effective_multiplier:t};const e=bc(a.source),o=ga(a.input_per_mtok),n=ga(a.output_per_mtok),r=ga(a.cache_read_per_mtok),i=ga(a.cache_write_per_mtok),l=Fr(a.effective_multiplier,t);return e==="none"||o===null&&n===null?{input_per_mtok:null,output_per_mtok:null,cache_read_per_mtok:null,cache_write_per_mtok:null,source:"none",effective_multiplier:l}:{input_per_mtok:o,output_per_mtok:n,cache_read_per_mtok:r,cache_write_per_mtok:i,source:e,effective_multiplier:l}}function kc(a,t){const e=String(typeof a=="string"?a:a?.id||"").trim();if(!e)return null;const o=typeof a=="object"&&a!==null?a:{},n=Array.isArray(o.input)?o.input.map(i=>String(i||"").trim()).filter(Boolean):[],r=Array.isArray(o.thinking_levels)?o.thinking_levels.map(i=>String(i||"").trim()).filter(Boolean):void 0;return{id:e,...typeof o.name=="string"&&o.name.trim()?{name:o.name.trim()}:{},price:xc(o.price,t),context_window:ga(o.context_window??o.contextWindow),max_output:ga(o.max_output??o.maxTokens),input:n,reasoning:typeof o.reasoning=="boolean"?o.reasoning:null,available:typeof o.available=="boolean"?o.available:!0,...r&&r.length>0?{thinking_levels:r}:{},...typeof o.tier=="string"&&o.tier.trim()?{tier:o.tier.trim()}:{}}}function Xs(a){const t=new Map,e=new Map,o=new Map;if(!a)return{byProviderId:t,byGroupId:e,byKeyId:o};if(Array.isArray(a)){for(const n of a){const r=String(n?.secret||"").trim();r&&(n.providerId&&t.set(String(n.providerId).trim(),r),typeof n.groupId=="number"&&Number.isFinite(n.groupId)&&e.set(n.groupId,r),typeof n.keyId=="number"&&Number.isFinite(n.keyId)&&o.set(n.keyId,r))}return{byProviderId:t,byGroupId:e,byKeyId:o}}for(const[n,r]of Object.entries(a)){const i=String(r||"").trim();i&&t.set(n.trim(),i)}return{byProviderId:t,byGroupId:e,byKeyId:o}}function Ys(a,t){if(t&&String(t).trim())return String(t).trim();const e=String(a||"").trim();return e?e.length<=10?`${e.slice(0,3)}\u2026`:`${e.slice(0,6)}\u2026${e.slice(-4)}`:""}function Or(a,t={}){const e=t.nowIso||new Date().toISOString(),o=Xs(t.localKeys),n=Array.isArray(a?.keys)?a.keys:[],r=Array.isArray(a?.groups)?a.groups:[],i=new Set,l=new Map,d=[...r].sort((u,g)=>Number(u?.id??0)-Number(g?.id??0));for(const u of d){const g=Number(u?.id);if(!Number.isFinite(g))continue;const y=typeof u?.provider_id=="string"&&u.provider_id.trim()?u.provider_id.trim():null;if(y&&!i.has(y))i.add(y),l.set(g,y);else{const v=Mo({id:g,name:String(u?.name||""),platform:String(u?.platform||"")},i);l.set(g,v)}}const s=n.filter(u=>u&&typeof u=="object").map(u=>{const g=Number(u.id),y=typeof u.group_id=="number"&&Number.isFinite(u.group_id)?u.group_id:null,v=y!==null?l.get(y):void 0,f=!!(o.byKeyId.has(g)||y!==null&&o.byGroupId.has(y)||v&&o.byProviderId.has(v));return{id:Number.isFinite(g)?g:0,name:String(u.name||"").trim()||`Chave #${g}`,status:String(u.status||"active").trim().toLowerCase(),key_hint:Ys(null,u.key_hint),group_id:y,expires_at:typeof u.expires_at=="string"?u.expires_at:null,has_local_secret:f}}),c=new Map;for(const u of s){if(u.group_id===null)continue;const g=c.get(u.group_id)||[];g.push(u),c.set(u.group_id,g)}const m=d.filter(u=>u&&typeof u=="object").map(u=>{const g=Number(u.id),y=String(u.name||"").trim()||`Grupo #${g}`,v=Rt(u.platform,y),f=l.get(g)||Mo({id:g,name:y,platform:v},i),x=Fr(u.rate_multiplier,1),S=c.get(g)||[],h=S.some(I=>I.status==="active"),C=typeof u.has_key=="boolean"?u.has_key:h,b=!!(o.byProviderId.has(f)||o.byGroupId.has(g)||S.some(I=>I.has_local_secret)),w=C&&!b,_=w?Aa:null,T=Array.isArray(u.models)?u.models:[],z=new Map;for(const I of T){const $=kc(I,x);$&&!z.has($.id)&&z.set($.id,$)}const N=u.endpoints&&typeof u.endpoints=="object"?u.endpoints:{},E={openai:typeof N.openai=="string"&&N.openai.trim()?N.openai.trim():lt,anthropic:typeof N.anthropic=="string"&&N.anthropic.trim()?N.anthropic.trim():vt,...typeof N.gemini=="string"&&N.gemini.trim()?{gemini:N.gemini.trim()}:v==="gemini"?{gemini:Wa}:{}},R=u.accounts&&typeof u.accounts=="object"?u.accounts:null,A=R?{active:Math.max(0,Number(R.active)||0),rate_limited:Math.max(0,Number(R.rate_limited)||0),error:Math.max(0,Number(R.error)||0)}:null;return{id:Number.isFinite(g)?g:0,provider_id:f,name:y,platform:v,rate_multiplier:x,has_key:C,has_local_secret:b,warning:_,needs_key_paste:w,endpoints:E,accounts:A,models:Array.from(z.values()).sort((I,$)=>I.id.localeCompare($.id)),keys:S}}),p=(typeof a?.hash=="string"&&a.hash.trim()?a.hash.trim():"")||Er({keys:s,groups:m});return{generated_at:typeof a?.generated_at=="string"&&a.generated_at.trim()?a.generated_at.trim():e,synced_at:e,hash:p,source:t.source??"mcp",keys:s,groups:m}}function Ha(){return{hasChanges:!1,affectsPi:!1,groupsAdded:[],groupsRemoved:[],keysAdded:[],keysRemoved:[],groupDiffs:[],totalModelsAdded:0,totalModelsRemoved:0,totalPriceChanges:0,totalUnavailable:0}}function wc(a,t){return a.input_per_mtok!==t.input_per_mtok||a.output_per_mtok!==t.output_per_mtok||a.cache_read_per_mtok!==t.cache_read_per_mtok||a.cache_write_per_mtok!==t.cache_write_per_mtok||a.source!==t.source}function Zs(a,t){if(!a){const f=t.groups.map(C=>({id:C.id,providerId:C.provider_id,name:C.name,modelCount:C.models.length})),x=t.keys.map(C=>({id:C.id,name:C.name,groupId:C.group_id})),S=t.groups.reduce((C,b)=>C+b.models.length,0),h=t.groups.reduce((C,b)=>C+b.models.filter(w=>!w.available).length,0);return{hasChanges:f.length>0||x.length>0||S>0,affectsPi:S>0||f.length>0,groupsAdded:f,groupsRemoved:[],keysAdded:x,keysRemoved:[],groupDiffs:[],totalModelsAdded:S,totalModelsRemoved:0,totalPriceChanges:0,totalUnavailable:h}}const e=new Map;for(const f of a.groups)e.set(f.id,f);const o=new Map;for(const f of t.groups)o.set(f.id,f);const n=new Map;for(const f of a.keys)n.set(f.id,f);const r=new Map;for(const f of t.keys)r.set(f.id,f);const i=[],l=[],d=[],s=[],c=[];for(const f of t.keys)n.has(f.id)||d.push({id:f.id,name:f.name,groupId:f.group_id});for(const f of a.keys)r.has(f.id)||s.push({id:f.id,name:f.name,groupId:f.group_id});let m=0,p=0,u=0,g=0;for(const f of t.groups){const x=e.get(f.id);if(!x){i.push({id:f.id,providerId:f.provider_id,name:f.name,modelCount:f.models.length}),m+=f.models.length,g+=f.models.filter(z=>!z.available).length;continue}const S=new Map;for(const z of x.models)S.set(z.id,z);const h=new Map;for(const z of f.models)h.set(z.id,z);const C=[],b=[],w=[],_=[],T=[];for(const z of f.models){const N=S.get(z.id);N?(wc(N.price,z.price)&&w.push({modelId:z.id,beforeInput:N.price.input_per_mtok,afterInput:z.price.input_per_mtok,beforeOutput:N.price.output_per_mtok,afterOutput:z.price.output_per_mtok}),N.available&&!z.available?_.push(z.id):!N.available&&z.available&&T.push(z.id)):(C.push(z.id),z.available||_.push(z.id))}for(const z of x.models)h.has(z.id)||b.push(z.id);(C.length>0||b.length>0||w.length>0||_.length>0||T.length>0)&&(c.push({groupId:f.id,providerId:f.provider_id,groupName:f.name,modelsAdded:C,modelsRemoved:b,priceChanges:w,becameUnavailable:_,becameAvailable:T}),m+=C.length,p+=b.length,u+=w.length,g+=_.length)}for(const f of a.groups)o.has(f.id)||(l.push({id:f.id,providerId:f.provider_id,name:f.name}),p+=f.models.length);const y=i.length>0||l.length>0||d.length>0||s.length>0||c.length>0,v=i.length>0||l.length>0||m>0||p>0||u>0||c.some(f=>f.becameUnavailable.length>0||f.becameAvailable.length>0);return{hasChanges:y,affectsPi:v,groupsAdded:i,groupsRemoved:l,keysAdded:d,keysRemoved:s,groupDiffs:c,totalModelsAdded:m,totalModelsRemoved:p,totalPriceChanges:u,totalUnavailable:g}}function el(a){if(!a.hasChanges)return null;const t=[];for(const o of a.groupsAdded)t.push(o.modelCount>0?`+grupo ${o.name} (${o.modelCount} ${o.modelCount===1?"modelo":"modelos"})`:`+grupo ${o.name}`);for(const o of a.groupsRemoved)t.push(`-grupo ${o.name}`);for(const o of a.groupDiffs){const n=[];o.modelsAdded.length>0&&n.push(`+${o.modelsAdded.length} ${o.modelsAdded.length===1?"modelo":"modelos"}`),o.modelsRemoved.length>0&&n.push(`-${o.modelsRemoved.length} ${o.modelsRemoved.length===1?"modelo":"modelos"}`),o.priceChanges.length>0&&n.push(`${o.priceChanges.length} ${o.priceChanges.length===1?"pre\xE7o atualizado":"pre\xE7os atualizados"}`),o.becameUnavailable.length>0&&n.push(`${o.becameUnavailable.length} ${o.becameUnavailable.length===1?"indispon\xEDvel":"indispon\xEDveis"}`),o.becameAvailable.length>0&&n.push(`${o.becameAvailable.length} ${o.becameAvailable.length===1?"reativado":"reativados"}`),n.length>0&&t.push(`${o.groupName}: ${n.join(", ")}`)}if(t.length===0&&(a.keysAdded.length>0&&t.push(`+${a.keysAdded.length} ${a.keysAdded.length===1?"chave":"chaves"}`),a.keysRemoved.length>0&&t.push(`-${a.keysRemoved.length} ${a.keysRemoved.length===1?"chave":"chaves"}`)),t.length===0)return null;const e=t.join(" \xB7 ");return a.affectsPi?`${e} \u2014 ${Ir}`:e}function tl(a,t={}){const e=[];for(const o of a.groups){if(!o.models||o.models.length===0)continue;const n=Rt(o.platform,o.name)==="anthropic",r=n?"anthropic-messages":"openai-completions",i=n?o.endpoints.anthropic||vt:o.endpoints.openai||lt,l=o.models.filter(s=>s.available!==!1).map(s=>{const c={id:s.id,name:s.name||s.id};return typeof s.context_window=="number"&&Number.isFinite(s.context_window)&&s.context_window>0&&(c.contextWindow=s.context_window),typeof s.max_output=="number"&&Number.isFinite(s.max_output)&&s.max_output>0&&(c.maxTokens=s.max_output),typeof s.reasoning=="boolean"&&(c.reasoning=s.reasoning),Array.isArray(s.thinking_levels)&&s.thinking_levels.length>0&&(c.thinkingLevels=[...s.thinking_levels]),Array.isArray(s.input)&&s.input.length>0&&(c.input=[...s.input]),s.price.source!=="none"&&s.price.input_per_mtok!==null&&s.price.output_per_mtok!==null&&(c.cost={input:s.price.input_per_mtok,output:s.price.output_per_mtok,...s.price.cache_read_per_mtok!==null?{cacheRead:s.price.cache_read_per_mtok}:{},...s.price.cache_write_per_mtok!==null?{cacheWrite:s.price.cache_write_per_mtok}:{}}),typeof s.tier=="string"&&s.tier.trim()&&(c.tier=s.tier.trim()),c});if(l.length===0)continue;const d=o.name.toLowerCase().startsWith("nexusmind")?o.name:`NexusMind ${o.name}`;e.push({id:o.provider_id,name:d,api:r,baseUrl:i,models:l})}return{version:1,generatedAt:a.generated_at,source:t.sourceVersion||"nexusmind-buzz-plugin",providers:e}}function al(a){const t={};for(const e of a.groups){if(!e.models||e.models.length===0)continue;const o=Co(e.platform,e.name),n=o.engine,r=n==="anthropic"?e.endpoints.anthropic||vt:e.endpoints.openai||lt,i=e.models.filter(d=>d.available!==!1).map(d=>{const s={name:d.id};return typeof d.context_window=="number"&&Number.isFinite(d.context_window)&&d.context_window>0&&(s.context_limit=d.context_window),d.price.source!=="none"&&d.price.input_per_mtok!==null&&d.price.output_per_mtok!==null&&(s.input_token_cost=d.price.input_per_mtok/1e6,s.output_token_cost=d.price.output_per_mtok/1e6),s});if(i.length===0)continue;const l=e.name.toLowerCase().startsWith("nexusmind")?e.name:`NexusMind ${e.name}`;t[`custom_${e.provider_id}`]={name:`custom_${e.provider_id}`,engine:n,display_name:l,description:`Grupo ${e.name} (${o.label}) via NexusMind Gateway`,api_key_env:o.apiKeyEnv,base_url:r,models:i,supports_streaming:!0,requires_auth:!0}}return t}function ol(a,t={}){return async({piCatalog:e,gooseProviders:o})=>{var n;if(!((n=a?.host)!=null&&n.writeFile))return{piWritten:!1,gooseWritten:!1,piPath:null,goosePaths:[]};const r=`${(t.piAgentDir||"~/.pi/agent/packages/nexusmind").replace(/\/+$/,"")}/catalog.json`,i=t.gooseConfigDir||"~/.config/goose/custom_providers";let l=!1,d=!1;const s=[];try{await a.host.writeFile(r,`${JSON.stringify(e,null,2)}
`),l=!0}catch(c){return{piWritten:!1,gooseWritten:!1,piPath:r,goosePaths:s,error:c!=null&&c.message?String(c.message):"Falha ao gravar catalog.json do Pi"}}try{for(const[c,m]of Object.entries(o)){const p=`${i.replace(/\/+$/,"")}/${c}.json`;await a.host.writeFile(p,`${JSON.stringify(m,null,2)}
`),s.push(p)}d=s.length>0}catch(c){return{piWritten:l,gooseWritten:!1,piPath:r,goosePaths:s,error:c!=null&&c.message?String(c.message):"Falha ao gravar provedores Goose"}}return{piWritten:l,gooseWritten:d,piPath:r,goosePaths:s}}}function _c(){try{if(typeof localStorage<"u"&&localStorage)return localStorage}catch{}return null}function Sc(a){if(!a)return null;try{const t=a.getItem(Tr);if(!t)return null;const e=JSON.parse(t);if(e&&typeof e=="object"&&typeof e.hash=="string"&&Array.isArray(e.groups))return e}catch{}return null}function Dr(a,t){if(a)try{a.setItem(Tr,JSON.stringify(t))}catch{}}async function Nc(a,t,e,o){var n,r,i,l;const[d,s]=await Promise.all([t.listApiKeys({page:1,page_size:100},{bypassCache:!0}),t.listGroups({bypassCache:!0})]),c=Array.isArray((n=d.data)==null?void 0:n.items)?d.data.items:[],m=Array.isArray(s.data)?s.data:[];if(d.status==="error"&&s.status==="error"&&c.length===0&&m.length===0)return{ok:!1,error:((r=d.error)==null?void 0:r.message)||((i=s.error)==null?void 0:i.message)||"Falha ao carregar chaves e grupos no fallback"};const p=new Map;for(const h of m)h&&typeof h.id=="number"&&p.set(h.id,h);for(const h of c)h!=null&&h.group&&typeof h.group.id=="number"&&!p.has(h.group.id)?p.set(h.group.id,h.group):typeof h?.group_id=="number"&&!p.has(h.group_id)&&p.set(h.group_id,{id:h.group_id,name:h.name||`Grupo #${h.group_id}`,description:"",platform:"",rate_multiplier:1,is_exclusive:!1,status:"active",subscription_type:"standard",daily_limit_usd:null,weekly_limit_usd:null,monthly_limit_usd:null});const u=Xs(e),g=new Set,y=Array.from(p.values()).sort((h,C)=>h.id-C.id),v=[],f=[],x={};for(const h of y){const C=Rt(h.platform,h.name),b=Mo(h,g),w=Fr(h.rate_multiplier,1),_=c.filter($=>$&&$.group_id===h.id);let T=u.byProviderId.get(b)||u.byGroupId.get(h.id)||"";const z=_.map($=>{const k=String($.status||"active").toLowerCase()==="active"&&typeof $.key=="string"&&$.key.trim()?$.key.trim():"",O=u.byKeyId.get($.id)||k||T;k&&!x[b]&&(x[b]=k),!T&&O&&(T=O);const F={id:$.id,name:String($.name||`Chave #${$.id}`),status:String($.status||"active").toLowerCase(),key_hint:Ys($.key,$.key_hint),group_id:h.id,expires_at:typeof $.expires_at=="string"?$.expires_at:null,has_local_secret:!!O};return v.push(F),F}),N=z.some($=>$.status==="active")||!!T,E=!!T,R=N&&!E,A=R?Aa:null;let I=[];if(E&&(l=a?.host)!=null&&l.request)try{const $=await a.host.request({url:`${lt}/models`,method:"GET",headers:{Authorization:`Bearer ${T}`,Accept:"application/json","User-Agent":"BuzzDesktop/2.3"},timeoutMs:12e3});if($.status>=200&&$.status<300&&$.body){const k=JSON.parse($.body),O=Array.isArray(k?.data)?k.data:Array.isArray(k)?k:[],F=new Set;for(const H of O){const M=String(typeof H=="string"?H:H?.id||"").trim();!M||F.has(M)||(F.add(M),I.push({id:M,price:{input_per_mtok:null,output_per_mtok:null,cache_read_per_mtok:null,cache_write_per_mtok:null,source:"none",effective_multiplier:w},context_window:ga(H?.context_window??H?.context_length),max_output:ga(H?.max_output??H?.max_completion_tokens),input:Array.isArray(H?.input)?H.input:[],reasoning:typeof H?.reasoning=="boolean"?H.reasoning:null,available:!0}))}I.sort((H,M)=>H.id.localeCompare(M.id))}}catch{}f.push({id:h.id,provider_id:b,name:String(h.name||`Grupo #${h.id}`).trim(),platform:C,rate_multiplier:w,has_key:N,has_local_secret:E,warning:A,needs_key_paste:R,endpoints:{openai:lt,anthropic:vt,...C==="gemini"?{gemini:Wa}:{}},accounts:null,models:I,keys:z})}const S=Er({keys:v,groups:f});return{ok:!0,snapshot:{generated_at:o,synced_at:o,hash:S,source:"fallback",keys:v,groups:f},discoveredSecrets:x}}function ta(a){const t=a!==void 0?a:zr;return!t||!Array.isArray(t.groups)?[]:t.groups}function Ja(a,t){const e=ta(t).find(o=>{if(typeof a=="number")return o.id===a;const n=String(a||"").trim().toLowerCase();return o.provider_id.toLowerCase()===n||o.name.toLowerCase()===n||String(o.id)===n});return e?e.models:[]}function Ur(a,t,e){const o=String(a||"").trim();if(!o)return null;if(t!=null&&t!==""){const n=Ja(t,e).find(r=>r.id===o);return n?n.price:null}for(const n of ta(e)){const r=n.models.find(i=>i.id===o);if(r)return r.price}return null}function To(a,t={}){return(a||[]).map(e=>{var o,n,r;const i=Co(e.platform,e.name),l=e.keys.find(p=>p.status==="active")||e.keys[0]||null,d=typeof t[e.provider_id]=="string"?t[e.provider_id].trim():"",s=e.has_key,c=e.has_key?e.warning||null:"Sem chave ativa vinculada a este grupo",m=e.name.toLowerCase().startsWith("nexusmind")?e.name:`NexusMind ${e.name}`;return{id:e.provider_id,groupId:e.id,platformKey:i.platformKey,platformLabel:i.label,groupName:e.name,displayName:m,description:`Grupo ${e.name} (${i.label}) \xB7 ${e.models.length} modelos`,logoKey:i.logoKey,accentToken:i.accentToken,accentSoftToken:i.accentSoftToken,accentBorderToken:i.accentBorderToken,rateMultiplier:e.rate_multiplier,subscriptionType:"standard",isExclusive:!1,status:"active",hasActiveKey:e.has_key,enabled:s,disabledReason:c,activeKeyId:l?.id??null,activeKeyName:l?.name??null,defaultKey:d,defaultModel:((o=e.models[0])==null?void 0:o.id)||i.defaultModel,defaultCtx:((n=e.models[0])==null?void 0:n.context_window)||i.defaultCtx,defaultOut:((r=e.models[0])==null?void 0:r.max_output)||i.defaultOut,engine:i.engine,baseUrl:e.endpoints.openai||i.baseUrl,nativeBaseUrl:e.endpoints.gemini||i.nativeBaseUrl,piApi:i.piApi,piBaseUrl:i.piApi==="anthropic-messages"?e.endpoints.anthropic||i.piBaseUrl:e.endpoints.openai||i.piBaseUrl,apiKeyEnv:i.apiKeyEnv,isGenericPlatform:i.isGeneric,isOfflineFallback:!1,hasLocalSecret:!!d,missingSecretWarning:e.needs_key_paste?e.warning||`chave ${e.name} sem segredo neste computador`:null}})}function nl(a,t={}){const e=t.storage!==void 0?t.storage:_c(),o=t.staleMs??Js,n=t.pollIntervalMs??Qs,r=t.now??(()=>Date.now()),i=t.targetWriter??ol(a,{piAgentDir:t.piAgentDir,gooseConfigDir:t.gooseConfigDir}),l=t.mcpClient??Pt(a,{mcpUrl:t.mcpUrl,getToken:t.getToken??(()=>null),storage:e,now:r});let d=Sc(e);d&&Ao(d);let s=null,c=null;const m=new Set,p=h=>{for(const C of m)try{C(h)}catch{}},u=()=>{if(!(d!=null&&d.synced_at))return!0;const h=Date.parse(d.synced_at);return Number.isFinite(h)?r()-h>=o:!0};async function g(h={}){var C,b,w;const _=!!h.force,T=h.reason??(_?"manual":"open");if(T==="open"&&!_&&d&&!u())return{status:"fresh",reason:T,source:"cache",unchanged:!0,filesWritten:!1,snapshot:d,diff:Ha(),banner:null,writeResult:null};const z=new Date(r()).toISOString(),N=t.getLocalKeys?await Promise.resolve(t.getLocalKeys()).catch(()=>({})):{},E=Array.isArray(N)?Object.fromEntries(N.filter(q=>q?.providerId&&q?.secret).map(q=>[String(q.providerId).trim(),String(q.secret).trim()])):{...N||{}},R=async q=>{var oe;const U=pn(E,q);if(Object.keys(U).length===0)return E;try{t.saveLocalKeys?await t.saveLocalKeys(U):(oe=a?.host)!=null&&oe.spawn&&await Va(a,U),Object.assign(E,U)}catch{}return E};let A=null;const I=async q=>{if(!Array.isArray(q)||q.length===0)return!1;let oe=!1;if(t.syncGroupKeysViaMcp&&typeof l?.listApiKeys=="function"){const U=q.map(le=>({id:le.id,provider_id:le.provider_id,name:le.name||le.provider_id})),J=t.getActiveGroups?await Promise.resolve(t.getActiveGroups()).catch(()=>{}):void 0,Q=await Hs({mcpClient:l,groups:U,activeGroups:J,existingLocalKeys:E,saveLocalKeys:R,ctx:a}).catch(()=>null);Q&&(Q.warning&&(A=Q.warning),Object.keys(Q.secrets).length>0&&(oe=!0))}if(t.fetchAccountKeys){const U=await t.fetchAccountKeys().catch(()=>null);if(Array.isArray(U)&&U.length>0){const J=Vs(U,q);Object.keys(pn(E,J)).length>0&&(await R(J),oe=!0)}}return oe},$=d,k=!_&&$!=null&&$.hash?$.hash:void 0;let O=null,F=!1;if(t.forceFallback)F=!0;else{const q=await l.getModelCatalog(k?{if_none_match:k}:{},{bypassCache:!0});if(q.status==="live"&&q.data){const oe=q.data;if(oe&&typeof oe=="object"&&oe.unchanged===!0&&$){const J=await I($.groups)?$.groups.map(be=>{const j=be.has_local_secret||!!E[be.provider_id],se=be.has_key||j,ne=se&&!j;return{...be,has_key:se,has_local_secret:j,needs_key_paste:ne,warning:ne?Aa:null}}):$.groups,Q={...$,groups:J,synced_at:z};d=Q,Ao(Q),Dr(e,Q);const le={status:"unchanged",reason:T,source:"mcp",unchanged:!0,filesWritten:!1,snapshot:Q,diff:Ha(),banner:null,...A?{keySyncWarning:A}:{},writeResult:null};return p(le),le}const U=Or(oe,{localKeys:N,nowIso:z,source:"mcp"});if(await I(U.groups)){const J=Or(oe,{localKeys:E,nowIso:z,source:"mcp"});O={...J,groups:J.groups.map(Q=>{const le=Q.has_local_secret||!!E[Q.provider_id],be=Q.has_key||le,j=be&&!le;return{...Q,has_key:be,has_local_secret:le,needs_key_paste:j,warning:j?Aa:null}})}}else O=U}else if(q.status==="error"&&vr((C=q.error)==null?void 0:C.http_status,(b=q.error)==null?void 0:b.message))F=!0;else{const oe={status:"error",reason:T,source:"none",unchanged:!0,filesWritten:!1,snapshot:$,diff:Ha(),banner:null,writeResult:null,error:((w=q.error)==null?void 0:w.message)||"Falha ao sincronizar cat\xE1logo via MCP"};return p(oe),oe}}if(F){const q=await Nc(a,l,N,z);if(!q.ok){const oe={status:"error",reason:T,source:"none",unchanged:!0,filesWritten:!1,snapshot:$,diff:Ha(),banner:null,writeResult:null,error:q.error};return p(oe),oe}await R(q.discoveredSecrets),await I(q.snapshot.groups)||Object.keys(q.discoveredSecrets).length>0?O={...q.snapshot,groups:q.snapshot.groups.map(oe=>{const U=oe.has_local_secret||!!E[oe.provider_id],J=oe.has_key&&!U;return{...oe,has_local_secret:U,needs_key_paste:J,warning:J?Aa:null}})}:O=q.snapshot}if(!O){const q={status:"error",reason:T,source:"none",unchanged:!0,filesWritten:!1,snapshot:$,diff:Ha(),banner:null,writeResult:null,error:"Cat\xE1logo vazio ou inv\xE1lido"};return p(q),q}if($&&$.hash===O.hash){const q={...$,synced_at:z};d=q,Ao(q),Dr(e,q);const oe={status:"unchanged",reason:T,source:O.source,unchanged:!0,filesWritten:!1,snapshot:q,diff:Ha(),banner:null,...A?{keySyncWarning:A}:{},writeResult:null};return p(oe),oe}const H=Zs($,O),M=tl(O,{sourceVersion:t.sourceVersion}),L=al(O),V=await i({snapshot:O,piCatalog:M,gooseProviders:L});d=O,Ao(O),Dr(e,O);const re=el(H),K={status:"updated",reason:T,source:O.source,unchanged:!1,filesWritten:!!(V!=null&&V.piWritten||V!=null&&V.gooseWritten),snapshot:O,diff:H,banner:re,...A?{keySyncWarning:A}:{},writeResult:V,...V!=null&&V.error?{error:V.error}:{}};return p(K),K}function y(h={}){return s||(s=g(h).finally(()=>{s=null}),s)}function v(){return f(),y({force:!1,reason:"open"}),c=setInterval(()=>{y({force:!1,reason:"interval"})},n),()=>f()}function f(){c!==null&&(clearInterval(c),c=null)}function x(){return y({force:!0,reason:"key_change"})}function S(h){return m.add(h),()=>{m.delete(h)}}return{sync:y,startAutoRefresh:v,stopAutoRefresh:f,notifyKeyChanged:x,subscribe:S,isStale:u,getSnapshot:()=>d,groupsWithModels:()=>ta(d),modelsByGroup:h=>Ja(h,d),priceOf:(h,C)=>Ur(h,C,d)}}const rl="https://nexusmind.digital/api/v1",il="nexusmind_channel_monitor_v2_cache:",sl=[{value:"90m",label:"90 min"},{value:"24h",label:"24 h"},{value:"7d",label:"7 dias"},{value:"30d",label:"30 dias"}];function Qa(a,t){const e=new URLSearchParams;if(a!=null&&a.range&&e.set("range",a.range),a!=null&&a.platforms&&a.platforms.length>0){const n=a.platforms.map(r=>r.trim()).filter(Boolean);n.length>0&&e.set("platform",n.join(","))}if(a!=null&&a.models&&a.models.length>0){const n=a.models.map(r=>r.trim()).filter(Boolean);n.length>0&&e.set("model",n.join(","))}if(a!=null&&a.group_ids&&a.group_ids.length>0){const n=a.group_ids.filter(r=>Number.isInteger(r)&&r>0);n.length>0&&e.set("group_id",n.join(","))}t&&e.set("group_by",t);const o=e.toString();return o?`?${o}`:""}function Cc(a){var t,e;try{const o=(e=(t=globalThis?.localStorage)==null?void 0:t.getItem)==null?void 0:e.call(t,a);if(!o)return null;const n=JSON.parse(o);return n&&typeof n=="object"&&"data"in n&&typeof n.fetched_at=="string"?n:null}catch{return null}}function Mc(a,t,e){var o,n;try{(n=(o=globalThis?.localStorage)==null?void 0:o.setItem)==null||n.call(o,a,JSON.stringify({data:t,fetched_at:e}))}catch{}}function Ac(a){if(!a||!a.trim())return{ok:!1,error:"Resposta vazia do gateway"};let t;try{t=JSON.parse(a)}catch{return{ok:!1,error:"JSON inv\xE1lido retornado pelo gateway"}}if(t&&typeof t=="object"&&"code"in t){if(t.code!==0){const e=t.message||t.reason||`Erro API (code=${t.code})`;return{ok:!1,error:String(e)}}return{ok:!0,data:t.data}}return{ok:!0,data:t}}async function Io(a,t,e,o,n,r){var i;const l=(r!=null&&r.now?r.now():new Date).toISOString(),d=`${(r?.baseUrl||rl).replace(/\/+$/,"")}/channel-monitor-v2/${e}${o}`,s=r?.useCache!==!1,c=`${il}${e}${o}`,m=(g,y)=>{if(s){const v=Cc(c);if(v&&v.data!==null&&v.data!==void 0)return{status:"stale",data:v.data,fetched_at:v.fetched_at,http_status:y,error:g,source:"cache"}}return{status:"error",data:null,fetched_at:l,http_status:y,error:g,source:"none"}},p=String(t||"").trim();if(!p)return m("Token de autentica\xE7\xE3o ausente");const u=a?.host;if(!u||typeof u.request!="function")return m("ctx.host.request indispon\xEDvel neste runtime");try{const g=await u.request({url:d,method:"GET",headers:{Authorization:`Bearer ${p}`,Accept:"application/json","User-Agent":"BuzzDesktop/NexusMindQualityV2"},timeoutMs:r?.timeoutMs??12e3}),y=Number(g?.status||0),v=typeof g?.body=="string"?g.body:"";if(y<200||y>=300){let S=`HTTP ${y||"ERR"}`;try{const h=v?JSON.parse(v):null,C=h?.message||((i=h?.error)==null?void 0:i.message)||h?.reason;C&&(S=`HTTP ${y}: ${String(C)}`)}catch{}return m(S,y||void 0)}const f=Ac(v);if(!f.ok)return m(f.error,y);const x=f.data;return x==null||n(x)?{status:"empty",data:x??null,fetched_at:l,http_status:y,source:"channel-monitor-v2"}:(s&&Mc(c,x,l),{status:"live",data:x,fetched_at:l,http_status:y,source:"channel-monitor-v2"})}catch(g){const y=g!=null&&g.message?String(g.message):String(g||"Falha de rede");return m(y)}}function Tc(a){var t,e,o,n,r,i;if(!a||typeof a!="object")return!0;const l=Array.isArray(a.trend)&&a.trend.length>0,d=a.metrics,s=typeof d?.success_rate=="number"&&(d.success_rate>0||typeof d.error_rate=="number"&&d.error_rate>0),c=((t=d?.ttft)==null?void 0:t.p50_ms)!==null&&((e=d?.ttft)==null?void 0:e.p50_ms)!==void 0||((o=d?.duration)==null?void 0:o.p50_ms)!==null&&((n=d?.duration)==null?void 0:n.p50_ms)!==void 0,m=((r=a.health)==null?void 0:r.score)!==null&&((i=a.health)==null?void 0:i.score)!==void 0;return!l&&!s&&!c&&!m}async function ll(a,t,e,o){const n=Qa(e);return Io(a,t,"dimensions",n,r=>(!Array.isArray(r?.platforms)||r.platforms.length===0)&&(!Array.isArray(r?.groups)||r.groups.length===0)&&(!Array.isArray(r?.models)||r.models.length===0),o)}async function dl(a,t,e,o){const n=Qa(e);return Io(a,t,"snapshot",n,Tc,o)}async function Lr(a,t,e,o){const n=Qa(e);return Io(a,t,"models",n,r=>!Array.isArray(r?.items)||r.items.length===0,o)}async function ul(a,t,e,o="platform_model",n){const r=Qa(e,o);return Io(a,t,"matrix",r,i=>!Array.isArray(i?.items)||i.items.length===0,n)}async function cl(a,t,e,o){const n=Qa(e);return Io(a,t,"errors",n,r=>!Array.isArray(r?.items)||r.items.length===0,o)}async function Rr(a,t,e,o="platform_model",n){if(en(t)){const c={status:"empty",data:null,fetched_at:(n!=null&&n.now?n.now():new Date).toISOString(),source:"none"};return{dimensions:c,snapshot:c,models:c,matrix:c,errors:c}}const[r,i,l,d,s]=await Promise.all([ll(a,t,e,n),dl(a,t,e,n),Lr(a,t,e,n),ul(a,t,e,o,n),cl(a,t,e,n)]);return{dimensions:r,snapshot:i,models:l,matrix:d,errors:s}}function fa(a){if(typeof a!="number"||!Number.isFinite(a))return null;const t=a<=1&&a>=0?a*100:a;return Math.max(0,Math.min(100,t))}function qr(a){const t=fa(a);return t===null?"\u2014":`${t.toFixed(1)}%`}function jr(a){const t=fa(a);return t===null?"\u2014":`${t.toFixed(2)}%`}function yt(a){return typeof a!="number"||!Number.isFinite(a)?"\u2014":a>=1e3?`${(a/1e3).toFixed(2)}s`:`${Math.round(a)}ms`}function mn(a,t=Date.now()){if(!a)return"\u2014";const e=Date.parse(a);if(!Number.isFinite(e))return"\u2014";const o=Math.max(0,Math.floor((t-e)/1e3));if(o<10)return"agora";if(o<60)return`h\xE1 ${o}s`;const n=Math.floor(o/60);if(n<60)return`h\xE1 ${n}min`;const r=Math.floor(n/60);return r<24?`h\xE1 ${r}h`:`h\xE1 ${Math.floor(r/24)}d`}function pl(a,t){var e,o,n,r,i,l;const d=t||{},s=new Map;for(const[p,u]of Object.entries(d))u&&u.model&&(s.set(p.toLowerCase(),u),s.set(u.model.toLowerCase(),u));const c=new Set,m=[];for(const p of a||[]){if(!(p!=null&&p.model))continue;const u=d[p.model]||s.get(p.model.toLowerCase())||null;u!=null&&u.model&&c.add(u.model.toLowerCase());const g=p.metrics,y=typeof g?.success_rate=="number"&&(g.success_rate>0||typeof g.error_rate=="number"&&g.error_rate>0||g.request_count>0);m.push({key:`${p.platform||"unknown"}::${p.model}`,platform:p.platform||"\u2014",model:p.model,availabilityPct:y?fa(g.success_rate):null,errorRatePct:y?fa(g.error_rate):null,ttftP50Ms:typeof((e=g?.ttft)==null?void 0:e.p50_ms)=="number"?g.ttft.p50_ms:null,ttftP95Ms:typeof((o=g?.ttft)==null?void 0:o.p95_ms)=="number"?g.ttft.p95_ms:null,durationP50Ms:typeof((n=g?.duration)==null?void 0:n.p50_ms)=="number"?g.duration.p50_ms:null,durationP95Ms:typeof((r=g?.duration)==null?void 0:r.p95_ms)=="number"?g.duration.p95_ms:null,healthBand:((i=p.health)==null?void 0:i.overall)||"unknown",healthScore:typeof((l=p.health)==null?void 0:l.score)=="number"?p.health.score:null,hasGatewayData:!0,bench:u})}for(const p of Object.values(d))p!=null&&p.model&&(c.has(p.model.toLowerCase())||m.push({key:`bench::${p.model}`,platform:p.group?p.group.replace(/^nexusmind_/,""):"local",model:p.model,availabilityPct:null,errorRatePct:null,ttftP50Ms:null,ttftP95Ms:null,durationP50Ms:null,durationP95Ms:null,healthBand:"unknown",healthScore:null,hasGatewayData:!1,bench:p}));return m}function ml(a){const t=a.platform||"unknown";return a.group_name?`${t} \xB7 ${a.group_name}`:a.group_id?`${t} #${a.group_id}`:t}function gl(a){const t=new Set,e=new Set,o={};for(const n of a?.items||[]){const r=ml(n),i=n.model||"(todos)";t.add(r),e.add(i),o[r]||(o[r]={}),o[r][i]=n}return{channels:Array.from(t).sort((n,r)=>n.localeCompare(r)),models:Array.from(e).sort((n,r)=>n.localeCompare(r)),cells:o}}const fl="overview_snapshot_v1";function vl(a){const t=Es(a,fl);return t!=null&&t.data?{snapshot:t.data,fetched_at:t.fetched_at}:null}function Br(a,t){kr(a,fl,t,t.generatedAt,"overview:snapshot")}const Ic=["janeiro","fevereiro","mar\xE7o","abril","maio","junho","julho","agosto","setembro","outubro","novembro","dezembro"],zc=["jan","fev","mar","abr","mai","jun","jul","ago","set","out","nov","dez"];function Be(a){if(typeof a=="number"&&Number.isFinite(a))return a;if(typeof a=="string"&&a.trim()!==""){const t=Number(a);if(Number.isFinite(t))return t}return null}function Ta(a){const t=Be(a);if(t===null)return"\u2014";const e=Math.abs(t),o=new Intl.NumberFormat("pt-BR",{minimumFractionDigits:2,maximumFractionDigits:2}).format(e);return t<0?`-US$ ${o}`:`US$ ${o}`}function aa(a){const t=Be(a);return t===null?"\u2014":new Intl.NumberFormat("pt-BR",{maximumFractionDigits:0}).format(Math.round(t))}function gn(a){const t=Be(a);if(t===null)return"\u2014";const e=Math.abs(t),o=t<0?"-":"";return e>=1e9?`${o}${new Intl.NumberFormat("pt-BR",{maximumFractionDigits:2}).format(e/1e9)}B`:e>=1e6?`${o}${new Intl.NumberFormat("pt-BR",{maximumFractionDigits:1}).format(e/1e6)}M`:e>=1e3?`${o}${new Intl.NumberFormat("pt-BR",{maximumFractionDigits:1}).format(e/1e3)}k`:aa(t)}function fn(a){const t=Be(a);return t===null||t<0?"\u2014":t>=1e3?`${new Intl.NumberFormat("pt-BR",{minimumFractionDigits:1,maximumFractionDigits:1}).format(t/1e3)} s`:`${Math.round(t)} ms`}function zo(a,t=1){const e=Be(a);return e===null?"\u2014":`${new Intl.NumberFormat("pt-BR",{minimumFractionDigits:t,maximumFractionDigits:t}).format(e)}%`}function Kr(a){const t=a.getUTCDate(),e=Ic[a.getUTCMonth()]??"";return`${t} de ${e}`}function $c(a){const t=/^(\d{4})-(\d{2})-(\d{2})/.exec(String(a||"").trim());if(!t)return String(a||"");const e=Number(t[3]),o=Number(t[2])-1,n=zc[o]??t[2];return`${e} ${n}`}function hl(a){const t=new Date(a),e=t.getUTCFullYear(),o=String(t.getUTCMonth()+1).padStart(2,"0"),n=String(t.getUTCDate()).padStart(2,"0");return`${e}-${o}-${n}`}function Pc(a,t){const e=/^(\d{4})-(\d{2})-(\d{2})/.exec(a);if(!e)return a;const o=Date.UTC(Number(e[1]),Number(e[2])-1,Number(e[3]));return hl(o+t*864e5)}function Ia(a,t){const e=t?.http_status??null,o=String(t?.message||"").trim();return Ma(e,o)||o===Mt?Mt:e===403?`N\xE3o foi poss\xEDvel carregar ${a}: sem permiss\xE3o (HTTP 403).`:typeof e=="number"&&e>0?`N\xE3o foi poss\xEDvel carregar ${a}: HTTP ${e}.`:o?`N\xE3o foi poss\xEDvel carregar ${a}: ${o}.`:`N\xE3o foi poss\xEDvel carregar ${a}.`}function Wr(a,t){if(!Array.isArray(a)||a.length===0)return[];const e=new Map;for(const o of a){const n=String(o?.date||"").slice(0,10);if(!/^\d{4}-\d{2}-\d{2}$/.test(n)||n>t)continue;const r=Math.max(0,Be(o.actual_cost)??Be(o.cost)??0),i=Math.max(0,Be(o.total_tokens)??(Be(o.input_tokens)??0)+(Be(o.output_tokens)??0)),l=Math.max(0,Be(o.requests)??0),d=e.get(n);d?(d.cost+=r,d.tokens+=i,d.requests+=l):e.set(n,{date:n,labelShort:$c(n),cost:r,tokens:i,requests:l,isPartialToday:n===t})}return Array.from(e.values()).sort((o,n)=>o.date.localeCompare(n.date))}function Gr(a,t,e=7){const o=a.filter(p=>!p.isPartialToday&&p.date<t).sort((p,u)=>p.date.localeCompare(u.date));if(o.length===0)return{avgDailyCost:null,avgDailyTokens:null,avgDailyRequests:null,completeDaysUsed:0,hasHistory:!1};const n=o.slice(-Math.max(1,e)),r=n.length,i=n.reduce((p,u)=>p+u.cost,0),l=n.reduce((p,u)=>p+u.tokens,0),d=n.reduce((p,u)=>p+u.requests,0),s=i/r,c=l/r,m=d/r;return{avgDailyCost:s,avgDailyTokens:c,avgDailyRequests:m,completeDaysUsed:r,hasHistory:s>0}}function Vr(a,t,e=Date.now()){if(a===null||!Number.isFinite(a))return{days:null,avgDailyCost:t,estimatedDateLabel:null,sentence:"Ainda sem hist\xF3rico para estimar a dura\xE7\xE3o do saldo",hasHistory:!1};if(t===null||!Number.isFinite(t)||t<=0)return{days:null,avgDailyCost:null,estimatedDateLabel:null,sentence:"Ainda sem hist\xF3rico para estimar a dura\xE7\xE3o do saldo",hasHistory:!1};const o=Math.max(0,a)/t,n=Math.floor(o),r=Ta(t);if(n<=0)return{days:0,avgDailyCost:t,estimatedDateLabel:Kr(new Date(e)),sentence:`No ritmo dos \xFAltimos 7 dias (${r}/dia), o saldo deve se esgotar hoje.`,hasHistory:!0};const i=new Date(e+n*864e5),l=Kr(i),d=n===1?"dia":"dias";return{days:n,avgDailyCost:t,estimatedDateLabel:l,sentence:`No ritmo dos \xFAltimos 7 dias (${r}/dia), dura cerca de ${aa(n)} ${d} \u2014 at\xE9 ${l}.`,hasHistory:!0}}const Ec=2*60*60*1e3,Fc=24*60*60*1e3;function za(a,t,e=!0,o=new Date){const n=o instanceof Date?o:new Date(o);if(!Number.isFinite(n.getTime()))return{pct:null,label:"",tone:"neutral"};const r=((n.getHours()*60+n.getMinutes())*60+n.getSeconds())*1e3+n.getMilliseconds();if(r<Ec)return{pct:null,label:"",tone:"neutral"};if(a===null||t===null||!Number.isFinite(a)||!Number.isFinite(t)||t<=0)return{pct:null,label:"",tone:"neutral"};const i=Math.min(1,r/Fc),l=t*i;if(l<=0)return{pct:null,label:"",tone:"neutral"};const d=(a-l)/l*100,s=Math.round(d),c=`${s>0?"+":s<0?"\u2212":""}${Math.abs(s)}% contra o mesmo hor\xE1rio`;let m="neutral";return e?m=s<=0?"ok":"warn":m=s>=0?"ok":"warn",{pct:d,label:c,tone:m}}function Hr(a){var t,e,o;const n=new Map,r=(u,g)=>{const y=String(g||u).trim()||u,v=y.toLowerCase();let f=n.get(v);return f||(f={id:u,name:y,costUsd:0,requests:0,tokens:0},n.set(v,f)),f};if(Array.isArray(a.snapshotGroups)&&a.snapshotGroups.length>0)for(const u of a.snapshotGroups){const g=String(u.group_name||(u.group_id?`Grupo #${u.group_id}`:"Sem grupo")).trim(),y=r(String(u.group_id??g),g);y.costUsd+=Math.max(0,Be(u.actual_cost)??Be(u.cost)??0),y.requests+=Math.max(0,Be(u.requests)??0),y.tokens+=Math.max(0,Be(u.total_tokens)??0)}else if(Array.isArray(a.apiKeys)&&a.apiKeys.length>0&&(t=a.apiKeysUsage)!=null&&t.stats)for(const u of a.apiKeys){const g=String(((e=u.group)==null?void 0:e.name)||(u.group_id?`Grupo #${u.group_id}`:u.name||`Chave #${u.id}`)),y=r(String(u.group_id??u.id),g),v=a.apiKeysUsage.stats[String(u.id)];v&&(y.costUsd+=Math.max(0,Be(v.total_actual_cost)??0))}if(Array.isArray(a.catalogGroups))for(const u of a.catalogGroups){const g=String(u?.name||"").trim();g&&r(String(u.id??u.provider_id??g),g)}if(Array.isArray(a.apiKeys))for(const u of a.apiKeys)(o=u.group)!=null&&o.name&&r(String(u.group_id??u.group.id??u.group.name),u.group.name);if(Array.isArray(a.availableChannels))for(const u of a.availableChannels){const g=String(u.name||u.platform||"").trim();g&&r(String(u.id??g),g)}const i=Array.from(n.values()).sort((u,g)=>g.costUsd!==u.costUsd?g.costUsd-u.costUsd:u.name.localeCompare(g.name)),l=i.reduce((u,g)=>u+g.costUsd,0),d=i.map(u=>{const g=u.costUsd<=0&&u.requests<=0,y=l>0?u.costUsd/l*100:0;return{id:u.id,name:u.name,costUsd:u.costUsd,requests:u.requests,tokens:u.tokens,sharePct:y,unused:g,subtitle:g?"sem uso":u.requests>0?`${aa(u.requests)} ${u.requests===1?"requisi\xE7\xE3o":"requisi\xE7\xF5es"}`:""}}),s=new Map;if(Array.isArray(a.snapshotModels))for(const u of a.snapshotModels){const g=String(u.model||"").trim();if(!g)continue;const y=g.toLowerCase();let v=s.get(y);v||(v={id:g,name:g,costUsd:0,requests:0,tokens:0},s.set(y,v)),v.costUsd+=Math.max(0,Be(u.actual_cost)??Be(u.cost)??0),v.requests+=Math.max(0,Be(u.requests)??0),v.tokens+=Math.max(0,Be(u.total_tokens)??0)}const c=Array.from(s.values()).sort((u,g)=>g.costUsd!==u.costUsd?g.costUsd-u.costUsd:u.name.localeCompare(g.name)),m=c.reduce((u,g)=>u+g.costUsd,0),p=c.map(u=>{const g=u.costUsd<=0&&u.requests<=0,y=m>0?u.costUsd/m*100:0;return{id:u.id,name:u.name,costUsd:u.costUsd,requests:u.requests,tokens:u.tokens,sharePct:y,unused:g,subtitle:g?"sem uso":u.requests>0?`${aa(u.requests)} ${u.requests===1?"requisi\xE7\xE3o":"requisi\xE7\xF5es"}`:""}});return{groups:d,models:p,totalGroupCostUsd:l,totalModelCostUsd:m}}function Oc(a,t){const e=String(a||"").toLowerCase();return e==="critical"||e==="error"?"err":e==="warning"||e==="degraded"?"warn":e==="healthy"||e==="ok"?"ok":typeof t=="number"?t<95?"err":t<99?"warn":"ok":"ok"}function yl(a){return a==="err"?"Cr\xEDtico":a==="warn"?"Inst\xE1vel":"Est\xE1vel"}function Dc(a,t,e,o){const n=a.toLowerCase();if(Array.isArray(t)&&t.length>0){for(const i of t){if(i.ignored)continue;const l=(i.details||[]).find(d=>d.platform&&d.platform.toLowerCase()===n);if(l){const d=l.status_code?`HTTP ${l.status_code}`:"",s=i.category||"erro upstream";return d?`${s} (${d})`:s}}const r=t.find(i=>!i.ignored);if(r&&e!==null&&e>0)return`${r.category} (${zo(fa(r.rate),1)})`}return e!==null&&e>=1?`Taxa de erro elevada (${zo(e,1)})`:o!==null&&o>=2500?`Lat\xEAncia inicial alta (TTFT p50 ${fn(o)})`:null}function bl(a){var t,e,o,n,r,i,l,d,s,c,m,p,u,g,y,v,f,x;if(!a)return[];const S=((e=(t=a.errors)==null?void 0:t.data)==null?void 0:e.items)||[],h=((n=(o=a.matrix)==null?void 0:o.data)==null?void 0:n.items)||[],C=((i=(r=a.models)==null?void 0:r.data)==null?void 0:i.items)||[],b=new Map,w={ok:0,warn:1,err:2},_=(T,z,N,E,R,A,I,$)=>{const k=z.toLowerCase(),O=Math.max(1,E||1),F=fa(R),H=fa(A),M=Oc($,F);let L=b.get(k);L||(L={id:T,name:z,platform:N,weightSum:0,successWeighted:0,errorWeighted:0,ttftValues:[],worstTone:M},b.set(k,L)),L.weightSum+=O,F!==null&&(L.successWeighted+=F*O),H!==null&&(L.errorWeighted+=H*O),typeof I=="number"&&Number.isFinite(I)&&L.ttftValues.push(I),w[M]>w[L.worstTone]&&(L.worstTone=M)};if(h.length>0)for(const T of h){const z=T.group_name||T.platform||"Grupo";_(String(T.group_id??T.platform??z),z,T.platform||z,((l=T.metrics)==null?void 0:l.request_count)||0,(d=T.metrics)==null?void 0:d.success_rate,(s=T.metrics)==null?void 0:s.error_rate,(m=(c=T.metrics)==null?void 0:c.ttft)==null?void 0:m.p50_ms,(p=T.health)==null?void 0:p.overall)}else if(C.length>0)for(const T of C){const z=T.platform||"Gateway";_(z,z,z,((u=T.metrics)==null?void 0:u.request_count)||0,(g=T.metrics)==null?void 0:g.success_rate,(y=T.metrics)==null?void 0:y.error_rate,(f=(v=T.metrics)==null?void 0:v.ttft)==null?void 0:f.p50_ms,(x=T.health)==null?void 0:x.overall)}return Array.from(b.values()).map(T=>{const z=T.weightSum>0?T.successWeighted/T.weightSum:null,N=T.weightSum>0?T.errorWeighted/T.weightSum:null,E=T.ttftValues.length>0?T.ttftValues.reduce((A,I)=>A+I,0)/T.ttftValues.length:null,R=T.worstTone!=="ok"?Dc(T.platform,S,N,E):null;return{id:T.id,name:T.name,tone:T.worstTone,statusLabel:yl(T.worstTone),availabilityPct:z,ttftP50Ms:E,errorRatePct:N,cause:R}}).sort((T,z)=>w[z.tone]!==w[T.tone]?w[z.tone]-w[T.tone]:T.name.localeCompare(z.name))}function Jr(a){if(!a||typeof a!="object")return a;const t=a.host;return!t||typeof t.request!="function"?a:{...a,host:{...t,request:e=>t.request(e)}}}function bt(a,t){const e=t instanceof Error?t.message:String(t||"Erro inesperado");return{status:"error",data:null,fetched_at:null,source:"none",route:a,error:{http_status:null,message:e}}}function Qr(a,t){return{status:a.status,data:a.data?t(a.data):null,fetched_at:a.fetched_at,source:a.source,route:a.route,error:a.error}}function Uc(a){return a.map(t=>{const e=t.availabilityPct,o=e===null?"ok":e<95?"err":e<99?"warn":"ok",n=e!==null?Math.max(0,Math.round((100-e)*10)/10):null;return{id:t.id,name:t.label,tone:o,statusLabel:yl(o),availabilityPct:e,ttftP50Ms:t.p50Ms,errorRatePct:n,cause:o!=="ok"&&n!==null?`Taxa de erro local de ${zo(n,1)}`:null}})}async function Lc(a,t,e,o,n,r){var i,l,d,s;const c=Pt(a,{mcpUrl:t.mcpUrl,getToken:()=>r,storage:t.storage,now:()=>e,userAgent:"BuzzDesktop/3.0"}),m=br(),[p,u,g,y,v,f,x]=await Promise.all([c.getProfile().catch(q=>bt("mcp:user_get_profile",q)),c.getDashboard().catch(q=>bt("mcp:user_get_dashboard",q)),c.fetchDailyUsageCurve({start_date:n,end_date:o,timezone:m,todayDateKey:o}).catch(q=>bt("mcp:user_get_usage_stats",q)),c.listGroups().catch(q=>bt("mcp:user_list_groups",q)),c.listApiKeys({page:1,page_size:100}).catch(q=>bt("mcp:user_list_api_keys",q)),c.fetchPaginatedUsageLogs({start_date:n,end_date:o,timezone:m,maxPages:t.usageMaxPages??5,pageSize:100}).catch(q=>bt("mcp:user_list_usage",q)),Rs(a,{now:()=>e}).catch(q=>bt("local:router-telemetry",q))]),S=Be((i=p.data)==null?void 0:i.balance),h=S!==null&&p.data?Qr(p,q=>{var oe;return{balanceUsd:S,username:q.username??null,email:q.email??null,activeApiKeys:Be(((oe=u.data)==null?void 0:oe.active_api_keys)??q.active_api_keys)}}):p.status==="error"?{status:"error",data:null,fetched_at:p.fetched_at,source:p.source,route:p.route,error:p.error}:{status:"empty",data:{balanceUsd:null,username:null,email:null,activeApiKeys:null},fetched_at:p.fetched_at,source:p.source,route:"mcp:user_get_profile"},C=Wr((l=g.data)==null?void 0:l.trend,o),b=Gr(C,o,7),w=Vr(((d=h.data)==null?void 0:d.balanceUsd)??null,b.avgDailyCost,e),_=g.status==="error"&&C.length===0?{status:"error",data:null,fetched_at:g.fetched_at,source:g.source,route:g.route,error:g.error}:{status:C.length===0&&g.status==="live"?"empty":g.status,data:{points:C,average7d:b,runway:w},fetched_at:g.fetched_at,source:g.source,route:g.route,error:g.error},T=C.find(q=>q.isPartialToday)??null,z=u.status==="error"&&!T?{status:"error",data:null,fetched_at:u.fetched_at,source:u.source,route:u.route,error:u.error}:(()=>{const q=u.data,oe=Be(q?.today_actual_cost)??Be(q?.today_cost)??(T?T.cost:null),U=Be(q?.today_tokens)??(T?T.tokens:null),J=Be(q?.today_requests)??(T?T.requests:null),Q=Be(q?.average_duration_ms);return{status:u.status==="error"?"stale":u.status,data:{costUsd:oe,tokens:U,requests:J,ttftMs:Q,costDelta:za(oe,b.avgDailyCost,!0,e),tokensDelta:za(U,b.avgDailyTokens,!0,e),requestsDelta:za(J,b.avgDailyRequests,!0,e)},fetched_at:u.fetched_at??_.fetched_at,source:u.source,route:u.route,error:u.error}})(),N=ta(t.catalogSnapshot??$r()),E={},R=[];for(const q of N)typeof q.id=="number"&&q.name&&(E[q.id]=q.name);for(const q of Array.isArray(y.data)?y.data:[])q&&typeof q.id=="number"&&q.name&&!E[q.id]&&(E[q.id]=String(q.name)),q&&(q.name||q.platform)&&R.push({name:String(q.name||q.platform),description:String(q.description||""),platforms:[]});const A=Array.isArray((s=v.data)==null?void 0:s.items)?v.data.items:[],I=f.data,$=(I?.byGroup||[]).map(q=>({group_id:q.group_id??0,group_name:q.group_id&&E[q.group_id]||q.group_name,requests:q.requests,total_tokens:q.total_tokens,cost:q.cost,actual_cost:q.actual_cost})),k=I?.byModel||[],O={...Hr({snapshotGroups:$,snapshotModels:k,apiKeys:A,availableChannels:R,catalogGroups:N}),sampleNotice:I?.notice??null},F=O.groups.length>0||O.models.length>0,H=f.status==="error"&&!F?{status:"error",data:null,fetched_at:f.fetched_at,source:f.source,route:f.route,error:f.error}:{status:F?f.status==="error"?"stale":f.status:"empty",data:O,fetched_at:f.fetched_at??y.fetched_at,source:f.source!=="none"?f.source:y.source,route:"mcp:user_list_usage",error:f.error},M=Array.isArray(x.data)?x.data:[],L=Uc(M),V={status:L.length>0?"live":"empty",data:L,fetched_at:x.fetched_at,source:L.length>0?"mcp":"none",route:"local:router-telemetry"};let re;if(f.status==="error"&&!I)re={status:"error",data:null,fetched_at:f.fetched_at,source:f.source,route:f.route,error:f.error};else{const q=I?.byAgent??xo([]),oe=q.totals.attributed_requests>0;re={status:oe?f.status==="stale"?"stale":"live":"empty",data:{report:q,hasAttributedAgents:oe,sampleNotice:I?.notice??null},fetched_at:f.fetched_at,source:f.source,route:"mcp:user_list_usage",error:f.error}}const K={generatedAt:new Date(e).toISOString(),todayDateKey:o,balance:h,trend:_,today:z,money:H,health:V,agents:re};return Br(t.storage,K),K}async function xl(a,t){var e,o,n,r,i,l,d,s,c,m,p,u,g,y;const v=t.nowMs??Date.now(),f=hl(v),x=Pc(f,-29),S=String(t.token||"").trim();if(!t.client&&$t(S,t.preferMcp))return Lc(a,t,v,f,x,S);const h=t.client??da(a,{getToken:()=>S,baseUrl:t.baseUrl,storage:t.storage,now:()=>new Date(v),userAgent:"BuzzDesktop/3.0"}),C=Jr(a),b=t.channelMonitorFetcher??Rr,[w,_,T,z,N,E,R,A]=await Promise.all([h.getUserProfile().catch(ne=>bt("/user/profile",ne)),h.getWalletBalance().catch(ne=>bt("/wallet/balance",ne)),h.getDashboardStats().catch(ne=>bt("/usage/dashboard/stats",ne)),h.getDashboardSnapshotV2({start_date:x,end_date:f,granularity:"day",include_trend:!0,include_model_stats:!0,include_group_stats:!0}).catch(ne=>bt("/usage/dashboard/snapshot-v2",ne)),h.listApiKeys({page:1,page_size:100}).catch(ne=>bt("/keys",ne)),h.listAvailableChannels().catch(ne=>bt("/groups/available",ne)),h.listUsage({start_date:x,end_date:f,page:1,page_size:200}).catch(ne=>bt("/usage",ne)),b(C,S,{range:"24h"},"platform_group_model").catch(ne=>({__error:ne}))]);let I=null;(z.status==="error"||!z.data||!Array.isArray(z.data.trend))&&(I=await h.getDashboardTrend({start_date:x,end_date:f,granularity:"day"}).catch(()=>null));const $=Array.isArray((e=N.data)==null?void 0:e.items)?N.data.items:[];let k=null;if((!((o=z.data)!=null&&o.groups)||z.data.groups.length===0)&&$.length>0){const ne=$.map(te=>te.id).filter(te=>typeof te=="number"&&te>0).slice(0,100);if(ne.length>0){const te=await h.getApiKeysUsage(ne).catch(()=>null);te!=null&&te.data&&(k=te.data)}}let O;const F=Be((n=w.data)==null?void 0:n.balance),H=Be((r=_.data)==null?void 0:r.balance_usd);F!==null&&w.data?O=Qr(w,ne=>({balanceUsd:F,username:ne.username??null,email:ne.email??null,activeApiKeys:Be(ne.active_api_keys)})):H!==null&&_.data?O=Qr(_,()=>{var ne,te,ue;return{balanceUsd:H,username:((ne=w.data)==null?void 0:ne.username)??null,email:((te=w.data)==null?void 0:te.email)??null,activeApiKeys:Be((ue=w.data)==null?void 0:ue.active_api_keys)}}):w.status==="error"?O={status:"error",data:null,fetched_at:w.fetched_at,source:w.source,route:w.route,error:w.error}:_.status==="error"?O={status:"error",data:null,fetched_at:_.fetched_at,source:_.source,route:_.route,error:_.error}:O={status:"empty",data:{balanceUsd:null,username:null,email:null,activeApiKeys:null},fetched_at:w.fetched_at??_.fetched_at,source:w.source,route:"/user/profile"};const M=(i=z.data)!=null&&i.trend&&z.data.trend.length>0?z.data.trend:((l=I?.data)==null?void 0:l.trend)??null,L=(d=z.data)!=null&&d.trend&&z.data.trend.length>0?z:I??z;Array.isArray(M)&&M.length>0&&xr(t.storage,M,{},L.fetched_at||new Date(v).toISOString(),L.route);const V=Wr(M,f),re=Gr(V,f,7),K=Vr(((s=O.data)==null?void 0:s.balanceUsd)??null,re.avgDailyCost,v),q=L.status==="error"&&V.length===0?{status:"error",data:null,fetched_at:L.fetched_at,source:L.source,route:L.route,error:L.error}:{status:V.length===0&&L.status==="live"?"empty":L.status,data:{points:V,average7d:re,runway:K},fetched_at:L.fetched_at,source:L.source,route:L.route,error:L.error},oe=V.find(ne=>ne.isPartialToday)??null,U=T.status==="error"&&!oe?{status:"error",data:null,fetched_at:T.fetched_at,source:T.source,route:T.route,error:T.error}:(()=>{var ne,te,ue,we;const ke=T.data,Ee=Be(ke?.today_actual_cost)??Be(ke?.today_cost)??(oe?oe.cost:null),Ke=Be(ke?.today_tokens)??(oe?oe.tokens:null),Oe=Be(ke?.today_requests)??(oe?oe.requests:null),G=(A&&!A.__error?Be((we=(ue=(te=(ne=A.snapshot)==null?void 0:ne.data)==null?void 0:te.metrics)==null?void 0:ue.ttft)==null?void 0:we.p50_ms):null)??Be(ke?.average_duration_ms);return{status:T.status==="error"?"stale":T.status,data:{costUsd:Ee,tokens:Ke,requests:Oe,ttftMs:G,costDelta:za(Ee,re.avgDailyCost,!0,v),tokensDelta:za(Ke,re.avgDailyTokens,!0,v),requestsDelta:za(Oe,re.avgDailyRequests,!0,v)},fetched_at:T.fetched_at??q.fetched_at,source:T.source,route:T.route,error:T.error}})(),J=Hr({snapshotGroups:(c=z.data)==null?void 0:c.groups,snapshotModels:(m=z.data)==null?void 0:m.models,apiKeys:$,apiKeysUsage:k,availableChannels:E.data??void 0}),Q=J.groups.length>0||J.models.length>0,le=z.status==="error"&&!Q?{status:"error",data:null,fetched_at:z.fetched_at,source:z.source,route:z.route,error:z.error}:{status:Q?z.status:"empty",data:J,fetched_at:z.fetched_at??N.fetched_at,source:z.source,route:z.route,error:z.error};let be;if(A&&A.__error)be=bt("/channel-monitor-v2/matrix",A.__error);else{const ne=A,te=bl(ne),ue=((p=ne.matrix)==null?void 0:p.status)!=="empty"?ne.matrix:ne.models,we=((u=ne.matrix)==null?void 0:u.status)!=="empty"?"/channel-monitor-v2/matrix":"/channel-monitor-v2/models";te.length===0&&ue?.status==="error"?be={status:"error",data:null,fetched_at:ue.fetched_at,source:"none",route:we,error:{http_status:ue.http_status??null,message:ue.error||"Falha ao carregar sa\xFAde dos grupos"}}:be={status:te.length===0?"empty":ue?.status==="stale"?"stale":"live",data:te,fetched_at:ue?.fetched_at??((g=ne.snapshot)==null?void 0:g.fetched_at)??null,source:ue?.status==="stale"?"cache":"channel-monitor-v2",route:we,error:ue!=null&&ue.error?{http_status:ue.http_status??null,message:ue.error}:void 0}}let j;if(R.status==="error"&&!R.data)j={status:"error",data:null,fetched_at:R.fetched_at,source:R.source,route:R.route,error:R.error};else{const ne=Array.isArray((y=R.data)==null?void 0:y.items)?R.data.items:[],te=xo(ne),ue=te.totals.attributed_requests>0;j={status:ue?R.status==="stale"?"stale":"live":"empty",data:{report:te,hasAttributedAgents:ue},fetched_at:R.fetched_at,source:R.source,route:R.route,error:R.error}}const se={generatedAt:new Date(v).toISOString(),todayDateKey:f,balance:O,trend:q,today:U,money:le,health:be,agents:j};return Br(t.storage,se),se}const Xr={strategy:"balanced",forceFree:!1,maxCostPerReqUsd:null,autoAssignBlocked:[],tierPins:{}},kl="/Users/heltonfraga/.buzz/.scratch/nexusmind-model-ranking.json",Rc=["/Users/heltonfraga/.buzz/.scratch/nm_usage_summary.json","~/.buzz/.scratch/nm_usage_summary.json"],qc=["/Users/heltonfraga/.buzz/.scratch/nm_usage.json","~/.buzz/.scratch/nm_usage.json"],jc="nexusmind_model_ranking",wl="nexusmind_routing_policy";function $a(){var a,t;try{const e=(t=(a=globalThis?.localStorage)==null?void 0:a.getItem)==null?void 0:t.call(a,wl);if(!e)return{...Xr};const o=JSON.parse(e);return{strategy:["balanced","speed","quality","cost"].includes(o?.strategy)?o.strategy:"balanced",forceFree:!!(o!=null&&o.forceFree),maxCostPerReqUsd:typeof o?.maxCostPerReqUsd=="number"&&o.maxCostPerReqUsd>0?o.maxCostPerReqUsd:null,autoAssignBlocked:Array.isArray(o?.autoAssignBlocked)?o.autoAssignBlocked.map(String):[],tierPins:o!=null&&o.tierPins&&typeof o.tierPins=="object"?{...o.tierPins}:{}}}catch{return{...Xr}}}function Bc(a){var t,e;try{(e=(t=globalThis?.localStorage)==null?void 0:t.setItem)==null||e.call(t,wl,JSON.stringify(a))}catch{}}function _l(a){return typeof a=="string"?a:a instanceof Uint8Array?new TextDecoder("utf-8").decode(a):a instanceof ArrayBuffer?new TextDecoder("utf-8").decode(new Uint8Array(a)):ArrayBuffer.isView(a)?new TextDecoder("utf-8").decode(new Uint8Array(a.buffer,a.byteOffset,a.byteLength)):String(a??"")}function vn(a){const t=String(a||"").trim();if(!t)return"";const e=t.split("/").filter(n=>n.length>0);if(e.length<=1)return t;const o=[];for(const n of e){const r=o[o.length-1];r&&r.toLowerCase()===n.toLowerCase()||o.push(n)}return o.join("/")}function it(a){const t=vn(a).toLowerCase();if(!t)return"";const e=t.split("/").filter(Boolean);return e.length<=1?t:e[0]==="tier"||e[0]==="vip"||e[0]==="group"?e.join("/"):e[e.length-1]||t}function Yr(a,t){const e=it(a);if(!e)return"";const o=String(t||"").trim().toLowerCase();return o?`${o}::${e}`:e}function At(a,t){const e=String(a||"").toLowerCase(),o=Object.values(t),n=r=>o.find(i=>i.platformKey===r&&i.defaultKey)||o.find(i=>i.platformKey===r);if(e.includes("grok")){const r=t.nexusmind_grok||n("grok");if(r)return r}if(e.includes("/")||e.includes(":free")){const r=t.nexusmind_openai||n("openai");if(r)return r}if(e.includes("antigravity")||e.includes("thinking")||e.includes("-high")||e.includes("-medium")||e.includes("-low")){const r=t.nexusmind_antigravity||n("antigravity");if(r)return r}if(e.includes("gemini")){const r=t.nexusmind_gemini||n("gemini")||t.nexusmind_antigravity||n("antigravity");if(r)return r}if(e.includes("claude")){const r=t.nexusmind_anthropic||n("anthropic");if(r)return r}return t.nexusmind_openai?t.nexusmind_openai:o.find(r=>!!r.defaultKey)||o[0]}async function va(a){var t,e,o,n;try{const i=vl(),l=(o=(e=(t=i?.snapshot)==null?void 0:t.money)==null?void 0:e.data)==null?void 0:o.models;if(Array.isArray(l)&&l.length>0){const d={};let s=0;for(const c of l){const m=String(c?.id||c?.name||"").trim(),p=Number(c?.requests||0),u=Number(c?.costUsd||0);if(!m||p<=0)continue;s+=p;const g=d[m];if(g){const y=g.calls+p,v=g.totalCostUsd+u;g.calls=y,g.totalCostUsd=Number(v.toFixed(4)),g.avgCostUsd=y>0?Number((v/y).toFixed(6)):0}else d[m]={calls:p,avgDurationMs:null,avgFirstTokenMs:null,totalCostUsd:Number(u.toFixed(4)),avgCostUsd:p>0?Number((u/p).toFixed(6)):0,cacheHitPct:null,lastSeenAt:i?.fetched_at||null}}if(s>0)return{sampleSize:s,byModel:d,source:"overview_30d"}}}catch{}const r=a?.host;if(typeof r?.readFile!="function")return{sampleSize:0,byModel:{}};for(const i of Rc)try{const l=await r.readFile(i);if(!l)continue;const d=JSON.parse(_l(l));if(d&&typeof d.byModel=="object"&&d.sampleSize>0)return{sampleSize:Number(d.sampleSize||0),byModel:d.byModel,source:"summary"}}catch{}for(const i of qc)try{const l=await r.readFile(i);if(!l||(typeof l=="string"?l.length:l?.byteLength??0)>12e6)continue;const d=JSON.parse(_l(l)),s=Array.isArray((n=d?.data)==null?void 0:n.items)?d.data.items:Array.isArray(d?.items)?d.items:Array.isArray(d)?d:[];if(s.length===0)continue;const c=new Map;for(const p of s){const u=String(p?.model||"").trim();if(!u)continue;let g=c.get(u);g||(g={calls:0,durSum:0,durN:0,ttftSum:0,ttftN:0,cost:0,inputTok:0,cacheReadTok:0,lastSeen:null},c.set(u,g)),g.calls+=1;const y=Number(p?.actual_cost??p?.total_cost??0);Number.isFinite(y)&&y>=0&&(g.cost+=y);const v=Number(p?.duration_ms);Number.isFinite(v)&&v>0&&v<6e5&&(g.durSum+=v,g.durN+=1);const f=Number(p?.first_token_ms);Number.isFinite(f)&&f>0&&f<12e4&&(g.ttftSum+=f,g.ttftN+=1);const x=Number(p?.input_tokens??0),S=Number(p?.cache_read_tokens??0);Number.isFinite(x)&&x>0&&(g.inputTok+=x),Number.isFinite(S)&&S>0&&(g.cacheReadTok+=S),typeof p?.created_at=="string"&&(!g.lastSeen||p.created_at>g.lastSeen)&&(g.lastSeen=p.created_at)}const m={};for(const[p,u]of c.entries()){const g=u.inputTok+u.cacheReadTok;m[p]={calls:u.calls,avgDurationMs:u.durN>0?Math.round(u.durSum/u.durN):null,avgFirstTokenMs:u.ttftN>0?Math.round(u.ttftSum/u.ttftN):null,totalCostUsd:Number(u.cost.toFixed(4)),avgCostUsd:u.calls>0?Number((u.cost/u.calls).toFixed(6)):0,cacheHitPct:g>0?Number((u.cacheReadTok/g*100).toFixed(1)):null,lastSeenAt:u.lastSeen}}return{sampleSize:s.length,byModel:m}}catch{}return{sampleSize:0,byModel:{}}}function Kc(a,t,e,o,n){const r=t==="geral"?"tier2_balanced":t,{capability:i,tierMatch:l}=Yo(a,r),d=e?.calls??0,s=d>0?Math.min(100,Math.round(Math.log10(d+1)*26)):0;let c=60;o?.status==="ok"&&typeof o.latency=="number"?c=Math.max(15,Math.min(100,Math.round(100-o.latency/1e3*12))):e!=null&&e.avgFirstTokenMs&&e.avgFirstTokenMs>0?c=Math.max(20,Math.min(98,Math.round(100-e.avgFirstTokenMs/1e3*8))):e!=null&&e.avgDurationMs&&e.avgDurationMs>0&&(c=Math.max(20,Math.min(95,Math.round(100-e.avgDurationMs/1e3*1.4))));const m=e?.avgCostUsd??0,p=m<=0?100:Math.max(10,Math.round(100-Math.min(90,m*1800)));let u;n.strategy==="speed"||t==="tier1_fast"||t==="decision"?u=c*.4+l*.3+s*.15+i*.15:n.strategy==="quality"||t==="tier3_frontier"||t==="reasoning"?u=i*.48+l*.32+s*.1+c*.1:n.strategy==="cost"?u=p*.4+l*.25+s*.2+i*.15:u=i*.32+l*.28+s*.22+c*.18,e!=null&&e.cacheHitPct&&e.cacheHitPct>=50&&(u+=Math.min(5,(e.cacheHitPct-40)/12));const g=Wt(a);return n.forceFree?u+=g?18:-25:g&&(u-=20),o?.status==="ok"?u+=8:o?.status==="error"&&(u-=60),{score:Number(Math.max(0,Math.min(100,u)).toFixed(1)),capabilityScore:i,tierMatchScore:l,adoptionScore:s,speedScore:c}}const Wc=["group/frontier","group/reasoning","group/code","group/fast"],Gc={tier1_fast:"group/fast",decision:"group/fast",tier2_balanced:"group/code",tier3_frontier:"group/frontier",reasoning:"group/reasoning"};function Vc(a){const{modelId:t,targetTier:e,isDisabled:o,accessMode:n,cpRow:r,qEntry:i,controlPlaneTierLadders:l}=a,d=t.toLowerCase(),s=l,c=[];if(s&&typeof s=="object")for(const m of Wc){const p=s[m];Array.isArray(p)&&p.some(u=>String(u?.model||"").trim().toLowerCase()===d)&&c.push(m)}if(o||n==="blocked"||r?.policyState==="blocked")return{inLadder:!1,ladderTiers:c,ladderExclusionReason:"bloqueado"};if(r!=null&&r.quarantined||r!=null&&r.quarantineReason||i){const m=String(r?.quarantineReason||i?.reason||"quarentena ativa").trim();return{inLadder:!1,ladderTiers:c,ladderExclusionReason:`quarentena: ${m}`}}if(n==="vip"||r?.policyState==="vip")return{inLadder:!1,ladderTiers:c,ladderExclusionReason:"VIP"};if(!r)return{inLadder:!1,ladderTiers:c,ladderExclusionReason:"eval reprovado: sem eval no Control Plane"};if(r.evalApproved===!1){const m=String(r.error||(r.toolCallOk===!1?"tool-calling falhou":r.online===!1?"offline no eval":"nota abaixo do corte")).trim();return{inLadder:!1,ladderTiers:c,ladderExclusionReason:`eval reprovado: ${m}`}}if(r.online===!1){const m=String(r.error||"offline no eval").trim();return{inLadder:!1,ladderTiers:c,ladderExclusionReason:`eval reprovado: ${m}`}}if(s&&typeof s=="object"){const m=Gc[e];if(m?c.includes(m):c.length>0)return{inLadder:!0,ladderTiers:c,ladderExclusionReason:null};if(c.length>0){const p=c.map(u=>u.replace("group/","tier/")).join(", ");return{inLadder:!1,ladderTiers:c,ladderExclusionReason:`fora deste tier (em ${p})`}}return{inLadder:!1,ladderTiers:c,ladderExclusionReason:"fora da escada do Control Plane"}}return{inLadder:r.evalApproved===!0,ladderTiers:c,ladderExclusionReason:r.evalApproved===!0?null:"eval reprovado: sem aprova\xE7\xE3o no Control Plane"}}function ha(a){var t,e,o,n;const r=a.tier||"geral",i={...Xr,...a.policy||{},forceFree:((t=a.policy)==null?void 0:t.forceFree)??a.avoidFree===!1,autoAssignBlocked:Array.isArray((e=a.policy)==null?void 0:e.autoAssignBlocked)?a.policy.autoAssignBlocked:[],tierPins:(o=a.policy)!=null&&o.tierPins?{...a.policy.tierPins}:{}},l=new Set(a.disabledModels||[]),d=new Set((a.disabledModels||[]).map(A=>it(A)).filter(Boolean)),s=new Set(i.autoAssignBlocked.map(A=>A.toLowerCase())),c=new Set(i.autoAssignBlocked.map(A=>it(A)).filter(Boolean)),m=a.liveProbes||{},p=a.qualityBench||{},u=a.quarantines||{},g=(A,I)=>{if(!A)return{...I};const $=!!(A.quarantined||I.quarantined||A.quarantineReason||I.quarantineReason),k=A.quarantineReason||I.quarantineReason,O=A.policyState==="blocked"||I.policyState==="blocked"?"blocked":A.policyState==="vip"||I.policyState==="vip"?"vip":A.policyState||I.policyState,F=$?!1:A.online===!0||I.online===!0?!0:A.online??I.online,H=$?!1:A.evalApproved===!0||I.evalApproved===!0?!0:A.evalApproved??I.evalApproved,M=A.toolCallOk===!0||I.toolCallOk===!0?!0:A.toolCallOk===!1||I.toolCallOk===!1?!1:A.toolCallOk??I.toolCallOk,L=typeof A.evalScore=="number"&&typeof I.evalScore=="number"?Math.max(A.evalScore,I.evalScore):A.evalScore??I.evalScore,V=typeof A.qualityScore=="number"&&typeof I.qualityScore=="number"?Math.max(A.qualityScore,I.qualityScore):A.qualityScore??I.qualityScore,re=typeof A.latencyMs=="number"&&typeof I.latencyMs=="number"?Math.min(A.latencyMs,I.latencyMs):A.latencyMs??I.latencyMs,K=Math.max(Number(A.calls||0),Number(I.calls||0)),q=typeof A.avgCostUsd=="number"&&A.avgCostUsd>0?A.avgCostUsd:I.avgCostUsd;return{...A,...I,model:A.model||I.model,provider:A.provider||I.provider,online:F,evalApproved:H,evalScore:L,qualityScore:V,toolCallOk:M,latencyMs:re,calls:K,avgCostUsd:q,policyState:O,quarantined:$,quarantineReason:k,tierScores:{...A.tierScores||{},...I.tierScores||{}}}},y=new Map,v=new Map,f=new Map,x=(A,I)=>{if(!A||ft(A))return;const $=it(A);if(!$)return;const k=Yr(A,I?.id),O=f.get(k);if(O){O.aliases.add(A),O.aliases.add(vn(A));return}const F=new Set([A,vn(A)]);f.set(k,{id:A,canonicalKey:k,slug:$,aliases:F,group:I})};for(const A of a.controlPlaneModels||[]){const I=String(A?.model||"").trim();if(!I||ft(I))continue;const $=A.provider&&a.groups[A.provider]||At(I,a.groups),k=Yr(I,$?.id),O=it(I);y.set(k,g(y.get(k),A)),O&&v.set(O,g(v.get(O),A)),x(I,$)}if(a.catalogSnapshot){const A=ta(a.catalogSnapshot);for(const I of A){const $=To([I])[0],k=a.groups[I.provider_id]||{id:I.provider_id,platformKey:$?.platformKey||I.platform||"openai",groupName:$?.groupName||I.name,displayName:$?.displayName||I.name,defaultKey:$?.defaultKey||"",defaultModel:((n=I.models[0])==null?void 0:n.id)||"",defaultCtx:$?.defaultCtx||128e3,defaultOut:$?.defaultOut||8192};for(const O of Ja(I.provider_id,a.catalogSnapshot)){const F=String(O?.id||"").trim();x(F,k)}}}for(const A of a.catalogModels||[]){const I=String(A?.id||"").trim();if(!I||ft(I))continue;const $=A.primaryGroup&&a.groups[A.primaryGroup]||Array.isArray(A.groups)&&A.groups[0]&&a.groups[A.groups[0]]||At(I,a.groups);x(I,$)}for(const A of Object.keys(a.usageByModel||{}))ft(A)||x(A,At(A,a.groups));for(const A of Object.values(a.groups))A.defaultModel&&!ft(A.defaultModel)&&x(A.defaultModel,A);const S=new Map;for(const[A,I]of Object.entries(a.usageByModel||{})){if(!I)continue;const $=it(A);if(!$)continue;const k=S.get($);if(!k)S.set($,{...I});else{const O=(k.calls||0)+(I.calls||0),F=Number(((k.totalCostUsd||0)+(I.totalCostUsd||0)).toFixed(4));S.set($,{calls:O,avgDurationMs:k.avgDurationMs??I.avgDurationMs??null,avgFirstTokenMs:k.avgFirstTokenMs??I.avgFirstTokenMs??null,totalCostUsd:F,avgCostUsd:O>0?Number((F/O).toFixed(6)):k.avgCostUsd||I.avgCostUsd||0,cacheHitPct:k.cacheHitPct??I.cacheHitPct??null,lastSeenAt:k.lastSeenAt&&I.lastSeenAt?k.lastSeenAt>I.lastSeenAt?k.lastSeenAt:I.lastSeenAt:k.lastSeenAt??I.lastSeenAt??null})}}const h=new Map;for(const[A,I]of Object.entries(m)){if(!I)continue;const $=it(A);if(!$)continue;const k=h.get($);(!k||I.status==="testing"||k.status!=="ok")&&h.set($,I)}const C=new Map;for(const[A,I]of Object.entries(p)){if(!I)continue;const $=it(A);$&&(C.has($)||C.set($,I))}const b=new Map;for(const[A,I]of Object.entries(u)){if(!I)continue;const $=it(A);$&&(b.has($)||b.set($,I))}const w=A=>{var I,$;const k=i.tierPins[A],O=k?it(k):"",F=[];for(const M of f.values()){const L=((I=a.usageByModel)==null?void 0:I[M.id])??S.get(M.slug),V=m[M.id]??h.get(M.slug),re=p[M.id]??C.get(M.slug),K=y.get(M.canonicalKey)??v.get(M.slug),q=u[M.id]??b.get(M.slug),oe=l.has(M.id)||d.has(M.slug),U=ft(M.id);if(U)continue;const J=K?.policyState==="blocked",Q=s.has(M.id.toLowerCase())||c.has(M.slug),le=a.vipPolicy?qa(M.id,M.group.id,a.vipPolicy,a.disabledModels):oe||J||Q?"blocked":K?.policyState==="vip"?"vip":"auto",be=U||J||Q||le!=="auto",j=!!(K!=null&&K.quarantined)||!!(K!=null&&K.quarantineReason),se=!!q||j,ne=K?.quarantineReason||q?.reason,te=Vc({modelId:M.id,targetTier:A,isDisabled:oe,accessMode:le,cpRow:K,qEntry:q,controlPlaneTierLadders:a.controlPlaneTierLadders}),ue=Wt(M.id),we=L?.avgCostUsd??K?.avgCostUsd??0,ke=i.maxCostPerReqUsd!==null&&we>0&&we>i.maxCostPerReqUsd,Ee=i.forceFree?!ue:!1,Ke=V?.status==="ok"?!0:V?.status==="error"?!1:typeof K?.online=="boolean"?K.online:re?re.online:null,Oe=typeof K?.toolCallOk=="boolean"?K.toolCallOk:re?re.toolCallOk:null,G=!oe&&!be&&!se&&Ke!==!1&&Oe!==!1&&!ke&&!Ee,fe=Kc(M.id,A,L,V,i);let Pe=fe.score;if(K&&typeof K.evalScore=="number"){const Xe=($=K.tierScores)==null?void 0:$[A];Pe=Number(Math.max(0,Math.min(100,typeof Xe=="number"?Xe:K.evalScore)).toFixed(1))}else re&&(Pe=re.online?Number(Math.max(0,Math.min(100,fe.score*.55+re.qualityScore*.45+(re.toolCallOk?6:-10))).toFixed(1)):Math.max(0,Number((fe.score-50).toFixed(1))));se&&(Pe=Math.max(0,Number((Pe-45).toFixed(1)))),le==="blocked"&&(Pe=0),F.push({rank:0,model:M.id,canonicalKey:M.canonicalKey,group:M.group.id,platform:M.group.platformKey,isFree:ue,isDisabled:oe,autoAssignBlocked:be,accessMode:le,quarantined:se,quarantineReason:ne,inLadder:te.inLadder,ladderTiers:te.ladderTiers,ladderExclusionReason:te.ladderExclusionReason,qualityScore:typeof K?.qualityScore=="number"?K.qualityScore:re?re.qualityScore:null,toolCallOk:Oe,eligibleForAuto:G,score:oe?-1:Pe,capabilityScore:fe.capabilityScore,tierMatchScore:fe.tierMatchScore,adoptionScore:fe.adoptionScore,speedScore:fe.speedScore,online:Ke,probeStatus:V?.status??null,pingLatencyMs:typeof V?.latency=="number"?V.latency:K?.latencyMs??re?.latencyMs??null,pingError:V?.errorMsg||(re!=null&&re.online||re==null?void 0:re.errorMsg),calls:L?.calls??K?.calls??0,avgDurationMs:L?.avgDurationMs??null,avgFirstTokenMs:L?.avgFirstTokenMs??null,cacheHitPct:L?.cacheHitPct??null,avgCostUsd:we,totalCostUsd:L?.totalCostUsd??0})}const H=M=>M.isDisabled?6:M.accessMode==="blocked"?5:O&&it(M.model)===O&&!M.autoAssignBlocked&&M.online!==!1&&!M.quarantined?0:M.eligibleForAuto?1:M.accessMode==="vip"&&!M.quarantined&&M.online!==!1?2:!M.quarantined&&M.online!==!1?3:4;return F.sort((M,L)=>{const V=H(M),re=H(L);if(V!==re)return V-re;const K=M.toolCallOk===!0,q=L.toolCallOk===!0;return K!==q?K?-1:1:L.score!==M.score?L.score-M.score:L.calls!==M.calls?L.calls-M.calls:(M.pingLatencyMs??999999)-(L.pingLatencyMs??999999)}),F.forEach((M,L)=>{M.rank=L+1}),F},_=["geral","tier1_fast","tier2_balanced","tier3_frontier","reasoning","decision"],T={};let z=[];for(const A of _){const I=w(A);A===r&&(z=I);const $=i.tierPins[A],k=$?it($):"",O=k?I.find(H=>it(H.model)===k&&!H.isDisabled&&!H.autoAssignBlocked&&!H.quarantined&&H.online!==!1):void 0,F=O||I.find(H=>H.eligibleForAuto)||I.find(H=>!H.isDisabled&&!H.autoAssignBlocked&&!H.quarantined&&H.online!==!1)||null;T[A]=F?{model:F.model,group:F.group,platform:F.platform,score:F.score,pingLatencyMs:F.pingLatencyMs,calls:F.calls,online:F.online,avgCostUsd:F.avgCostUsd,cacheHitPct:F.cacheHitPct,pinned:!!O}:null}const N=a.usageSampleSize>0,E=Object.values(m).some(A=>A.status==="ok"||A.status==="error"),R=N&&E?"gateway_usage+live_probe":N?"gateway_usage":E?"live_probe":"catalog";return{version:2,generatedAt:new Date().toISOString(),source:R,usageSampleSize:a.usageSampleSize,tier:r,policy:i,bestByTier:T,models:z}}async function Zr(a,t){var e,o;const n=JSON.stringify({...t,models:t.models.slice(0,80)},null,2);try{(o=(e=globalThis?.localStorage)==null?void 0:e.setItem)==null||o.call(e,jc,n)}catch{}const r=a?.host;if(typeof r?.writeFile=="function")try{return await r.writeFile(kl,n),!0}catch{}if(typeof r?.spawn=="function")try{const i=btoa(unescape(encodeURIComponent(n))),l=`import base64, os; p=${JSON.stringify(kl)}; os.makedirs(os.path.dirname(p), exist_ok=True); open(p, 'wb').write(base64.b64decode(${JSON.stringify(i)}))`;return await(await r.spawn("python",{args:[l]})).exited,!0}catch{}return!1}const Hc=[{brand:"claude",keys:["ClaudeLogoArtwork","ClaudeLogoIcon","ClaudeIcon","claude"]},{brand:"openai",keys:["CodexLogoArtwork","OpenAILogoArtwork","OpenAILogoIcon","openai","codex"]},{brand:"grok",keys:["GrokLogoIcon","GrokLogoArtwork","GrokIcon","grok"]},{brand:"deepseek",keys:["DeepSeekLogoIcon","DeepSeekLogoArtwork","DeepSeekIcon","deepseek"]},{brand:"glm",keys:["ZaiLogoIcon","ZaiLogoArtwork","ZaiIcon","glm","zai"]},{brand:"kimi",keys:["KimiLogoIcon","KimiLogoArtwork","KimiIcon","kimi"]},{brand:"goose",keys:["GooseLogoIcon","GooseLogoArtwork","goose"]},{brand:"pi",keys:["PiLogoIcon","PiLogoArtwork","pi"]},{brand:"hermes",keys:["HermesLogoArtwork","HermesLogoIcon","hermes"]},{brand:"builderlab",keys:["BuilderlabLogoIcon","BuilderlabLogoArtwork","builderlab"]}];let Sl=!1;function Xa(a,t){if(!(!a||typeof a!="object"&&typeof a!="function"))try{return a[t]}catch{return}}function Ya(a){var t,e;const o={foundNames:[]};if(!a||typeof a!="object")return o;const n=[];try{const l=typeof((t=a.reflect)==null?void 0:t.get)=="function"?a.reflect.get("icons"):null;l&&typeof l=="object"&&n.push(l)}catch{}try{const l=typeof((e=a.reflect)==null?void 0:e.get)=="function"?a.reflect.get("ui"):null;if(l&&typeof l=="object"){n.push(l);const d=Xa(l,"icons");d&&typeof d=="object"&&n.push(d)}}catch{}const r=Xa(a,"ui");if(r&&typeof r=="object"){n.push(r);const l=Xa(r,"icons");l&&typeof l=="object"&&n.push(l)}const i=Xa(a,"icons");i&&typeof i=="object"&&n.push(i),!r&&!Xa(a,"reflect")&&!i&&n.push(a);for(const{brand:l,keys:d}of Hc)for(const s of n){let c=!1;for(const m of d){const p=Xa(s,m);if(typeof p=="function"){o[l]=p,o.foundNames.includes(m)||o.foundNames.push(m),c=!0;break}}if(c)break}if(!Sl&&n.length>0){Sl=!0;try{console.info("[NEXUSMIND] Probe de \xEDcones do host:",o.foundNames.length>0?o.foundNames.join(", "):"nenhum logo exposto; usando artworks oficiais locais")}catch{}}return o}function Pa(a){const t=String(a.model||"").trim().toLowerCase(),e=String(a.platform||"").trim().toLowerCase(),o=String(a.groupId||"").trim().toLowerCase(),n=String(a.groupLabel||"").trim().toLowerCase();if(t){if(t.includes("claude")||t.startsWith("anthropic/"))return"claude";if(t.startsWith("gpt-")||t.includes("/gpt-")||/^o[134]($|[-_])/.test(t)||t.includes("codex")||t.startsWith("openai/")||t.includes("chatgpt"))return"openai";if(t.includes("gemma"))return"google";if(t.includes("gemini")||t.includes("imagen"))return"gemini";if(t.startsWith("google/"))return"google";if(t.includes("antigravity"))return"antigravity";if(t.includes("grok")||t.startsWith("xai/")||t.startsWith("x-ai/"))return"grok";if(t.includes("nemotron")||t.startsWith("nvidia/")||t.includes("nvidia-"))return"nvidia";if(t.includes("deepseek"))return"deepseek";if(t.includes("glm")||t.includes("zhipu")||t.startsWith("zai/")||t.startsWith("z-ai/"))return"glm";if(t.includes("kimi")||t.includes("moonshot"))return"kimi";if(t.includes("qwen")||t.includes("qwq"))return"qwen";if(t.includes("minimax"))return"minimax";if(t.includes("mistral")||t.includes("mixtral")||t.includes("codestral")||t.includes("magistral")||t.includes("pixtral"))return"mistral";if(t.includes("llama")||t.startsWith("meta-llama/")||t.startsWith("meta/"))return"llama"}const r=`${e} ${o} ${n}`.trim();return r.includes("anthropic")||r.includes("claude")?"claude":r.includes("openai")||r.includes("codex")?"openai":r.includes("gemini")||r.includes("google")?"gemini":r.includes("grok")||r.includes("xai")?"grok":r.includes("deepseek")?"deepseek":r.includes("glm")||r.includes("zai")||r.includes("zhipu")?"glm":r.includes("kimi")||r.includes("moonshot")?"kimi":r.includes("nvidia")||r.includes("nemotron")?"nvidia":r.includes("minimax")?"minimax":r.includes("qwen")?"qwen":r.includes("mistral")?"mistral":r.includes("llama")||r.includes("meta")?"llama":r.includes("antigravity")?"antigravity":r.includes("goose")?"goose":r==="pi"||r.includes("pi-")?"pi":"unknown"}const Vt=Object.freeze({claude:"Claude",openai:"OpenAI",gemini:"Gemini",google:"Google",grok:"Grok",deepseek:"DeepSeek",glm:"GLM",kimi:"Kimi",nvidia:"NVIDIA",minimax:"MiniMax",qwen:"Qwen",mistral:"Mistral",llama:"Meta",antigravity:"Antigravity",goose:"Goose",pi:"Pi",unknown:"Modelo"}),Jc=Object.freeze({claude:"C",openai:"O",gemini:"G",google:"G",grok:"X",deepseek:"D",glm:"Z",kimi:"K",nvidia:"N",minimax:"M",qwen:"Q",mistral:"M",llama:"M",antigravity:"A",goose:"G",pi:"P",unknown:"\u2022"}),Tt="#",Qc="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAHgAAAB4CAYAAAA5ZDbSAAAACXBIWXMAABYlAAAWJQFJUiTwAAAAAXNSR0IArs4c6QAAAARnQU1BAACxjwv8YQUAAAAOdEVYdFNvZnR3YXJlAEZpZ21hnrGWYwAALItJREFUeAHtXQd8VFXWv69M7zOZ9E5IIAGMRkGkGFBBUFBZsK0iNsDFgqKiawN7r7i6KLiK2BBdQUCqgaX3YkiAhPQyyfRMn1e+e18yIYSZTMkkAT///iLJzKv33Hv6OReAv/AX/sJfiBQY/ME7/O4POPgLEYMEfQt8Wl4e8eJ1eV9mx8gnNTu9LI/A6/ZW6ipsXvqozulc8+AP27bB43jwxwt6B2iisR3+vaCBgb4DRzTLO7PKjQZrhptm0MNgDPxQQOCAh+NArZaB8nrDu0PeXjEP9A6RuXu8O/6yPOv6fSULAECPQ8AfGlyg6CsCI7bLlD1z6wdCnHjY7oXUZdlzWDENWCpGIiKdFPtB2otfzQU9B6zthzn2xM2f9U/U3EcwjGflsYoXbv3PhtdBK6ejwAWIviAwN5g/3jnxkvGDEvfVGq0UDrCAogLySCYrXsXe9vn/xCuKi9EgMyC64FjxlzcNzb5l9KUHmw1Wid3rpRg44TRiIS7XKipFcz7KABcokftCgcELCwvxvxWk7qvVW+muiIsARx9vMNmIf1yW8A8QfeJyt/h7VpZ8+vWjTpyu0wsdXi8L70kSGIabnW7W0mxJL5k75VXQStwLTuHriwem37lEs7m80cziOEaEcoLd5WWG52YsbPsz2s/M3DsyY35lpQ4QBPc8HbkaZnS6qPTkmKcX/W1EHrgA0SczssHisBGQuqEej2EAt7tp+afTRlwDoqvZcu8/Mj/rEbfH65c7EJDDVDdbmDEZSctBz3CQHkWfEJhl6INh0JeD3uZgbsrN+hicMWGign9PvWKczeaSYF2MhZhH4qXN5t/BBYg+IfCRU7r1CqkQhAcWkylE/d8aPQQpPNEiMHNRYuyLBpuzS67AJwlQZ7XvBxcg+oLA2JFKwwExj6DD5LVYnc7Mjhs+8BMQRVaZGaOKgxpzlxNGIRGCfeXGI6Bv/QYRoS8IzK6orXU2trhKMDY8EkOqsrnxqvHzry5QgFYHRLdB4kAZ7Bh0I0bkrQYXoGerz9T+E6XVPwpFAhAeWLxObwVX94tHZku3vUt5eXl8IUFIgx0H3We25XvKrCA6wCL8LiL0lS8aX0xrX/5Bq3qmpLoRgzZnyM/hpGjmqtz0mTMLCuYuPnAAETlidp0toWU8HtG1HQ5V+MomUwOIDjhX6INQj2iwWJQkjnPPjuGs8JjLXlxc3OwEUXaL9hWBmRUrVmDfCsZPnpCXvK7JbEMvGhI3gQfhTaYWfHi2YvbiA2AR6AacTWZZcGWehf+RR0H3gcbau/PhG58eOiD1VdbhOnMHOIkAn2/mP/SRCkTZY9aXnhns9q/X/4a7PQcZLDzOZHS4mNsvy34ZtMrEiN/h6sE5WqvD3eUxYj4P7Kmq3wu6B45o9Qvu3JYTq3z1ZGUjdbrZAnw/FU1moNMZlcfmTUUKZFQ9Zn1JYLRqyaeLDl4Jnfs4w7Ahz1rkRrS4vPKvrh06HnRD8bF7nclsELGnhHrC8SZDdwjMEZf+4KFjbi81qrnFyfgTSTbo/x6QrJ390o1X9ANRRF/7Vul/FRXbio+dfkIiEaKXDplYJouNmXjlkMWgG6vY6/WkBmMeOAxb4kBSBiIDkrlUxcI791brDYM8FMsEcqggn/ypegP9xOghB0Db5AdRQF8TGBGHvOizdW8nqBVmmmHDUZgwEQ5SX580JmIf8YTc9FSD3dXlMXweQVUU7UFKVrgaLqdQNbx89xYhAy7zeGhk5XU53gT0zTebWhSH501dCqIkh8+H6Agncz4pOjYhJUbBmZwhnofVm2zslLxYn+MjbBPDZHen4l2MAJp9TVZ79YpWzTYcUcARt+nVe1cCLzXG4vKErETa3V46O1Z5M4gSzpvw18M/Fe32OpwH2SBepY5goIKbHqcatWD8cDWI4F2SVeJkpovpJCRwcLjRFK785bTlhmfvWkS7PVOsLg+NhfFsPAInDtYYloEoIVICB/Ii+TIjwgWXGvPh7vJr+sWrMTZkW5DFTzeY2BnD078CreeEde8khSyW7oLCfCEf6GuaNoHQgcaFOvr41FliCTHH4nJTIEyPm1YhAetP1n8OouT0iESQoxvTP9x9zZX95LLXD9QZjgl5eAOMuBgP1Bh3v/b7gT0gMluOWbB+l/GmQSmfy4XkfR4qNBpDJYlNlCmve7uwIObxogMmEIajwElRiq6+V/BJcMDBbAehgRuX/f+YPCYjXvNpdZOJIsNw4CDAic3KSJImNuw5BKKEcGcJd/zauycMvGZIenFlk5kRkwSOXAGQXQKNSgpcFF2imf95Hjhz7XAUJ2Ia/N+37z/ghBoljChiIc5+jOHzyKKMl7++CoSeDYm73rjPUWVsCegv7R+nZK/712bRurIyT5Brcpzro78VZs8ekVNS1mDywofngfDBYji2O/u1764AUUI4LJrLYX5oVFbMhPyM4hNQpWcYBrd5vMDuoYDTS4FaGBjXG1ty2I8eZL6cPGoQaCVuOC9KQ4WG2X20/G6lVISIG6Jiw4IktXTsgyMuTgz1ncYNiRMRJMEPfEXkUPHUQ+K6QfDnIKbl5ZEPjh1cUtpgpCMkLhOrlGJFpxs/BFFEOARmhycn8z+8bUJDcV0zxfOXbtOaGYkXV+uoW8bkHdk3d8qToDXVNRxWhY9cumE5DNE1hWE24RU6M/PYmNwfQCuLDvpeHqtIhnfh5YDOCFDWbD4MgoOzdb+aNaa6uEpH8XE8kigXC7kV5mXA7pnfF30HohQpQwhLyRqcrtB6nB6Ch+FdEoyH4yRUfrz9YhRv6F65Zzdolced850CgSPQ+5sOj8mMVYVjNoFktXzE3ML89FCOHZuboEXcJxAUAh7YXa3fDLoGpzHXv3bP+oZGQxwvZJFyNmiWpdO1cmfsM0uGt10zagGHsAh8cntxvcdDuUM5lsAAr7nFwbTYHEM978xyPnnNxXGgldWFNAj/XLfnuN7lKAIh6wksXtFkYp4YOWglaJ0UXb6bzmzJxLtwYwmgi9Kut2zt4v7oc6p43q2zhR56nLdVHQ9b84XEpXLi1OQrqw+kgR5IzQ2LwEXw5m6a1ofxFjhks1iZzkS+et3wuj0P3HgjaJ2dwWQU56p7/re9k7OSNRi0jUOb0XD6KGSCS5ZMG5MT7NBrB6bl6G3OgN9LSRKsbXKfAv7lL6dUfXXLuEGZ8bJPGu3OiAIE8CWpZJWM3FlWc82CogN60AMVFGE/VKPJfpINc6Ii5/qJOj2Vk6r+ufLZv0M9ql0ud3UheumOEy2Hy5veFKOkqJDA4rUGGzPl0vSgq1hvd+WQXaxgG+3V7zhxoiXA18SCwkL8jsv7HatostBEmOZQKzBGyidJndX58ahP1iBbOwylMnSETeDDjYbNaokQtJURhQwSx0g4OWgSB1Mdb9xXDbVOPMgzcH7qgvd/fCopQeNimdBWMTQzAI8l8t65fuRFXR03Nish2xnQ1sagRWA9HuBLTql6cmJ2xYkGA03gkcldZFqqNcri/q9982DbNXuk/ilcApN3LN/yCk/IK0EmGwgTcMEQduh0h7Zn4vczr3Qvv2vcJaBrU4qTR5t3FM9Uy8WhzXCoydcYW5j7RuT8BLpYxU4PnRToclIBCQ7V+FWwWt2QL9z1S5PVloyHm/vbBi/N0jmpWlYy92NkSqL36rGiunAJjAacp3zys9zs9LgWAi5HNtyZBwkAb0qU1jbTN+al7S9/6vYXQNemFD7umy3LpCKhiQnRbILDjsGVlfnGjcOHggBUTFZLNYFy/hRQwTrSaEB50GdVOcAfquyJW2fw+dhkl5em/RXMBQPNAm92Sgzx2Zq9uaAXKhcj8UVzxMAe+FAhEPB/TtLICZplwtb8CGgvVhkslERILGh67V6Uc+xTVDo/E2c2/bijdHKCSkpwvC04sBpDCzNrWO6PwE+8OCsrS0B2kWwn4BHAYnOVgDOTg1Oqvpw4NDs5Rf2FzuL0YpHZqky8Qsw7cLp25sy1e0+CXsjSjDTYgIhBpjz/5ZQVB8tHDEyOR6uPCVcuo7IQi8vLWCz2i5n3H2CW3DJmMAgQ7J7+c9F2L8uUMiEOSusqBilvXX95Ieh0zkgVpcK6WH1eFtgWHziJtFrfCubKXadfP6z0dLWeRiYgCB8sTmC4G+C/D/9g1Weg9R17vBSmO+FCbsXd892W3djDH2FyqfBgjEyII7surKvAgUalmqV1Bub2ywccPvn0LW+0Xbujls3J0iW/l43PjFXgbGgDg9XCVXzvyNxvQadVzOPx4pkucrKhDK/wPR1oU4AMr886XFrZ6CtQCxtwctJZWrU54ZklY0EvlqJ2Nx7MtP0QCc99eVlNk/Xh7AQNiQq3QZhA2mhFg4GSCwRPWt6ZecKflv3Upu3V5c2WDXAFhaTcIPcfH8PjX5s0FA1qO0XlLjbOG+ASPBhBqqtp+l+He3tL5t+y0OO0XwQfMSKWSjEMlZceR876ZVN/0Mt1xtEK+CM5SeZ/+NNHr/+8P7V/nMoNA9e+z0MGsidR9kNtoznrB6hlb50zZRQ4o2VzE+mTo5XTMhKR8yOkayNZTP/jisHfgA6reFheRoLZ5vB7ggKa3AdbPO2FZounFeZnxKufN7lgRAWwkYwXnaxRkL8fqrhhcdHJHnFmdIVoZnRwLPvZbfvqeY/9WyoQkb/FKKREJCwb2sx4aa2ezk9WbK18djoijk/LZj5at8d6tKTmI1GIzg8oiwnIHeJemXhpe+mp0elOJgNYOBKxEJTpmpHShy1YsADcXzjoUFk9lLsgEmcGAHwCJ6wuz69jP1uzCvSQM6MrRL2YGrS5IpOeWzahsrx+8sD0BJLBsLAVMFQc3mB2UBigbnO8M6thRn4+0nrR4AgeK1n9WGqckmJCFAVIo549YsjStvMRy0wMxOVJkqAZr6QOHfuUqPZ4aVUzw4ssQsSx5sRYtTFlwVeTQJSDCKGip3Ky0IojCpasW73w902CBAHvoFopCVsBQ60UoL0JqhrN2iV3DTftmTkJ+bLdRUWA3nSs5mG1SBBSqi1crLhCLEieVpDJZXCMH5CcCFeV32MbzC0nFh844NW/evdvjdCdGaEvA0AfPDUgOZacvXL9ANCH/T16MumOy5FasKKYVi5cdtnJ8tobB6ZoSQxEspqhY6TeQOVkxP5c//KMdfAj9prFqz7RSMQGKjS7GJgsdjAyLXEy+t3poeIDRZLsTk+KbuH0GofDM97l9jKRODOQ8ydeKSWPlFRP/eJ/Zc2gD9sw9Va9K+exmQb/ff/FGTukfGJYPVR+8DD9uEixEpA4EauSGues2Zg0UBw76P4r8vbBsGRIp4todkfq2z+M2j/3b+UKIS8zkKmECs5gBCviTgI8qB5ICGx93IvLrwV93GertwuauZdddc+ECZPyM9eeqtOjUQyrMgEdjAIPqSo5DQP2boPDISKCJCD4Ts2IV9H8Rz/l2d6e2VjXbIkDPQAvlLsDk+McxCOLkDjo89ZLfVGxzhF5ASTqzJfu2iomyJH1ppaIozLhQAhXVo3Z8X6cTHQvdGvLQJQBwy9UhlZBvrVmT/KzW47oQO8RN2CiYV+2JGhdzfdNGDtpcL/NZQ16AFlmyBUAkQCyC0rIJ0ho0rIYhkX93XHowxa6PZ+nvPXj/SD07M5gCHidR3OT1XKZWrxwz9Fa0DpubOdj+5LACL6cK7b25Ts3S3D+2AYjXM1Ez6/maIOCLCE3NRbHHlqExjSqcveenByZMpHMjBXKhg5NjxmeGaMYqhDw0qVioQR6DUGtwbLlzd/3z1y8s6wctPnNfef2NYF94AZk4z2TRl5dkL7tVHUzBpXjHl3NUQYbIxFh207VTb9p2cZwyk7OWp2FhenCRLMoZVhqTEGaWnxlboLmchh96ifmkzK32wsc0JkGPX2I0wH2jILIIIsgRavEbSxzaOqvG64oKqpsT/U9XwiM4CMmU/fy9M1Sgj+2zmjtFdncXUD7nklLUDZKHl2cBEJcvXcOGSJJiAWDB8eqx1+SEjs8RizKV4kFMVCFJ8x2J3BC+99NUVxBQUhEgs4ktUSIf7v/1OyHf9nx7/aPwfkHboB+m3ndmPGD0reU1RsYhpuL7Pm6mpnEGDn+8dYj+U/9uvcP0CZyOh5QUFDAG8ia00ZnpY0ZHCe7vl+scrhGLNI6vBQw21qJyeXHsN0T2ci0oxnsx7y3v2+vTjwfCYzQng9dv3DGdjGfuKLB1ELhWGT+4J4E9DUDt5f9fsBb393q+2zOVQM0iXzp0MGJ2klDU7SFKqkwE2NYgdHuAjbIZqELs0cGPkktB+9tPJD73KaDpeA8ZNH+wK3m1TPGTbr+kv6roDeLwVtn+XmzmlHUrMLUsvpkk+X30f3ib8rUKi8mcVyKen8gd6iHpnslvIBi5HEKSbXqn0szQAfZ7o/A0VLvo4VWu7mwkHzkqvQ9UKO4RGexU8T5spqh7EM9Q2QCHjA7Q6oJiCo4dxukWFyMAmzfe3LG9T8Ufdnx+84E5jwvc0cNTDhYbyGzSJk59bbb7DBs1tddVn2bd9A7H7rxtuFZSd+U1jUzqH9GJL7iCxmt/lMMyOGE0shESI45T+vNB0p15jVTWrvTBzSTuLYDR56Y+vag5Lh5LNXqhHG4KbeTouwCHm6rN9mtdRaHHvqDG2U8YeOqkvJaAUnqYkTihh3Fp00mMc8iIoU20tlsO85L9hyAURkQXXATEGmg790xbD/jdA8w2N1ePLIcqQsGKEFfBOPUMUIeoDFgr9K37NlV3bByv65pjXb0LTUdFuBZxEU4awWb3n9gv83QUmDzePy22Uf2li98xkBFASXAo74xNDRZ5VIRHP22+UUzoIWm4TWAg88n7X/U6VsgGzPyCEyvMzv0hxoNeomApxfhvObqFltzcYPRKCZ4VrFM1ryqrMFSW1uLOqMEEhNn9ld4bNrLiUrJM3q780KymbsG1tqbSyUTA+hkZ/UtzuaTxpa9J0/VrtzTYlu/+H8lDeeeEVikthMYRXr+8/r9nhqzlYFehqjJN67arINXkIRKiRi69JDpg/QlEfxdIuSjDThaNQX4IyAJR5XeahTwSN3BuqYqu5s6bXI6yw/Um06lK8S1q4816DUikQ3V7h59YtoGCUleQzF9LUXCAxdhgeMi4ZNcHjYfjoOHZvU1+paDB6saN5ZWNm/c49KXbTiqs7edEtF2P2et4Irnbl8JI7VT3BQdcagsWmgL2QFIZG5pQrEAZHAgECFFJA8pFhTACVCtN5FtlX3n9QrmEsugzgCdGUAB2S1Fec2lOuuhww36jX80GrZUNdHFK4qLbR1OiYqye44Mdr73QFNFg1FDYH8SltdHQAQVwkmphqJLClmuzeHWHdMZN+6oal55Ul+zbcmuWiPoBXRepcSTk0eIX7/mEmutzsB5WP5CcPiWmQRymxi5CNrGPMpoc5zeV9u8Znd148+VDdTBZUePdovVRgrM39/vTh7er79W+UhunHJskkqW7qFQUSAgeXxowre50xALbYHGPIyitGo9GJdkBp3h3rNkLgKDmrQw55Np3W2gt8GVAj5QycVI43ToDJbiXXWm/+6ravi1uMF1oq23B0KvErQz/MnZzqo2VlhYSFRWVpI3JyXxaqh6MesWiIxuu/Tq/kkKEgNqL8Wo3TSt0YqlysvTYuU2j0sOLyCHbyP3UqwsUS6UJKsVIopihAxghFDP5kOC86ECjsMoDLwf/I0FqGUG1vnpaIoGDshJOk4aBmrpRuhUQBq920vTqGoR9CKQ9wpO5J/XnKx7/bi57tQ326tNnQ45b5xFfalIcYVmMwsKsJMyA5FilBM1uJUnc/DJFp6HFBFeEmrPvCyZkj8kUSmwehiBh6FlMFgfK+MLtVdmxWrdFIvnaBVPQ6WwV/UFOEFZimVOGe3eJi9Du1RSQe2akpoqFY9foaeclfsqm3VaucAqwPjOdbUtzmDXmzFjhqennEnnuy86KFzvzGqpajIHbcvfE0BiisC4FFmggho+EkUoLUiMfm9r2QF90dDVhgVezRwFMC+PIGwnG40OeEmDWEg2/+9UfZ2HYRukQkHt6Yqm+jKa1mlIQt9obrEc0dns6oED3UVFRb7mNnSXl7/AwL3QDBgcf+TSoSs1QnLin0UZ9GURIfNQwudMQSiOWCCVCoEQiiMk+HnwXxbHWB6PZE83GjdkvfbdBNAhln7ONcGFg/aco/X3TXzimrzUN043mwE02VGzz/MujNgLYPjQa5QWq2R/31NaeNU3W7bBz1Bjt7My+i8EAre7Jr+4efTE24cN/N5gcUgtLjeNY72f7dEWvWH6aZW43UUBg90BPDTTZwNJ0wydEKsiaID9GvPkv30lMu3ZnOdzOowveY15aUJB5uqZkw/318r/UWuw4ZziDEN0oA+A3IsCnDSqn/tColEJfhOzpDVdI49JUUvVPOhsh1p9r25wCC0J3O70MCTL5Nw3PBt8vP347+AMtztvV3Br2LIwX/ng8IErU7SKsad1Ji65LEh4kCFgDJFGggtgPfJuaNRk0HdOuL174l//7nLf5xOysgQjMmSDL89MvTldJZycFqPM8lAMYYQrHJl53U3HCQZUiJcepyZX/O9w7vSfd58AbfL4fCMwt2KhyYBNNB/68JLM5Dmn6wxcDiEI4mtGhW3QKUOWN5k3iXnkCBRhAz0F6LfB+VD+xcfs4z/4IWr00rFykKMkysMaI/PmXJysvWlkpvZGjUiaxyNxgcnmBFa3t2NWZNSAqhmz0+Mo3pxF7e9+vhC4XQvccO/1912dn/ZJjc5EOqELDQsuZzl7JDtJi32/v/TGLcWmtR/fWuA5rbeAHgWGMahqMSVOfVg4918Xg3PLVDo7O7B7h+f2K0jQTBiVFT81LUaez8cIuR06bExOD6CjFA1Ty0Q67bP/ie/4EH2JdgXqzQmXj5h77aWrTSaLymh3h1SYhlpFJMilpBfQ257cuHX8FygfeNEcqriqCdX09rxmDYmM2vWnximPCR/9dAjouhbJN9btRL9v2JDkdI1ozJjM+KkDk2KukPHJGIvdBUxuD2Co8AgOGQIjFfNxKJz2pi1cNqzzTXsbPgWKemHCsOTHx+T/hrF0XqXeSkM7DwfBnosFNElgOJTN1K+Hqq+dsmzdFvSx7c1ZNTV6UyLuTwGDPJEkCIziem1FMc0HrWRI5OQ4VYno0U9Q76twCs7OWuXTsrK0V2ZrhxUkKm9NS40tjJeIkixwdZsdrtbkvTM+7XagiksYUyYStQrXgT9qnxr62SrUb5obWwD6hsDcAEAXpfjp6wZ8nSSX3HRKZ2RJnGRDGXjoNaLTYhVEo9W++qlS700rVqzgPra+PnOr3toy2osI2EkRQ328EhQSYlelbnVenAo1MQNRRSuRsSStvEE8rz35/Zz86GBX6Xz8iJwY2Q1Zmfl5SeqpeVrNxBSVLNPhpXCjwwmgy5YRQqGeEqP0FJVXPbtNc+k7be7OszxbvUng9pfeO++GhQVpyc+XQwUKUQMLJVgPZypB4kR6nNL1+baSUbNXFqE+Gqgdv7vsmds/gorVgy1O9zmB/7ZibGJdcdUYKNITr85OXm5ze0APgCuFzclI8iz87qBqQVGR7yaRCtdzolBIcZuoAgNyY9WTRvSLvbtCb//u97j8F/wRtuNFehrtcnbdnVdPGXtJ/691eqvI4fWGokAhsNCvy6TEqwmLybU86eUv7wCtRETXpI/cP/Fvqf2Tfmw0WPzlkbECxMtx7OfUl5ZP0b10V5XF5kphe/C9obJED0yLI+atKkp9d8MfNcBPIlw3cI4cB0G4RU87C1CWCLto0oiB1jfurbskO3nl6UYDz0lRIBTiIttOzONh6Ula+09b9uW2EdfXIQ5D8nvwRVk/NjRbvP6SBCmWpZM0chMi7vQBSZoYsTC18yhAmeyJl4mRAyNcluoXqEUjVPKot64rrN46e/LFbc8aLYfSOeWhIMimXT1FYF8es7f8hb8vu2d07h/QAxVvtrsYPLR2RCyStf3iNaTJ5VwkmvsvxfQ1B0+0XdMXQYEKWsHJ41WNFOFnEwy4kqgBSVry0ZV7UEdXoE3SZrYFJc5avfEyEX/xgRODxQKeMZQ9ItBIwklhT1JI0ATyq0xBRZEsrdNRl2cnHtww6/qJoK2PGOgD9ASBuc43L00amsa8O9uKUeCO6mYrzeV4hZCkDp0aqEgby0pQmz8rKk4d8vbKh8CZVevrY0kbF9y5o6zRJESD6ecyjFYpI4tLKu5etONQPfogTS7Od/jprCOXCMHnx09W7TpccX2iJvjWeijxgKGZJbct+k2Sm5nAcg1lsHObypAYTqLtda7IiFvT+PyMR0Bbp17Qy4gmgdtNn+NP3PzG/DEFp4/XG8VeClXTh8Si0KplstCqdXhf5D/2acycX7bVgTOr1ncPeP1b59AEcQU6IcCDYAyJ7xzy6dr/gLaVkyqXD3VQ5y44GKmlrpSmuab+sn0PTVG7aW6D0MCAlGRykjQPDxuk1mCzP+DHa+WVIm7vqHMnBokDXo3R7uXxwPuVz96JdkpFhQC9SuRoEZhbtR9OuFjten9Og0zEe/K0zkDxWiv1gyo0yM2oFAmw1Fhl7fO/HozPf2fFC+DsVesD9q/JI3L6J6sWNbU4/O6TAOPrdP9kLR03//MRoINNenGKNt+feWR1ehyLWyswyDeLjl6bkxKH0V3tEQG50CnoF39q/KiD6E/F44v7sRi7QSMRoP3az5lBKHTbZHNQUj5+f8Mr01Hr/nC3GeoWuktgRDxuELfPmTR39rVXNJ2ua451wPgZFoqsbS3jZ3JSYsiTeutc6ROL017dvEcPzl61PnDs84Gr84+X1uhpf9vGIc9WWqKa+HLDoXzQwdhHEPOJNH8zzerx+PKp6Dc2HbDsLK1+V4qy0LsAvDdeZ7bGlD5+81vo77SXvhlPseTCZIWE9CeXkd6ht7kYl4O+yvrWzCPgTDfdHkd3CMyZPwsKCviWN2aeyo5Vv1de14wUnpBkLVq1GoUES5OJy19cu0ExatF/PwBnnPad2R33efMr9x46VW/AUP/Hcy4IJ4tGJCRP1xpembF6RzHo0Mw7Lw/w5WKB5pxToOyQYlhz+xXgfUZ9vGpecrzaRQfZI8Lp8VKZSerHP75hdAr8k5/wwtIFh+oN1w5I0ZKolVLn41HVD/RGMXpTy2Djm/dXgV4icrcI/MbkEfEv3DfCXm+wZJocbibEAm2O7Q5I1pLbyuvuEj/7RfbCdWWokxknX4H/Z6TqHpvyAgwD5rMBwjCQWCwh4JcOfnfFs+DsZtvsCFVevL9JhxLTt59uqOnwEbo/9v2+kqnxSkmX3eURhyqrN9L3XTnoKGjNohCMXvTL+jfXHMjIy4gnoXZwrtkFnwF62liD2ZbMLprj20izR2Py3SEw8+jV+YeLKxopnKuCCG3VxsrFuFohOTz7y92SKUvXo4YlPjkZaH8i9oe7xhWoUuIWmALIXbhi6JwEFb5ofRnqGH8Wa0boJ1X3d7rPrd1F7l2pRFTR+Z63fblpDU3gp5kgQVzUP6TJaFGWPH0rYtXoBvjTv+2uvvnjLYIUjdSMt/ZLPJsboQboNIOXVDXL2I8eck2YkEWC0HeFCxvdksFms53PC2HVcjVlcIUNTNUS20423KD959ICqNj4bJauHPME9FmT0y7L2X+6Tk/74xBIsUmPVROb/qgcDt2D/tg7EAq9BS7vudaPQkiCow2minMvCfAf1h4tTE/UoF1HumTVNq+X6hejevyDaSNTfa+7oriYkc5fopFLRQflQj7ub+MSNDlKqnXE2uvGO2EY0bfNbdTN1ogviPyiSgFfEuw45HBIUctxCQ/fNuuL3YIbvvxtNTizyrpaIdz+RB9Nv6ISDgTFI/y29GWlPB7Z3GL99zWfr0N7JPpNOB+emjAG9cY45wY8EtRbWqr83XzOtn01uuqmr2Fgv0sWihSoU40G5oHhQ5BWzXR4N17cM18UYHzyB8i1CLTbSudzW4ncTH8+dZTh2xsL00CYbR1DQcQXu0poE/JipSTFBNhxBQUH4KqFGjLzw6FTY1Je+qYQrlrf4AcL53D7E+leu/+/dTp9IsGV8p8LZM6oY6SVGS9+Oxuc6Qp/DgbA4Lq/gDpyXMVKpDV+TuEcKunvrrwzK1blRKYX6OphoWLZaLZoyh6/5U1wZvcYzuaNf+aLW8p1lvmpsQqePw0btaI43miipl2VW/HDjIm+LXmjRuSIL/TmjhMtv/y69/KBKbHtREYlHdC5DxKVUpCeoCZ4fGLVS8Y40d3fFW0Doa1aBE7Z2v/IDbeTtPcGL9Ss/ClIFAwBonvPXroTDQo3IfxdbFpenlQiFsb7+04mFIC1J6v0wD84Qi3bVzw6LUZBsEE8XA43RSUlqp74bEJhcoePOZv3sg9/erOmUndtdrzKr4aNdoUrrW6mplycfvT7u8aNBlH0X3dnpuA3rty+593N+/P6x8dQMDR5rNro/OFArf65J9fuvOm1Tfv6pb24/EYYyvJl+IW0xwL6ee26kZkXZSYub7Q6ucbinQ9CMi1ZpSBXHym/atnRo44uro31jyOyHQG2kUVlc3JC2mVuz/RlRfv1DvtqfpDO4Cg3u6zBwNx9TR6yc30uVQTOdz4QatgfbS7ul5cSjwIbrS7ODkAZKKW1zdRNQ9K3Hpt3+xQQJf91dzW3QBn1kVbUcTFN9oN/0CW1ejZAlzsWBroxHsusSHzl25tBkNKNZbePnX9VVuLrLe5ziZwqFXveeO4L0YKuVydnctEfzXGVVDdhwVKBhHwSeB3Um1nvfD8fnB0qbB8r/av37GYpehh0fpzTXwTJ6iSNlAfDmg/AKNinoK1uG0SIaG2r0xlsp39DAbc/keXN+4tP1hmwQC0MkdyNU0ub2ogbdFPHixLU19o9/tUEC8tYFwSP1XInf7WjeFy6WkEGY9VOD0WlJCufbHOAdER7sCTmn0svb7DYHsuIU/I6b3OANt1qMNo8crHwE7SdD+ima/N8qeLnNmis+ucdn9ptzlyA+S/Wgk4CKgc6SOat2erLfQo6s1O1ikF0AHMW6gwmECKgHlFkY8FWFjBBWfWpehMz88o8n1bdmTicB2vIOyvf+3TrHwMGJsbgrcVpWMfWR/x6cwuVpJY//9Pd4+8G3eg7fT4QmMvM2Hj/DVer5cJZFrfX7/5ESO6maOTktpK6mz7eXGoAwWU6dnVBpkIu4Mf4owhqBrO3qkkHQgNHqIeW7xo3ICmODba5CEocrDdZYsrmte/i1vl9uM/mrtpxCpv7L0KpkBxQinh4xw3F0DY+DcYWkKWR3wW6gfOBwMS8wuyYsYNTN9YYrF48ADvikQRhdrnXj/nkv/8Foe0/xF6mkQ5ocfrPv0IeT7VQUAFCBwUdGN41h8tuSlBIg+472Mqq1U9+cv3YpACHtO8ap/3nksuaHd6nMmJUZMfJg9yyOQnqoYWFhRcsi+bclG9PGlNVWqPzm5mBgOzHDLWkJW3BsmtBGPsP5cZoxtkCtBdEnXrKjJZKEB7w65f+tsrLMgeDNYxv9VUbmHvH5CBftT9W7QOnLQ9687s3lu4syR2YGtuWdMCxbMbq9ta01QFHhL4kMEfcxldm7CrXW0Wk/8wMbpOLAWmx5Ftbj4e9/9DghJhxgXb5FvAJUN4YNoE5YsxZs2lk/yQNTgVh1cgB0mC2qMuf/vtrwD+r9oH7bs7P205gDy7ClSrpkYxYJZ7TP4l4ZuUR3ybSEaGvCMxFiI7Pn/osSYHL6QAdWuCn3n5aBfnjnlPXzF+1A6XehJXQnKqS5AUqCaFhpCFNrQiHRftArdhV69pRWntdokoSVKt2QFadFCN9yo9W3RntLDvuqSWXPLBya/oDX2yKg94/CnQjK7PPVvC6W668LC1B+1KT3X+ECL6RN0Ep5unM1N9v+Wr9JhCa3PUBu25wqkohEqgCHaCWisHasrJGEBmwkR//stbi8PxKtlZidJHViJHljSbm75dn7wWhEYqbxEt2llR9uvNoU9tnEWd79gWBOQXl2tFD9lbVos2W/WdmJMglPJuLeiz91f+gzSnD3eSCHZKkGWAPUsEg48kibUbW6qt+afmkjHi1o8sUH9DKqmU8XD1t2rRIWG23Unl7m8CcP1q3cPr28hroqfITIULhv0S5lGxqsb+V/OKy90CEmzrmqlXjoTco4PcURbNlOlt3ShA5zvPJ1sO5/eLO1n79gcYw/qFDm4NG36KN3iYw/cs9102GNugImvUrdxmlSEAaDdavs1///knQFjIEESA/UTPOSQU+1c2wzqLKym538H7wp53QAtA/q5KKyK6Kfr2Qm9wRE6sGvYxeZ9HNNusUGHnxd29GCCkvkorXZb77450gch8sZ78kqqQDuyqy5vFxtHq7W8nA9Ri96P2VryhI8iTdVbsk+E0TKUgGvYxeJ/AVGUmJLm+nlQUpISRJXCaX7FY+/imqBOiOg529aUi/WDmfrwx0AMqk+aNGH61moJyv+JnVx/MHpmgDbqFrg9wkXy4YBHoZvU7gpFhVPwEPB+1btLMA9XwCYqmgVD3/s+EgRB9zVxgYLy9wdFFBiJaZmEfWguiBem/XLtfXO0vGIXcq6Kgtt7IRVquWg42StKWgl0t2e5vApGLeJ/2qTI4FOUkagk/iIC1OiWnEghPap5cOBFHarfOqjJTJRkdgBYsHQzbNNk8liC6wO7/dvLHZ4fo8Raug+8WqgEYiBJlxKhgZI/74/Pc/RqxYsQLNum4XuIX1UKD30b6X8NwHb/hw5eHqxe9uP4SC5FEhLkLlM7efcNNMdqCkSKWID5YfOvn0Y7/seR1EF75GZNjkQRmx43NSh5bVN+94b9dxJA7aNxYBvYi+7NHhs2391bxGDOSY3zwpx1XWZA5oc8qFfLDuRNWt93y37XvQMzinAQvo5ZXrQ1+2ADyr7VCUgF1KWHNdXrpLhwI0acD6k/VVoOfABvm713C+BPyjBTZewItrC/AHHFSk92il4lBjwRc0/mwExh9fu2cjQRAmlg1czI3YVkWl2Qz+H+DPRmCutcPKI2XzFSKh/5wu6OfGxQKQpNXawP8D/NkIjICdXr5lSXxiDMW0Vgh2ZNVMnExM7j/V+Mzi6O/Kdl7iz0hgZgEk8s3/2SVPi1ProIcMg4SmUBd2FKRvdrqXDvvgx1dB3yqYf6Gb8BWmg4oXbl9peWuWddXfrnwY7XnY9j0f/IU/BTrmePkcDX1p+/+Fv/AX/kIY+D935gjnRm3Q5wAAAABJRU5ErkJggg==",Xc="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAADAAAAAwCAYAAABXAvmHAAAF80lEQVRo3t2aT0wUVxzHv2/+7NZSWFd3SW1ql6BBuHChxZSmloQYgYsnD/bghcSLJ4LhoMcejMZIYoIntQkHL00kMR4aFTBAk5pNw6VpCQfJ1qiEP5ZlYXd258379sDshmUFlmWApS95h52dN/P5zvv93m/m93uCJNY2IYQAoAMIAmgC8AOAbwHUAwi5/+1mUwDmAEwBGAPwG4AogH8BOFwPTDLXXbgAgEYAzwCkANgAHPfC3KOu3HvaLsOQyxQAoOcxr4E3AYQB9AB4716AZdIdl6nHZTTzBLhPPgzgJwDpMgJf39MuYzg7EwAg3KnpKXP4tSJ6XGYBAIZrX+8PAHy2v3eZDbjTMVRmNl+MTzxz2dHpenp5wAlBYX5KrSJM4a+i0M2Nzk0BaDcAfJedin1vQoP22eeo7OiDUd0AtTyDxK+9kHN/A07G5c41A0CrADDqitD2mR7CX4nDPw7C/KoFQvcDVJALU1gc6IQT/wegWh/wxjQAdVlv3l9+AT1YC/OLryF0ExAC0HToh2tgftm8+nu9YqDecB1BFH8fURDJt8f58VsRAsL8BNC0NTgEqEBprbOenICQUazpCCGg6zp8Pl/umOM4sG0bSqmix5umWSBCSglbKheSOXjKDDLTL2HHxl2LKWh60c5rGAZOnTqFmzdvwjBWhy0uLuLKlSuYn5/fEj4YDKKrqwttbW15AtLpNJ4+fYqHD3+GWpmF9ecvEJoJUsGZ/QupiYdQ1iKwyUwXtbz5fD6eO3eOlmVRSkkpJWdmZhiJRDYdJ4RgIBDgtWvXuLS0lBsrpWQymeTY2BhDoRA1TVtdQnUfheGnMPyEbhJC24qtOAF+v5/t7e20bZvZNjs7y5qamg3HaJrGqqoq3r59m4lEgkopkqRSiul0ms+fP2dDQwNN09xJ7NgdAbquMxgM8s6dO0wmkwXw4+PjPHnyJA3D2Gnw815A9snfunWLmUymAP7Vq1cMBoPUdd2L6O2tACEEq6qq2NfXlwdPMmc2kUhk1ea9ef3wToAQgkePHmVfX1+e2ZCkZVkcHh5mXV2dV0/eWwFCCIZCIfb393NlZSUPPpVKcWhoiMeOHfPC5r0XoGkaA4EA7927lwevlKJlWXz8+DGPHz++G/A7EzA3N8cTJ07k4FOpVAH8kydPGIlEvDYbbwQsLCywqamJ/f39BQ6byWQ4OjrKcDjspcN6KyCdTnNiYqIAniSTySQ7Ojro8/kohChPAUopSikL4EnmXjV6e3t55MiR3ZyF0gVs1RzH4fLyMh89esT6+nr6fL7yFSClZCKRYCqVouM4ef9ZlsXJyUm2trayoqLCa5PamQClFG3b5tTUFM+fP8/u7m6+e/eu4DwpJT98+MAbN24wFArRMAyvhOxMgG3bjMViPH36NE3TpN/v55kzZxiNRmnbdp5/ZJfWkZERNjY2euXgpQuQUvL169esra3NrfNCCBqGwerqaj548IDpdLpARHY2urq6WFlZudMYUbqAeDzOzs7OgggrhKCu6wwEArx06RJjsdhHTSqRSDAajfLu3btsaGjYn0hcW1u76dfYoUOH2NLSwuHh4YIXvKz/xONxXrhwoSQBO8oFkdz0g54kUqkUotEoLl68iIGBASwtLeXGCCFgGAZ8Ph/8fn9JDHuSzLJtG3Nzc7h69SouX76MN2/eIJPJFJXN8FRA9oln+5riyNZ1I6WwvLyMwcFBtLW14f79+4jFYrm0zHbzS2vzi04xdS/HcfD27Vu8ePECur56ejweRyKR2PZsTE9Po7u7G9evX0dzczPOnj2L6enpkuppAsAMgOqtsnNr7TWb15FSwrZtOI5TQiZRQNM06LoOTdOglEImk9mWQQCYNQBMFpNeJAnbtmHbtid+QRKO45Qkfo2AKQ3A7xvl7cq85bLTLwHIAyhAujVkhN1yzUErMQ1lS0wHusinuwcst7fuwVaCnbaMWyseAWAd/EL3/2KrwQabPYbKaLPHs402e4gtttt841Ywv3eLgeE9eAF0AMy7AfZ3d5n/Y6PtNv8Bp+yd9NWMHOkAAAAASUVORK5CYII=",ei={claude:(a,t)=>a("svg",{width:t,height:t,viewBox:"0 0 32 32",xmlns:"http://www.w3.org/2000/svg","aria-hidden":"true",focusable:"false",style:{display:"block",flexShrink:0}},a("image",{href:Qc,width:32,height:32})),openai:(a,t)=>a("svg",{width:t,height:t,fill:"currentColor",viewBox:"176 176 364 364",xmlns:"http://www.w3.org/2000/svg","aria-hidden":"true",focusable:"false",style:{display:"block",flexShrink:0}},a("path",{d:"M508.749 317.399C516.777 287.314 508.991 253.884 485.389 230.282C461.788 206.681 428.36 198.895 398.273 206.923C376.231 184.928 343.39 174.956 311.148 183.596C278.906 192.234 255.45 217.292 247.36 247.361C217.291 255.451 192.233 278.91 183.595 311.149C174.957 343.391 184.927 376.232 206.924 398.274C198.896 428.359 206.683 461.789 230.284 485.391C253.885 508.992 287.313 516.779 317.401 508.75C339.442 530.745 372.286 540.717 404.525 532.079C436.767 523.441 460.223 498.384 468.313 468.315C498.383 460.224 523.44 436.766 532.078 404.526C540.716 372.285 530.747 339.443 508.749 317.402V317.399ZM470.899 244.776C486.892 260.77 493.488 282.601 490.687 303.412L415.577 260.046C412.411 258.218 408.509 258.218 405.345 260.046L317.401 310.82V277.526C317.401 275.191 318.652 273.005 320.676 271.837L387.644 233.174C414.178 218.353 448.346 222.223 470.901 244.776H470.899ZM357.837 311.144L398.275 334.491V381.185L357.837 404.532L317.398 381.185V334.491L357.837 311.144ZM264.776 269.693C265.207 239.305 285.644 211.649 316.453 203.393C338.3 197.54 360.505 202.744 377.127 215.573L302.014 258.937C298.848 260.764 296.898 264.144 296.898 267.798V369.346L268.065 352.699C266.043 351.531 264.776 349.353 264.776 347.017V269.691V269.693ZM203.391 316.454C209.244 294.608 224.854 277.978 244.276 269.999V356.73C244.276 360.384 246.226 363.763 249.392 365.591L337.337 416.365L308.503 433.013C306.481 434.181 303.961 434.188 301.939 433.02L234.971 394.357C208.868 378.789 195.138 347.261 203.391 316.454ZM244.775 470.9C228.781 454.906 222.186 433.075 224.986 412.264L300.096 455.63C303.263 457.457 307.164 457.457 310.328 455.63L398.273 404.856V438.149C398.273 440.485 397.022 442.671 394.997 443.839L328.029 482.502C301.495 497.322 267.327 493.452 244.772 470.9H244.775ZM450.897 445.982C450.466 476.371 430.029 504.027 399.22 512.283C377.373 518.136 355.168 512.932 338.547 500.102L413.659 456.738C416.826 454.911 418.775 451.532 418.775 447.877V346.329L447.609 362.977C449.631 364.145 450.897 366.323 450.897 368.659V445.985V445.982ZM512.282 399.221C506.429 421.068 490.819 437.697 471.397 445.676V358.946C471.397 355.292 469.448 351.912 466.281 350.085L378.336 299.311L407.17 282.663C409.192 281.495 411.712 281.487 413.734 282.655L480.702 321.318C506.805 336.887 520.536 368.415 512.282 399.221Z"})),deepseek:(a,t)=>a("svg",{width:t,height:t,viewBox:"0 0 30 30",xmlns:"http://www.w3.org/2000/svg","aria-hidden":"true",focusable:"false",style:{display:"block",flexShrink:0}},a("path",{fill:`${Tt}4D6BFE`,d:"M27.501 8.46875C27.249 8.3457 27.1406 8.58008 26.9932 8.69922C26.9434 8.73828 26.9004 8.78906 26.8584 8.83398C26.4902 9.22852 26.0605 9.48633 25.5 9.45508C24.6787 9.41016 23.9785 9.66797 23.3594 10.2969C23.2275 9.52148 22.79 9.05859 22.125 8.76172C21.7764 8.60742 21.4238 8.45312 21.1807 8.11719C21.0098 7.87891 20.9639 7.61328 20.8779 7.35156C20.8242 7.19336 20.7695 7.03125 20.5879 7.00391C20.3906 6.97266 20.3135 7.13867 20.2363 7.27734C19.9258 7.84375 19.8066 8.46875 19.8174 9.10156C19.8447 10.5234 20.4453 11.6562 21.6367 12.4629C21.7725 12.5547 21.8076 12.6484 21.7646 12.7832C21.6836 13.0605 21.5869 13.3301 21.501 13.6074C21.4473 13.7852 21.3662 13.8242 21.1768 13.7461C20.5225 13.4727 19.957 13.0684 19.458 12.5781C18.6104 11.7578 17.8438 10.8516 16.8877 10.1426C16.6631 9.97656 16.4395 9.82227 16.207 9.67578C15.2314 8.72656 16.335 7.94727 16.5898 7.85547C16.8574 7.75977 16.6826 7.42773 15.8193 7.43164C14.957 7.43555 14.167 7.72461 13.1611 8.10938C13.0137 8.16797 12.8594 8.21094 12.7002 8.24414C11.7871 8.07227 10.8389 8.0332 9.84766 8.14453C7.98242 8.35352 6.49219 9.23633 5.39648 10.7441C4.08105 12.5547 3.77148 14.6133 4.15039 16.7617C4.54883 19.0234 5.70215 20.8984 7.47559 22.3633C9.31348 23.8809 11.4307 24.625 13.8457 24.4824C15.3125 24.3984 16.9463 24.2012 18.7881 22.6406C19.2529 22.8711 19.7402 22.9629 20.5498 23.0332C21.1729 23.0918 21.7725 23.002 22.2373 22.9062C22.9648 22.752 22.9141 22.0781 22.6514 21.9531C20.5186 20.959 20.9863 21.3633 20.5605 21.0371C21.6445 19.752 23.2783 18.418 23.917 14.0977C23.9668 13.7539 23.9238 13.5391 23.917 13.2598C23.9131 13.0918 23.9512 13.0254 24.1445 13.0059C24.6787 12.9453 25.1973 12.7988 25.6738 12.5352C27.0557 11.7793 27.6123 10.5391 27.7441 9.05078C27.7637 8.82422 27.7402 8.58789 27.501 8.46875ZM15.46 21.8613C13.3926 20.2344 12.3906 19.6992 11.9766 19.7227C11.5898 19.7441 11.6592 20.1875 11.7441 20.4766C11.833 20.7617 11.9492 20.959 12.1123 21.209C12.2246 21.375 12.3018 21.623 12 21.8066C11.334 22.2207 10.1768 21.668 10.1221 21.6406C8.77539 20.8477 7.64941 19.7988 6.85547 18.3652C6.08984 16.9844 5.64453 15.5039 5.57129 13.9238C5.55176 13.541 5.66406 13.4062 6.04297 13.3379C6.54199 13.2461 7.05762 13.2266 7.55664 13.2988C9.66602 13.6074 11.4619 14.5527 12.9668 16.0469C13.8262 16.9004 14.4766 17.918 15.1465 18.9121C15.8584 19.9688 16.625 20.9746 17.6006 21.7988C17.9443 22.0879 18.2197 22.3086 18.4824 22.4707C17.6895 22.5586 16.3652 22.5781 15.46 21.8613ZM16.4502 15.4805C16.4502 15.3105 16.5859 15.1758 16.7568 15.1758C16.7949 15.1758 16.8301 15.1836 16.8613 15.1953C16.9033 15.2109 16.9424 15.2344 16.9727 15.2695C17.0273 15.3223 17.0586 15.4004 17.0586 15.4805C17.0586 15.6504 16.9229 15.7852 16.7529 15.7852C16.582 15.7852 16.4502 15.6504 16.4502 15.4805ZM19.5273 17.0625C19.3301 17.1426 19.1328 17.2129 18.9434 17.2207C18.6494 17.2344 18.3281 17.1152 18.1533 16.9688C17.8828 16.7422 17.6895 16.6152 17.6074 16.2168C17.5732 16.0469 17.5928 15.7852 17.623 15.6348C17.6934 15.3105 17.6152 15.1035 17.3877 14.9141C17.2012 14.7598 16.9658 14.7188 16.7061 14.7188C16.6094 14.7188 16.5205 14.6758 16.4541 14.6406C16.3457 14.5859 16.2568 14.4512 16.3418 14.2852C16.3691 14.2324 16.501 14.1016 16.5322 14.0781C16.8838 13.877 17.29 13.9434 17.666 14.0938C18.0146 14.2363 18.2773 14.498 18.6562 14.8672C19.0439 15.3145 19.1133 15.4395 19.334 15.7734C19.5078 16.0371 19.667 16.3066 19.7754 16.6152C19.8408 16.8066 19.7559 16.9648 19.5273 17.0625Z"})),grok:(a,t)=>a("svg",{width:t,height:t,viewBox:"0 0 34 34",xmlns:"http://www.w3.org/2000/svg","aria-hidden":"true",focusable:"false",style:{display:"block",flexShrink:0}},a("path",{fill:"currentColor",d:"M13.2371 21.0407L24.3186 12.8506C24.8619 12.4491 25.6384 12.6057 25.8973 13.2294C27.2597 16.5185 26.651 20.4712 23.9403 23.1851C21.2297 25.8989 17.4581 26.4941 14.0108 25.1386L10.2449 26.8843C15.6463 30.5806 22.2053 29.6665 26.304 25.5601C29.5551 22.3051 30.562 17.8683 29.6205 13.8673L29.629 13.8758C28.2637 7.99809 29.9647 5.64871 33.449 0.844576C33.5314 0.730667 33.6139 0.616757 33.6964 0.5L29.1113 5.09055V5.07631L13.2343 21.0436"}),a("path",{fill:"currentColor",d:"M10.9503 23.0313C7.07343 19.3235 7.74185 13.5853 11.0498 10.2763C13.4959 7.82722 17.5036 6.82767 21.0021 8.2971L24.7595 6.55998C24.0826 6.07017 23.215 5.54334 22.2195 5.17313C17.7198 3.31926 12.3326 4.24192 8.67479 7.90126C5.15635 11.4239 4.0499 16.8403 5.94992 21.4622C7.36924 24.9165 5.04257 27.3598 2.69884 29.826C1.86829 30.7002 1.0349 31.5745 0.36364 32.5L10.9474 23.0341"})),glm:(a,t)=>a("svg",{width:t,height:t,viewBox:"0 0 30 30",xmlns:"http://www.w3.org/2000/svg","aria-hidden":"true",focusable:"false",style:{display:"block",flexShrink:0}},a("path",{fill:`${Tt}2D2D2D`,stroke:`${Tt}FFF`,strokeWidth:"0.6317",strokeMiterlimit:"10",d:"M24.51,28.51H5.49c-2.21,0-4-1.79-4-4V5.49c0-2.21,1.79-4,4-4h19.03c2.21,0,4,1.79,4,4v19.03   C28.51,26.72,26.72,28.51,24.51,28.51z"}),a("path",{fill:`${Tt}FFF`,d:"M15.47,7.1l-1.3,1.85c-0.2,0.29-0.54,0.47-0.9,0.47h-7.1V7.09C6.16,7.1,15.47,7.1,15.47,7.1z"}),a("polygon",{fill:`${Tt}FFF`,points:"24.3,7.1 13.14,22.91 5.7,22.91 16.86,7.1"}),a("path",{fill:`${Tt}FFF`,d:"M14.53,22.91l1.31-1.86c0.2-0.29,0.54-0.47,0.9-0.47h7.09v2.33H14.53z"})),kimi:(a,t)=>a("svg",{width:t,height:t,viewBox:"0 0 48 48",xmlns:"http://www.w3.org/2000/svg","aria-hidden":"true",focusable:"false",style:{display:"block",flexShrink:0}},a("image",{href:Xc,width:48,height:48})),goose:(a,t)=>a("svg",{width:t,height:t,fill:"currentColor",viewBox:"0 0 45 45",xmlns:"http://www.w3.org/2000/svg","aria-hidden":"true",focusable:"false",style:{display:"block",flexShrink:0}},a("path",{d:"M43.2098 39.2492L39.8118 36.4522C37.9646 34.9318 36.3923 33.1051 35.1631 31.0529C33.4647 28.2172 31.1178 25.8243 28.3164 24.071L26.9482 23.2744C26.4794 22.9485 26.1525 22.4405 26.106 21.8675C26.0762 21.4981 26.1647 21.1678 26.3712 20.8771C27.0837 19.873 30.9617 15.6995 31.6365 15.1411C32.5056 14.4228 33.4739 13.8253 34.3724 13.1412C34.5001 13.0438 34.6283 12.9469 34.7545 12.8481C34.7589 12.8437 34.7653 12.8403 34.7692 12.8363C35.0574 12.6088 35.3295 12.3671 35.5458 12.0803C36.5993 10.8604 36.5783 9.82938 36.5783 9.82938C36.5783 9.82938 36.5793 9.8284 36.5798 9.82791C36.4677 9.5534 36.0645 8.69902 35.2449 8.29825C35.9696 8.28406 36.7872 8.55564 37.1582 8.91873C37.6039 8.21947 37.8922 7.76585 38.3404 7.00347C38.4471 6.82241 38.5038 6.48771 38.2998 6.30029C38.2998 6.30029 38.2988 6.30029 38.2978 6.30029C38.2978 6.30029 38.2978 6.29931 38.2978 6.29833C38.2939 6.29442 38.289 6.29148 38.2851 6.28757C38.2812 6.28365 38.2787 6.27925 38.2743 6.27485C38.2743 6.27485 38.2734 6.27485 38.2724 6.27485C38.2724 6.27485 38.2724 6.27387 38.2724 6.27289C38.2641 6.26457 38.2548 6.25821 38.246 6.25038C38.2406 6.245 38.2362 6.23864 38.2313 6.23276C38.2254 6.22787 38.219 6.22347 38.2137 6.21808C38.2053 6.20977 38.2 6.19949 38.1911 6.19166C38.1911 6.19166 38.1897 6.19117 38.1892 6.19166C38.1892 6.19166 38.1892 6.19068 38.1892 6.1897C38.1853 6.18579 38.1804 6.18285 38.1765 6.17894C38.1726 6.17502 38.1696 6.17013 38.1657 6.16621C38.1657 6.16621 38.1642 6.16572 38.1637 6.16621C38.1637 6.16621 38.1637 6.16524 38.1637 6.16426C37.9763 5.9602 37.6416 6.01697 37.4606 6.12364C36.4692 6.70693 35.5047 7.33475 34.6351 7.88525C34.6351 7.88525 33.6046 7.86372 32.3842 8.91775C32.097 9.13452 31.8552 9.4066 31.6282 9.69433C31.6238 9.69873 31.6199 9.7046 31.6164 9.70901C31.5171 9.83476 31.4202 9.96297 31.3233 10.0912C30.6387 10.9901 30.0417 11.958 29.3234 12.8271C28.7656 13.5023 24.5915 17.3798 23.5874 18.0923C23.2967 18.2988 22.9669 18.3879 22.597 18.3575C22.0245 18.3115 21.5161 17.9842 21.1902 17.5154L20.3935 16.1472C18.6402 13.3448 16.2474 10.9989 13.4117 9.30041C11.3594 8.0712 9.5332 6.49847 8.01234 4.65172L5.2153 1.25377C5.0773 1.08642 4.81306 1.11382 4.71422 1.30662C4.39615 1.92612 3.78888 3.23411 3.32353 4.99327C3.31227 5.03487 3.32206 5.07891 3.34946 5.11218C3.92786 5.81095 5.26717 7.35089 6.8624 8.65351C6.97348 8.74403 6.88246 8.92313 6.74447 8.88496C5.36846 8.51013 4.03062 7.90825 3.02944 7.39542C2.94772 7.35383 2.84887 7.4057 2.83713 7.49672C2.68152 8.74354 2.64139 10.1127 2.80581 11.5562C2.8107 11.6032 2.84055 11.6438 2.8841 11.6629C4.02572 12.1596 5.85143 12.8804 7.76816 13.3389C7.90713 13.3722 7.90273 13.5723 7.76229 13.5992C6.26982 13.8801 4.70688 13.9427 3.43656 13.9261C3.3475 13.9251 3.28193 14.0093 3.30591 14.0949C3.56085 14.9958 3.90632 15.9118 4.3619 16.8342C4.55029 17.2487 4.75532 17.6553 4.97504 18.0532C5.01271 18.1212 5.08562 18.1618 5.16343 18.1584C6.21207 18.107 7.47946 17.9964 8.75369 17.7713C8.97095 17.7331 9.08741 18.0189 8.90391 18.1417C8.03877 18.7201 7.11588 19.2183 6.25758 19.6283C6.14259 19.6836 6.1054 19.8304 6.18125 19.9327C6.69114 20.6236 7.25191 21.2774 7.86114 21.8866C7.86114 21.8866 10.8608 24.9763 10.9425 25.2185C12.6928 23.4261 15.5701 21.4394 18.7474 19.7047C14.4921 23.1672 12.1198 25.7235 10.9258 27.1758L10.0935 28.3439C9.66091 28.9507 9.2856 29.5951 8.97193 30.2709C7.92231 32.5292 6.19201 37.0966 6.19201 37.0966C6.0594 37.4543 6.16755 37.8072 6.39753 38.0371C6.40292 38.0425 6.4083 38.0479 6.41417 38.0528C6.41955 38.0582 6.42445 38.0641 6.42983 38.0694C6.66031 38.2999 7.01263 38.4076 7.37033 38.275C7.37033 38.275 11.9368 36.5447 14.1961 35.495C14.8719 35.1814 15.5168 34.8056 16.1231 34.3735L17.4095 33.457C18.0907 32.9715 19.0234 33.0489 19.615 33.6405L22.5804 36.6058C23.1896 37.2151 23.8433 37.7758 24.5343 38.2857C24.637 38.3611 24.7833 38.3244 24.8386 38.2094C25.2492 37.3516 25.7473 36.4277 26.3252 35.5631C26.4481 35.3796 26.7343 35.4965 26.6957 35.7133C26.4701 36.988 26.3605 38.2554 26.3086 39.3035C26.3047 39.3809 26.3458 39.4543 26.4138 39.4919C26.8112 39.7121 27.2178 39.9172 27.6327 40.1051C28.5551 40.5606 29.4717 40.9066 30.3721 41.1611C30.4577 41.185 30.5419 41.1195 30.5409 41.0304C30.5237 39.7596 30.5864 38.1967 30.8677 36.7047C30.8942 36.5638 31.0943 36.5593 31.1281 36.6988C31.5861 38.616 32.3069 40.4417 32.8041 41.5829C32.8231 41.6264 32.8633 41.6558 32.9107 41.6612C34.3543 41.8256 35.7234 41.7855 36.9703 41.6298C37.0618 41.6186 37.1136 41.5197 37.0715 41.4375C36.5587 40.4364 35.9568 39.0975 35.582 37.7225C35.5443 37.584 35.7229 37.4935 35.8135 37.6046C37.1161 39.1998 38.656 40.5391 39.3548 41.1175C39.3881 41.1449 39.4326 41.1542 39.4737 41.1434C41.2333 40.6786 42.5413 40.0713 43.1604 39.7528C43.3532 39.6539 43.3806 39.3897 43.2132 39.2517L43.2098 39.2492Z"})),pi:(a,t)=>a("svg",{width:t,height:t,viewBox:"0 0 800 800",xmlns:"http://www.w3.org/2000/svg","aria-hidden":"true",focusable:"false",style:{display:"block",flexShrink:0}},a("rect",{width:800,height:800,rx:120,fill:`${Tt}09090b`}),a("path",{fill:`${Tt}fff`,fillRule:"evenodd",d:"M165.29 165.29 H517.36 V400 H400 V517.36 H282.65 V634.72 H165.29 Z M282.65 282.65 V400 H400 V282.65 Z"}),a("path",{fill:`${Tt}fff`,d:"M517.36 400 H634.72 V634.72 H517.36 Z"})),gemini:(a,t)=>a("svg",{width:t,height:t,fill:"currentColor",fillRule:"evenodd",viewBox:"0 0 24 24",xmlns:"http://www.w3.org/2000/svg","aria-hidden":"true",focusable:"false",style:{display:"block",flexShrink:0}},a("path",{d:"M20.616 10.835a14.147 14.147 0 01-4.45-3.001 14.111 14.111 0 01-3.678-6.452.503.503 0 00-.975 0 14.134 14.134 0 01-3.679 6.452 14.155 14.155 0 01-4.45 3.001c-.65.28-1.318.505-2.002.678a.502.502 0 000 .975c.684.172 1.35.397 2.002.677a14.147 14.147 0 014.45 3.001 14.112 14.112 0 013.679 6.453.502.502 0 00.975 0c.172-.685.397-1.351.677-2.003a14.145 14.145 0 013.001-4.45 14.113 14.113 0 016.453-3.678.503.503 0 000-.975 13.245 13.245 0 01-2.003-.678z"})),google:(a,t)=>a("svg",{width:t,height:t,viewBox:"0 0 24 24",xmlns:"http://www.w3.org/2000/svg","aria-hidden":"true",focusable:"false",style:{display:"block",flexShrink:0}},a("path",{fill:`${Tt}4285F4`,d:"M23 12.245c0-.905-.075-1.565-.236-2.25h-10.54v4.083h6.186c-.124 1.014-.797 2.542-2.294 3.569l-.021.136 3.332 2.53.23.022C21.779 18.417 23 15.593 23 12.245z"}),a("path",{fill:`${Tt}34A853`,d:"M12.225 23c3.03 0 5.574-.978 7.433-2.665l-3.542-2.688c-.948.648-2.22 1.1-3.891 1.1a6.745 6.745 0 01-6.386-4.572l-.132.011-3.465 2.628-.045.124C4.043 20.531 7.835 23 12.225 23z"}),a("path",{fill:`${Tt}FBBC05`,d:"M5.84 14.175A6.65 6.65 0 015.463 12c0-.758.138-1.491.361-2.175l-.006-.147-3.508-2.67-.115.054A10.831 10.831 0 001 12c0 1.772.436 3.447 1.197 4.938l3.642-2.763z"}),a("path",{fill:`${Tt}EB4335`,d:"M12.225 5.253c2.108 0 3.529.892 4.34 1.638l3.167-3.031C17.787 2.088 15.255 1 12.225 1 7.834 1 4.043 3.469 2.197 7.062l3.63 2.763a6.77 6.77 0 016.398-4.572z"})),nvidia:(a,t)=>a("svg",{width:t,height:t,fill:"currentColor",fillRule:"evenodd",viewBox:"0 0 24 24",xmlns:"http://www.w3.org/2000/svg","aria-hidden":"true",focusable:"false",style:{display:"block",flexShrink:0}},a("path",{d:"M10.212 8.976V7.62c.127-.01.256-.017.388-.021 3.596-.117 5.957 3.184 5.957 3.184s-2.548 3.647-5.282 3.647a3.227 3.227 0 01-1.063-.175v-4.109c1.4.174 1.681.812 2.523 2.258l1.873-1.627a4.905 4.905 0 00-3.67-1.846 6.594 6.594 0 00-.729.044m0-4.476v2.025c.13-.01.259-.019.388-.024 5.002-.174 8.261 4.226 8.261 4.226s-3.743 4.69-7.643 4.69c-.338 0-.675-.031-1.007-.092v1.25c.278.038.558.057.838.057 3.629 0 6.253-1.91 8.794-4.169.421.347 2.146 1.193 2.501 1.564-2.416 2.083-8.048 3.763-11.24 3.763-.308 0-.603-.02-.894-.048V19.5H24v-15H10.21zm0 9.756v1.068c-3.356-.616-4.287-4.21-4.287-4.21a7.173 7.173 0 014.287-2.138v1.172h-.005a3.182 3.182 0 00-2.502 1.178s.615 2.276 2.507 2.931m-5.961-3.3c1.436-1.935 3.604-3.148 5.961-3.336V6.523C5.81 6.887 2 10.723 2 10.723s2.158 6.427 8.21 7.015v-1.166C5.77 16 4.25 10.958 4.25 10.958h-.002z"})),mistral:(a,t)=>a("svg",{width:t,height:t,fill:"currentColor",fillRule:"evenodd",viewBox:"0 0 24 24",xmlns:"http://www.w3.org/2000/svg","aria-hidden":"true",focusable:"false",style:{display:"block",flexShrink:0}},a("path",{clipRule:"evenodd",d:"M3.428 3.4h3.429v3.428h3.429v3.429h-.002 3.431V6.828h3.427V3.4h3.43v13.714H24v3.429H13.714v-3.428h-3.428v-3.429h-3.43v3.428h3.43v3.429H0v-3.429h3.428V3.4zm10.286 13.715h3.428v-3.429h-3.427v3.429z"})),llama:(a,t)=>a("svg",{width:t,height:t,fill:"currentColor",fillRule:"evenodd",viewBox:"0 0 24 24",xmlns:"http://www.w3.org/2000/svg","aria-hidden":"true",focusable:"false",style:{display:"block",flexShrink:0}},a("path",{d:"M6.897 4c1.915 0 3.516.932 5.43 3.376l.282-.373c.19-.246.383-.484.58-.71l.313-.35C14.588 4.788 15.792 4 17.225 4c1.273 0 2.469.557 3.491 1.516l.218.213c1.73 1.765 2.917 4.71 3.053 8.026l.011.392.002.25c0 1.501-.28 2.759-.818 3.7l-.14.23-.108.153c-.301.42-.664.758-1.086 1.009l-.265.142-.087.04a3.493 3.493 0 01-.302.118 4.117 4.117 0 01-1.33.208c-.524 0-.996-.067-1.438-.215-.614-.204-1.163-.56-1.726-1.116l-.227-.235c-.753-.812-1.534-1.976-2.493-3.586l-1.43-2.41-.544-.895-1.766 3.13-.343.592C7.597 19.156 6.227 20 4.356 20c-1.21 0-2.205-.42-2.936-1.182l-.168-.184c-.484-.573-.837-1.311-1.043-2.189l-.067-.32a8.69 8.69 0 01-.136-1.288L0 14.468c.002-.745.06-1.49.174-2.23l.1-.573c.298-1.53.828-2.958 1.536-4.157l.209-.34c1.177-1.83 2.789-3.053 4.615-3.16L6.897 4zm-.033 2.615l-.201.01c-.83.083-1.606.673-2.252 1.577l-.138.199-.01.018c-.67 1.017-1.185 2.378-1.456 3.845l-.004.022a12.591 12.591 0 00-.207 2.254l.002.188c.004.18.017.36.04.54l.043.291c.092.503.257.908.486 1.208l.117.137c.303.323.698.492 1.17.492 1.1 0 1.796-.676 3.696-3.641l2.175-3.4.454-.701-.139-.198C9.11 7.3 8.084 6.616 6.864 6.616zm10.196-.552l-.176.007c-.635.048-1.223.359-1.82.933l-.196.198c-.439.462-.887 1.064-1.367 1.807l.266.398c.18.274.362.56.55.858l.293.475 1.396 2.335.695 1.114c.583.926 1.03 1.6 1.408 2.082l.213.262c.282.326.529.54.777.673l.102.05c.227.1.457.138.718.138.176.002.35-.023.518-.073.338-.104.61-.32.813-.637l.095-.163.077-.162c.194-.459.29-1.06.29-1.785l-.006-.449c-.08-2.871-.938-5.372-2.2-6.798l-.176-.189c-.67-.683-1.444-1.074-2.27-1.074z"})),qwen:(a,t)=>a("svg",{width:t,height:t,fill:"currentColor",fillRule:"evenodd",viewBox:"0 0 24 24",xmlns:"http://www.w3.org/2000/svg","aria-hidden":"true",focusable:"false",style:{display:"block",flexShrink:0}},a("path",{d:"M19.713 2.825h-5.907c0-.251-.066-.503-.196-.728L12.819.728A1.46 1.46 0 0 0 11.559 0h-1.58c-.52 0-1 .275-1.26.728l-2.42 4.19a1.45 1.45 0 0 0 0 1.453l.791 1.37c.26.448.74.727 1.26.727h11.36c.52 0 1-.275 1.26-.728l.79-1.37a1.45 1.45 0 0 0 0-1.451l-.79-1.37a1.46 1.46 0 0 0-1.26-.728zM.195 9.905l2.951 5.115a1.46 1.46 0 0 0-.531.531l-.791 1.37a1.45 1.45 0 0 0 0 1.452l.79 1.37c.26.448.74.727 1.26.727h4.84c.52 0 1-.275 1.26-.728l.79-1.37a1.45 1.45 0 0 0 0-1.451L5.086 7.083a1.46 1.46 0 0 0-1.26-.728h-1.58c-.52 0-1 .276-1.26.728l-.79 1.37a1.45 1.45 0 0 0 0 1.452m15.888 13.367 2.951-5.115c.217.125.469.196.728.196h1.582c.52 0 1-.275 1.26-.728l.79-1.37a1.45 1.45 0 0 0 0-1.451l-2.42-4.191a1.46 1.46 0 0 0-1.259-.728h-1.582c-.52 0-1 .276-1.259.728l-5.678 9.838a1.45 1.45 0 0 0 0 1.452l.79 1.37c.26.448.74.727 1.26.727h1.582c.52 0 1-.275 1.26-.728z"})),minimax:(a,t)=>a("svg",{width:t,height:t,fill:"currentColor",fillRule:"evenodd",viewBox:"0 0 24 24",xmlns:"http://www.w3.org/2000/svg","aria-hidden":"true",focusable:"false",style:{display:"block",flexShrink:0}},a("path",{d:"M16.278 2c1.156 0 2.093.927 2.093 2.07v12.501a.74.74 0 00.744.709.74.74 0 00.743-.709V9.099a2.06 2.06 0 012.071-2.049A2.06 2.06 0 0124 9.1v6.561a.649.649 0 01-.652.645.649.649 0 01-.653-.645V9.1a.762.762 0 00-.766-.758.762.762 0 00-.766.758v7.472a2.037 2.037 0 01-2.048 2.026 2.037 2.037 0 01-2.048-2.026v-12.5a.785.785 0 00-.788-.753.785.785 0 00-.789.752l-.001 15.904A2.037 2.037 0 0113.441 22a2.037 2.037 0 01-2.048-2.026V18.04c0-.356.292-.645.652-.645.36 0 .652.289.652.645v1.934c0 .263.142.506.372.638.23.131.514.131.744 0a.734.734 0 00.372-.638V4.07c0-1.143.937-2.07 2.093-2.07zm-5.674 0c1.156 0 2.093.927 2.093 2.07v11.523a.648.648 0 01-.652.645.648.648 0 01-.652-.645V4.07a.785.785 0 00-.789-.78.785.785 0 00-.789.78v14.013a2.06 2.06 0 01-2.07 2.048 2.06 2.06 0 01-2.071-2.048V9.1a.762.762 0 00-.766-.758.762.762 0 00-.766.758v3.8a2.06 2.06 0 01-2.071 2.049A2.06 2.06 0 010 12.9v-1.378c0-.357.292-.646.652-.646.36 0 .653.29.653.646V12.9c0 .418.343.757.766.757s.766-.339.766-.757V9.099a2.06 2.06 0 012.07-2.048 2.06 2.06 0 012.071 2.048v8.984c0 .419.343.758.767.758.423 0 .766-.339.766-.758V4.07c0-1.143.937-2.07 2.093-2.07z"})),antigravity:(a,t)=>a("svg",{width:t,height:t,fill:"currentColor",fillRule:"evenodd",viewBox:"0 0 24 24",xmlns:"http://www.w3.org/2000/svg","aria-hidden":"true",focusable:"false",style:{display:"block",flexShrink:0}},a("path",{d:"M21.751 22.607c1.34 1.005 3.35.335 1.508-1.508C17.73 15.74 18.904 1 12.037 1 5.17 1 6.342 15.74.815 21.1c-2.01 2.009.167 2.511 1.507 1.506 5.192-3.517 4.857-9.714 9.715-9.714 4.857 0 4.522 6.197 9.714 9.715z"}))};function Yc(a,t,e,o){const n=t!=="unknown"?Jc[t]:(o||"M").trim().charAt(0).toUpperCase()||"\u2022";return a("span",{className:"nm-brand-monogram","data-monogram":"true","aria-hidden":"true",style:{display:"inline-flex",alignItems:"center",justifyContent:"center",width:`${e}px`,height:`${e}px`,fontSize:`${Math.max(10,Math.round(e*.68))}px`,fontWeight:600,lineHeight:1,color:"var(--nm-muted, currentColor)",userSelect:"none"}},n)}const Nl=new WeakMap;function Cl(a,t,e){const o=ei[t];if(typeof o!="function")return null;if(typeof a!="function")return o(a,e);let n=Nl.get(a);n||(n=new Map,Nl.set(a,n));const r=`${t}:${e}`;if(n.has(r))return n.get(r);const i=o(a,e);return n.set(r,i),i}function st(a,t){const e=a.createElement,o=t.brand||Pa({model:t.model,platform:t.platform,groupId:t.groupId,groupLabel:t.groupLabel}),n=typeof t.size=="number"&&Number.isFinite(t.size)?t.size:16,r=Math.max(14,Math.min(48,Math.round(n))),i=t.title||Vt[o]||"Modelo",l=t.hostIcons||(t.hostUI?Ya(t.hostUI):null),d=l&&(o==="claude"?l.claude:o==="openai"?l.openai:o==="grok"?l.grok:o==="deepseek"?l.deepseek:o==="glm"?l.glm:o==="kimi"?l.kimi:o==="goose"?l.goose:o==="pi"?l.pi:null),s=ei[o],c=typeof d=="function"?e(d,{size:r}):typeof s=="function"?Cl(e,o,r):Yc(e,o,r,String(t.model||t.groupLabel||i));return e("span",{className:t.className?`nm-brand-logo ${t.className}`:"nm-brand-logo","data-brand":o,"data-host-icon":typeof d=="function"?"true":"false","data-official-artwork":typeof s=="function"?"true":"false",title:i,"aria-label":i,role:"img",style:{display:"inline-flex",alignItems:"center",justifyContent:"center",width:`${r}px`,height:`${r}px`,flexShrink:0,color:"currentColor",verticalAlign:"middle",lineHeight:1}},c)}const hn=`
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
`;function Zc(a,t,e=16){const o=a.createElement,n={viewBox:"0 0 24 24",width:e,height:e,fill:"none",stroke:"currentColor",strokeWidth:1.75,strokeLinecap:"round",strokeLinejoin:"round","aria-hidden":"true",focusable:"false",style:{display:"block",flexShrink:0}};switch(t){case"test":return o("svg",n,o("polyline",{points:"22 12 18 12 15 21 9 3 6 12 2 12"}));case"qualify":return o("svg",n,o("path",{d:"m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275L12 3Z"}));case"auto":return o("svg",n,o("circle",{cx:12,cy:12,r:3}),o("path",{d:"M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.6.78 1 1.51 1H21a2 2 0 1 1 0 4h-.09c-.73 0-1.25.4-1.51 1z"}));case"vip":return o("svg",n,o("path",{d:"M3 18h18l-1.5-9-4.5 4-3-6-3 6-4.5-4L3 18z"}));case"block":return o("svg",n,o("circle",{cx:12,cy:12,r:9}),o("line",{x1:5.6,y1:5.6,x2:18.4,y2:18.4}));case"pin":return o("svg",n,o("line",{x1:12,y1:17,x2:12,y2:22}),o("path",{d:"M5 17h14v-1.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V6h1a2 2 0 0 0 0-4H8a2 2 0 0 0 0 4h1v4.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24Z"}));case"apply":return o("svg",n,o("polyline",{points:"20 6 9 17 4 12"}));case"power":default:return o("svg",n,o("path",{d:"M18.36 6.64a9 9 0 1 1-12.73 0"}),o("line",{x1:12,y1:2,x2:12,y2:12}))}}function pt(a,t){var e,o;const n=a.createElement,r=t["aria-label"],i=t.title||r,l=Zc(a,t.kind,16),d=(e=t.hostUI)==null?void 0:e.IconButton,s=(o=t.hostUI)==null?void 0:o.Tooltip;let c;if(typeof d=="function"){const m=t.destructive?"destructive-quiet":t.active?"tint":"bare";c=n(d,{"aria-label":r,"aria-pressed":t.active!==void 0?t.active?"true":"false":void 0,icon:l,variant:m,size:"xs",shape:"control",disabled:!!(t.disabled||t.busy),title:i,onClick:t.onClick,...t.dataAttrs||{}})}else c=n("button",{type:"button",className:"nm-icon-action","aria-label":r,"aria-pressed":t.active!==void 0?t.active?"true":"false":void 0,"data-active":t.active?"true":"false","data-destructive":t.destructive?"true":void 0,"data-busy":t.busy?"true":void 0,"data-icon-action":t.kind,title:i,disabled:!!(t.disabled||t.busy),onClick:t.onClick,...t.dataAttrs||{}},l);return typeof s=="function"&&i?n(s,{content:i},c):c}function ti(a,t,e){const o=a.createElement;return o("div",{className:"nm-icon-action-group",role:"group","aria-label":t},...e)}const Ml={live:"ao vivo",stale:"desatualizado",error:"erro"};function $o(a){if(a==null)return null;if(a instanceof Date){const t=a.getTime();return Number.isFinite(t)?t:null}if(typeof a=="number")return Number.isFinite(a)?a<1e12?a*1e3:a:null;if(typeof a=="string"&&a.trim()){const t=Date.parse(a);return Number.isFinite(t)?t:null}return null}function yn(a,t=Date.now()){const e=$o(a);if(e===null)return"sem leitura";const o=Math.max(0,Math.floor((t-e)/1e3));if(o<5)return"agora";if(o<60)return`h\xE1 ${o}s`;const n=Math.floor(o/60);if(n<60)return`h\xE1 ${n}m`;const r=Math.floor(n/60);return r<24?`h\xE1 ${r}h`:`h\xE1 ${Math.floor(r/24)}d`}function ai(a,t){var e;const o=a.createElement,n=t.state??"live",r=$o(t.updatedAt),i=(e=t.hostUI)==null?void 0:e.RelativeTime;let l;return typeof i=="function"&&r!==null?l=o(i,{timestamp:r}):l=t.label??yn(t.updatedAt,t.nowMs),o("span",{className:"nm-data-age","data-state":n,"data-source":t.source,title:`${t.source} \xB7 ${Ml[n]}`},o("span",{className:"nm-data-age-dot","aria-hidden":"true"}),o("span",{className:"nm-data-age-state"},Ml[n]),o("span",{"aria-hidden":"true"},"\xB7"),o("span",null,t.source),o("span",{"aria-hidden":"true"},"\xB7"),o("span",{className:"nm-num"},l))}const oi=Object.freeze({packageVersion:"0.0.0-preview.1-89e2d15",contextUiServiceDeclared:!1,existsInBuzzAuthorDesignSystem:["AlertDialog","Avatar","AvatarStack","Button","Checkbox","Dialog","EmptyState","Field","Header","IconButton","InlineChip","Input","Menu","ModalWindowDrag","NavigationItem","PanelHeader","PanelHeaderLabel","Popover","PreferenceRow","PreviewCard","RadioGroup","ScrollEdgeMaterial","Select","ShimmerText","TabDragFeedback","Tabs","Textarea","Toast","Tooltip","TypingDots","ThinkingBadge"],missingFromBuzzAuthorTypes:["ctx.ui (Cordis Context service)","Accordion","SearchField","Switch","SwitchPreferenceRow","SplitButton","Badge","CountBadge","ValueChip","KeyboardShortcut","SettingsGroup","SettingsGroupExpand","LoadingRegion","MessageListRow","IdentityRow","RelativeTime (React component; only relativeTimestamp helper exists)"]});function bn(a){var t;if(!a||typeof a!="object")return null;try{const e=typeof((t=a.reflect)==null?void 0:t.get)=="function"?a.reflect.get("ui"):null;if(e&&typeof e=="object")return e}catch{}return a.ui&&typeof a.ui=="object"?a.ui:null}function ep(a){return a?Object.keys(a).filter(t=>typeof a[t]=="function"):[]}const Al="nexusmind_routing_control_plane_cache_v1",Tl="nexusmind_routing_usage_cache_v1",Ea=80,tp=[{id:"geral",label:"Geral"},{id:"tier1_fast",label:"Tier 1 r\xE1pido"},{id:"tier2_balanced",label:"Tier 2 c\xF3digo"},{id:"tier3_frontier",label:"Tier 3 frontier"},{id:"reasoning",label:"Racioc\xEDnio"},{id:"decision",label:"Decis\xE3o"}],ap=[{id:"balanced",label:"Balanceado"},{id:"speed",label:"Velocidade"},{id:"quality",label:"M\xE1xima qualidade"},{id:"cost",label:"Menor custo"}],op=[25,50];function at(a){const t=String(a||"").trim();if(!t)return"";const e=t.split("/").filter(n=>n.length>0);if(e.length<=1)return t;const o=[];for(const n of e){const r=o[o.length-1];r&&r.toLowerCase()===n.toLowerCase()||o.push(n)}return o.join("/")}function xn(a){const t=String(a||"").trim().replace(/^nexusmind_/i,"");if(!t)return"Provedor";const e=Pa({platform:t,groupId:a});return e!=="unknown"&&Vt[e]?Vt[e]:t.charAt(0).toUpperCase()+t.slice(1)}function np(){var a,t;try{const e=(t=(a=globalThis?.localStorage)==null?void 0:a.getItem)==null?void 0:t.call(a,Al);if(!e)return null;const o=JSON.parse(e);if(o&&o.data&&Array.isArray(o.data.models))return{data:o.data,cachedAt:typeof o.cachedAt=="string"?o.cachedAt:new Date().toISOString()}}catch{}return null}function rp(a,t){var e,o;if(!(!a||!Array.isArray(a.models)))try{(o=(e=globalThis?.localStorage)==null?void 0:e.setItem)==null||o.call(e,Al,JSON.stringify({data:a,cachedAt:t||a.updatedAt||new Date().toISOString()}))}catch{}}function ip(){var a,t;try{const e=(t=(a=globalThis?.localStorage)==null?void 0:a.getItem)==null?void 0:t.call(a,Tl);if(!e)return null;const o=JSON.parse(e);if(o&&typeof o.byModel=="object")return{sampleSize:Number(o.sampleSize||0),byModel:o.byModel,cachedAt:typeof o.cachedAt=="string"?o.cachedAt:new Date().toISOString()}}catch{}return null}function sp(a,t,e){var o,n;try{(n=(o=globalThis?.localStorage)==null?void 0:o.setItem)==null||n.call(o,Tl,JSON.stringify({sampleSize:a,byModel:t,cachedAt:e||new Date().toISOString()}))}catch{}}function Ht(a){return typeof a=="number"&&Number.isFinite(a)?Math.max(0,Math.round(a)):null}function lp(a){if(!a||typeof a!="object")return"0 auto, 0 VIP, 0 bloq.";const t=Ht(a.autoEligibleCount),e=Ht(a.vipCount),o=Ht(a.blockedCount),n=[];return t!==null&&n.push(`${t} auto`),e!==null&&n.push(`${e} VIP`),o!==null&&n.push(`${o} bloq.`),n.length===0?"Sem classifica\xE7\xE3o ainda":n.join(", ")}function Fa(a){return a==null||!Number.isFinite(a)?"\u2014":a>=1e3?`${(a/1e3).toLocaleString("pt-BR",{minimumFractionDigits:1,maximumFractionDigits:1})} s`:`${Math.round(a)} ms`}function Po(a){return a==null||!Number.isFinite(a)||a<0?"\u2014":a.toLocaleString("pt-BR",{minimumFractionDigits:1,maximumFractionDigits:1})}function ni(a,t){return`US$ ${a.toLocaleString("pt-BR",{minimumFractionDigits:t,maximumFractionDigits:t})}`}function Il(a,t){return t!=null&&t.isFree?"Gr\xE1tis":Number.isFinite(a)&&a>0?a<.001?`${ni(a*1e3,2)}/1k`:ni(a,4):typeof t?.estimatedProbeUsd=="number"&&t.estimatedProbeUsd>0?`~${ni(t.estimatedProbeUsd,4)}`:"\u2014"}function Eo(a){return a.avgFirstTokenMs??a.avgDurationMs??a.pingLatencyMs??null}function dp(a,t,e){const o=e==="asc"?1:-1;return[...a].sort((n,r)=>{let i=0;switch(t){case"model":i=at(n.model).localeCompare(at(r.model),"pt-BR");break;case"score":i=(n.score??-1)-(r.score??-1);break;case"latency":{const l=Eo(n),d=Eo(r);if(l===null&&d===null)i=0;else{if(l===null)return 1;if(d===null)return-1;i=l-d}break}case"calls":i=(n.calls??0)-(r.calls??0);break;case"cost":{const l=n.isFree?0:n.avgCostUsd??Number.POSITIVE_INFINITY,d=r.isFree?0:r.avgCostUsd??Number.POSITIVE_INFINITY;i=l-d;break}case"rank":default:i=(n.rank??0)-(r.rank??0);break}return i!==0?i*o:(n.rank??0)-(r.rank??0)})}function up(a,t,e){const o=a.length,n=e===50?50:25,r=Math.max(1,Math.ceil(o/n)),i=Math.max(1,Math.min(r,Math.trunc(t)||1)),l=(i-1)*n,d=a.slice(l,l+n);return{items:d,page:i,totalPages:r,startIdx:o===0?0:l+1,endIdx:l+d.length,total:o}}const zl=`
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
`;function $l(a,t,e,o){const n=a.createElement,r=$o(e),i=t?.RelativeTime;return typeof i=="function"&&r!==null?n(i,{timestamp:r}):yn(e,o)}function Pl(a,t){const e=a.react,o=e.createElement,n=bn(a);return function({models:r,disabledModels:i,modelTests:l,onTestSingleModel:d,onNotify:s,vipPolicy:c,onSetModelAccessMode:m,onQuickProtectVips:p,qualityBench:u,onUpdateQualityBench:g,quarantines:y,initialControlPlane:v,catalogSnapshot:f,hostUI:x,nowMs:S}){var h,C;const b=x!==void 0?x:n,w=e.useMemo(()=>Ya(a),[]),_=S??Date.now(),T=e.useMemo(()=>{if(v)return{data:v,status:"live",fetchedAt:typeof v.updatedAt=="string"?v.updatedAt:new Date(_).toISOString()};const P=np();return P?{data:P.data,status:"stale",fetchedAt:P.cachedAt}:{data:null,status:"loading",fetchedAt:null}},[v]),z=e.useMemo(()=>ip(),[]),[N,E]=e.useState("geral"),[R,A]=e.useState("all"),[I,$]=e.useState(()=>$a()),[k,O]=e.useState(()=>z?.byModel||{}),[F,H]=e.useState(()=>z?.sampleSize||0),[M,L]=e.useState(!1),[V,re]=e.useState(!1),[K,q]=e.useState(null),[oe,U]=e.useState(""),[J,Q]=e.useState(null),[le,be]=e.useState(!1),[j,se]=e.useState(""),[ne,te]=e.useState("rank"),[ue,we]=e.useState("asc"),[ke,Ee]=e.useState(25),[Ke,Oe]=e.useState(1),[G,fe]=e.useState(null),[Pe,Xe]=e.useState(null),[De,D]=e.useState(()=>T.data),[ge,ve]=e.useState(()=>T.status),[he,We]=e.useState(()=>T.fetchedAt),xe=e.useCallback(async()=>{const P=a?.host;if(typeof P?.readFile=="function")for(const ae of["~/.buzz/.scratch/model-control-plane.json","/Users/heltonfraga/.buzz/.scratch/model-control-plane.json"])try{const ee=await P.readFile(ae);if(!ee)continue;const ye=typeof ee=="string"?ee:new TextDecoder("utf-8").decode(ee instanceof Uint8Array?ee:new Uint8Array(ee)),$e=JSON.parse(ye);if($e&&Array.isArray($e.models)){const Se=typeof $e.updatedAt=="string"?$e.updatedAt:new Date().toISOString();D($e),ve("live"),We(Se),rp($e,Se);return}}catch{}},[]);e.useEffect(()=>{v||xe()},[xe,v]);const Fe=P=>{$(ae=>{const ee=P(ae);return Bc(ee),ee})},Ye=e.useMemo(()=>{var P,ae;try{const ee=((ae=(P=a?.agents)==null?void 0:P.snapshot)==null?void 0:ae.call(P))||{},ye=[],$e=new Set;for(const Se of[ee.running,ee.agents])if(Array.isArray(Se))for(const tt of Se)!(tt!=null&&tt.key)||$e.has(tt.key)||($e.add(tt.key),ye.push(tt));return ye.sort((Se,tt)=>String(Se.name||Se.key).localeCompare(String(tt.name||tt.key)))}catch{return[]}},[r.length,J]);e.useEffect(()=>{!oe&&Ye.length>0&&U(Ye[0].key)},[Ye,oe]);const Je=e.useCallback(async()=>{const P=await va(a);(P.sampleSize>0||Object.keys(P.byModel).length>0)&&(O(P.byModel),H(P.sampleSize),sp(P.sampleSize,P.byModel))},[]);e.useEffect(()=>{Je()},[Je]);const X=e.useMemo(()=>ha({catalogModels:r,groups:t,usageByModel:k,usageSampleSize:F,liveProbes:l,disabledModels:i,tier:N,policy:I,vipPolicy:c,qualityBench:u,quarantines:y,controlPlaneModels:Array.isArray(De?.models)?De.models:void 0,controlPlaneTierLadders:De!=null&&De.tierFallbackGroups&&typeof De.tierFallbackGroups=="object"?De.tierFallbackGroups:void 0,catalogSnapshot:f}),[r,k,F,l,i,N,I,c,u,y,De,f]);e.useEffect(()=>{X.models.length!==0&&Zr(a,X)},[X]);const B=e.useMemo(()=>{const P=new Map;let ae=0;for(const ee of X.models){if(ee.isDisabled)continue;ae+=1;const ye=ee.group||"nexusmind_openai",$e=P.get(ye);if($e)$e.count+=1;else{const Se=t[ye],tt=xn(Se?.groupName||ye),ht=Pa({platform:ee.platform||Se?.platformKey,groupId:ye,groupLabel:tt});P.set(ye,{id:ye,label:tt,brand:ht,count:1})}}return{totalActive:ae,providers:Array.from(P.values()).sort((ee,ye)=>ye.count-ee.count||ee.label.localeCompare(ye.label))}},[X.models,t]),[ce,_e]=e.useState({}),me=e.useRef(null);e.useEffect(()=>{me.current=null},[N,R,ne,ue,j,le,I.forceFree]);const Ie=e.useMemo(()=>{const P=j.trim().toLowerCase();return X.models.filter(ae=>{if(ae.isDisabled||R!=="all"&&ae.group!==R||I.forceFree&&!ae.isFree)return!1;const ee=it(ae.model),ye=!!ce[ee];if(le&&!ae.eligibleForAuto&&!ye)return!1;if(P){const $e=at(ae.model).toLowerCase();if(!ae.model.toLowerCase().includes(P)&&!$e.includes(P))return!1}return!0})},[X.models,R,I.forceFree,le,j,ce]),ot=e.useMemo(()=>{const P=dp(Ie,ne,ue);if(ne==="rank"&&Array.isArray(me.current)&&me.current.length>0){const ae=new Map;return me.current.forEach((ee,ye)=>ae.set(ee,ye)),[...P].sort((ee,ye)=>{const $e=ee.canonicalKey||it(ee.model),Se=ye.canonicalKey||it(ye.model),tt=ae.has($e)?ae.get($e):Number.MAX_SAFE_INTEGER,ht=ae.has(Se)?ae.get(Se):Number.MAX_SAFE_INTEGER;return tt!==ht?tt-ht:(ee.rank??0)-(ye.rank??0)})}return P},[Ie,ne,ue]),je=async P=>{ne==="rank"&&!me.current&&(me.current=ot.map(ee=>ee.canonicalKey||it(ee.model)));const ae=it(P.model);_e(ee=>ee[ae]?ee:{...ee,[ae]:!0}),await d(P.model)},Me=e.useMemo(()=>up(ot,Ke,ke),[ot,Ke,ke]);e.useEffect(()=>{Ke>Me.totalPages&&Oe(Me.totalPages)},[Ke,Me.totalPages]);const mt=P=>{me.current=null,ne===P?we(ae=>ae==="asc"?"desc":"asc"):(te(P),we(P==="model"||P==="latency"||P==="cost"||P==="rank"?"asc":"desc")),Oe(1)},Qe=X.bestByTier[N]||null,jt=I.tierPins[N]||null,Bt=P=>{Fe(ae=>{const ee=P.toLowerCase(),ye=ae.autoAssignBlocked.some($e=>$e.toLowerCase()===ee)?ae.autoAssignBlocked.filter($e=>$e.toLowerCase()!==ee):[...ae.autoAssignBlocked,P];return{...ae,autoAssignBlocked:ye}})},_a=P=>{Fe(ae=>{const ee={...ae.tierPins};return ee[N]===P?delete ee[N]:ee[N]=P,{...ae,tierPins:ee}})},Ot=async()=>{const P=Me.items.slice(0,6);if(P.length!==0){L(!0),s({type:"info",text:`Testando sa\xFAde HTTP 200 dos top ${P.length} modelos...`});try{await Promise.all(P.map(ae=>d(ae.model))),await Je(),s({type:"success",text:"Ranking e pol\xEDticas sincronizados com o OrgFy e agentes."})}finally{L(!1)}}},na=async()=>{const P=Me.items.slice(0,8);if(P.length!==0){re(!0),q(`Eval 0/${P.length}`),s({type:"info",text:`Rodando Eval de qualidade e tool-calling nos top ${P.length} modelos...`});try{const ae=P.map(Se=>({model:Se.model,group:t[Se.group]||At(Se.model,t)})),ee=await wo(a,ae,(Se,tt)=>{q(`Eval ${Se}/${tt}`)});g?.(ee),await sr(a,ee),await Je();const ye=P.map(Se=>ee[Se.model]).filter(Boolean),$e=ye.filter(Se=>Se.online&&Se.toolCallOk).length;s({type:"success",text:`Eval conclu\xEDdo: ${$e}/${ye.length} aprovados em tool-calling. Ranking e OrgFy atualizados.`})}catch(ae){s({type:"error",text:`Erro no eval manual: ${ae?.message||ae}`})}finally{re(!1),q(null)}}},ra=async(P,ae)=>{const ee=a?.agents,ye=Ye.find($e=>$e.key===oe);if(!ye||typeof ee?.save!="function"){s({type:"error",text:"Selecione um agente para aplicar o modelo."});return}Q(P);try{const $e={...ye.config&&typeof ye.config=="object"?ye.config:{},model:P,provider:ae};await ee.save(ye.key,{config:$e}),s({type:"success",text:`${ye.name||ye.key} atualizado para ${at(P)}.`})}catch($e){s({type:"error",text:`Falha ao aplicar: ${$e?.message||$e}`})}finally{Q(null)}},dt=De?.summary||null,et=Array.isArray(De?.models)?De.models:[],gt=Array.isArray(De?.providerHealth)?De.providerHealth:[],Da=typeof((h=a?.decisions)==null?void 0:h.decide)=="function",zt=et.filter(P=>P.evalApproved),Ua=zt.length>0?Math.round(zt.reduce((P,ae)=>P+Number(ae.latencyMs||0),0)/zt.length):null,Sa=e.useMemo(()=>{if(et.length>0){const P=[],ae=new Set;for(const ee of et){const ye=it(String(ee?.model||""));if(!(!ye||ae.has(ye))&&(ae.add(ye),P.push(ee),P.length>=8))break}return P.map(ee=>{var ye;return{model:String(ee.model||""),displayName:at(String(ee.model||"")),provider:String(ee.provider||""),score:Math.max(0,Math.min(100,Number(ee.evalScore??0))),latencyMs:typeof ee.latencyMs=="number"?ee.latencyMs:null,online:ee.online!==!1,evalApproved:!!ee.evalApproved,policyState:String(ee.policyState||"auto"),prodSuccessPct:typeof((ye=ee.prod24h)==null?void 0:ye.successRate24hPct)=="number"?ee.prod24h.successRate24hPct:null}})}return X.models.filter(P=>!P.isDisabled).slice(0,8).map(P=>({model:P.model,displayName:at(P.model),provider:P.group,score:Math.max(0,Math.min(100,Number(P.score??0))),latencyMs:Eo(P),online:P.online!==!1,evalApproved:P.score>=Ea&&P.toolCallOk!==!1,policyState:P.accessMode,prodSuccessPct:null}))},[et,X.models]),Na=e.useMemo(()=>{if(gt.length>0)return gt.map(ae=>{const ee=Ht(ae.total)??0,ye=Ht(ae.approved)??0,$e=Ht(ae.online)??0,Se=ee>0?Math.round(ye/ee*100):Math.max(0,Math.min(100,Number(ae.healthPct??0)));return{provider:String(ae.provider||""),displayName:xn(String(ae.provider||"")),approved:ye,total:ee,online:$e,healthPct:Se,avgLatencyMs:typeof ae.avgLatencyMs=="number"?ae.avgLatencyMs:null}});const P=new Map;for(const ae of X.models){if(ae.isDisabled)continue;const ee=ae.group||"nexusmind_openai",ye=P.get(ee)||{total:0,approved:0,online:0,latSum:0,latN:0};ye.total+=1,ae.score>=Ea&&ae.toolCallOk!==!1&&(ye.approved+=1),ae.online===!0&&(ye.online+=1);const $e=Eo(ae);typeof $e=="number"&&$e>0&&(ye.latSum+=$e,ye.latN+=1),P.set(ee,ye)}return Array.from(P.entries()).map(([ae,ee])=>({provider:ae,displayName:xn(ae),approved:ee.approved,total:ee.total,online:ee.online,healthPct:ee.total>0?Math.round(ee.approved/ee.total*100):0,avgLatencyMs:ee.latN>0?Math.round(ee.latSum/ee.latN):null}))},[gt,X.models]),Y=ge==="live"?"Ao vivo":ge==="stale"?"Em cache":"Atualizando",Ae=ge==="live"?"ok":ge==="stale"?"warn":"neutral",qe=(P,ae,ee,ye)=>{const $e=ne===ae,Se=$e?ue==="asc"?"ascending":"descending":"none",tt=$e?ue==="asc"?"\u2191":"\u2193":"";return o("th",{key:ae,"aria-sort":Se,"data-align":ee,"data-sort-col":ae},o("button",{type:"button",className:"rt-sort-btn","data-active":$e?"true":"false",onClick:()=>mt(ae),title:ye||`Ordenar por ${P}`},o("span",null,P),tt?o("span",{"aria-hidden":"true"},tt):null))},Ge=Sa.length>0||Na.length>0;return o("div",{"data-routing-ranking":"true"},o("style",{"data-routing-ranking-css":"true"},zl),dt&&o("section",{className:"rt-kpi-wrap","data-nm-sota-dashboard":"true"},o("div",{className:"rt-kpi-head"},o("div",{style:{display:"flex",alignItems:"center",gap:"8px",flexWrap:"wrap"}},o("h4",{className:"rt-section-title"},"Resumo do roteamento"),o("span",{className:"rt-section-sub"},De!=null&&De.evalVersion?`Eval ${De.evalVersion}`:"Eval ativo")),o("span",{className:"rt-meta-age","data-snapshot-status":ge},o("span",{className:"rt-dot","data-tone":Ae,"aria-hidden":"true"}),o("span",null,Y),he?o("span",{"data-snapshot-age":"true"},$l(e,b,he,_)):null)),o("div",{className:"rt-kpi-strip"},[{label:"Aprovados no eval",val:`${Ht(dt.approvedCount)??0}/${Ht(dt.totalEvaluated)??0}`,sub:lp(dt),tone:"ok"},{label:"Sucesso real em 24h",val:typeof dt.prodSuccessRate24hPct=="number"&&Number.isFinite(dt.prodSuccessRate24hPct)?`${dt.prodSuccessRate24hPct.toLocaleString("pt-BR",{minimumFractionDigits:1,maximumFractionDigits:1})}%`:"\u2014",sub:`${(Ht(dt.prodTurns24h)??0).toLocaleString("pt-BR")} turnos, ${Ht(dt.prodErrors24h)??0} erros`,tone:(dt.prodSuccessRate24hPct??100)>=95?"ok":"warn"},{label:"Lat\xEAncia m\xE9dia (aprovados)",val:Fa(Ua),sub:"12 ferramentas, schema \u2265 80%",tone:"neutral"},{label:"Roteamento e decis\xE3o",val:Da?"Decision API":"Eval-First",sub:I.forceFree?"Modo :free ativo":`Auto #1: ${Qe?at(Qe.model):(C=De?.bestByTier)!=null&&C.geral?at(String(De.bestByTier.geral)):"\u2014"}`,tone:"neutral"}].map(P=>o("div",{key:P.label,className:"rt-kpi-cell"},o("span",{className:"rt-kpi-label"},P.label),o("span",{className:"rt-kpi-val","data-tone":P.tone},P.val),o("span",{className:"rt-kpi-sub",title:P.sub},P.sub))))),Ge&&o("div",{className:"rt-charts-grid","data-routing-charts":"true"},o("section",{className:"rt-chart-card","data-routing-chart":"top-models",onMouseLeave:()=>fe(null)},o("div",{className:"rt-chart-head"},o("div",{style:{display:"flex",flexDirection:"column",gap:"2px",minWidth:0}},o("h4",{className:"rt-section-title"},"Melhores modelos"),o("span",{className:"rt-section-sub"},"Nota de avalia\xE7\xE3o e lat\xEAncia (limiar de aprova\xE7\xE3o em 80)")),!dt&&o("span",{className:"rt-meta-age","data-snapshot-status":ge},o("span",{className:"rt-dot","data-tone":Ae,"aria-hidden":"true"}),o("span",null,Y),he?o("span",{"data-snapshot-age":"true"},$l(e,b,he,_)):null)),G&&o("div",{className:"rt-chart-tooltip",role:"status","data-chart-tooltip":"top-models"},o("span",{className:"rt-chart-tooltip-title"},G.displayName),o("span",{className:"rt-chart-tooltip-sub"},`Nota ${Po(G.score)} / 100 (${G.score>=Ea?"acima do limiar 80":"abaixo do limiar 80"})`),o("span",{className:"rt-chart-tooltip-sub"},`Lat\xEAncia ${Fa(G.latencyMs)}${typeof G.prodSuccessPct=="number"?`, sucesso 24h ${Math.round(G.prodSuccessPct)}%`:""}`)),o("div",{className:"rt-bar-list",role:"list","aria-label":"Melhores modelos por nota"},Sa.map(P=>{const ae=P.online?P.policyState==="blocked"?"warn":P.policyState==="vip"?"accent":P.score>=Ea?"ok":"warn":"danger",ee=G?.model===P.model;return o("div",{key:P.model,className:"rt-model-bar-row",role:"listitem",tabIndex:0,"data-hovered":ee?"true":"false","data-chart-model-row":P.model,onMouseEnter:()=>fe(P),onFocus:()=>fe(P),onBlur:()=>fe(null)},o("div",{className:"rt-model-bar-id",title:P.model},st(e,{model:P.model,groupId:P.provider,size:16,hostIcons:w}),o("span",{className:"rt-model-bar-name"},P.displayName)),o("div",{className:"rt-track-wrap",title:`Nota ${Po(P.score)} (limiar de aprova\xE7\xE3o: ${Ea})`},o("div",{className:"rt-track-approved-zone","aria-hidden":"true"}),o("div",{className:"rt-track-threshold","data-threshold-marker":String(Ea),"aria-hidden":"true"}),o("div",{className:"rt-track-fill","data-tone":ae,style:{width:`${Math.max(3,Math.min(100,P.score))}%`}})),o("span",{className:"rt-bar-score"},Po(P.score)),o("span",{className:"rt-bar-lat"},Fa(P.latencyMs)))})),o("div",{className:"rt-threshold-legend"},o("span",null,`Faixa de aprova\xE7\xE3o marcada em ${Ea} pontos`),o("span",{className:"nm-num"},"Escala 0\u2013100"))),o("section",{className:"rt-chart-card","data-routing-chart":"provider-health",onMouseLeave:()=>Xe(null)},o("div",{className:"rt-chart-head"},o("div",{style:{display:"flex",flexDirection:"column",gap:"2px",minWidth:0}},o("h4",{className:"rt-section-title"},"Sa\xFAde por provedor"),o("span",{className:"rt-section-sub"},"Aprovados sobre total e estado online")),o("span",{className:"rt-section-sub nm-num"},`${Na.length} provedores`)),Pe&&o("div",{className:"rt-chart-tooltip",role:"status","data-chart-tooltip":"provider-health"},o("span",{className:"rt-chart-tooltip-title"},Pe.displayName),o("span",{className:"rt-chart-tooltip-sub"},`${Pe.approved}/${Pe.total} aprovados (${Pe.healthPct}%), ${Pe.online} online`),o("span",{className:"rt-chart-tooltip-sub"},`Lat\xEAncia m\xE9dia ${Fa(Pe.avgLatencyMs)}`)),o("div",{className:"rt-bar-list",role:"list","aria-label":"Sa\xFAde por provedor"},Na.map(P=>{const ae=Math.max(0,Math.min(100,P.healthPct)),ee=P.online>0&&ae>=70?"ok":P.online>0||ae>=40?"warn":"danger",ye=ae>=70?"ok":ae>=40?"warn":"danger",$e=Pe?.provider===P.provider;return o("div",{key:P.provider,className:"rt-prov-row",role:"listitem",tabIndex:0,"data-hovered":$e?"true":"false","data-chart-provider-row":P.provider,onMouseEnter:()=>Xe(P),onFocus:()=>Xe(P),onBlur:()=>Xe(null)},o("div",{className:"rt-prov-head"},o("span",{className:"rt-prov-left"},st(e,{platform:P.provider,groupId:P.provider,groupLabel:P.displayName,size:16,hostIcons:w}),o("span",{className:"rt-prov-name"},P.displayName),o("span",{className:"nm-led","data-tone":ee,"data-provider-led":P.provider,title:`${P.online} online`,"aria-label":`${P.online} online`})),o("span",{className:"rt-prov-metrics"},o("span",{className:"rt-prov-approved"},`${P.approved}/${P.total} aprov.`),o("span",null,Fa(P.avgLatencyMs)))),o("div",{className:"rt-track-wrap",title:`${P.approved} de ${P.total} aprovados (${ae}%)`},o("div",{className:"rt-track-fill","data-tone":ye,style:{width:`${Math.max(ae>0?4:0,ae)}%`}})))})),o("div",{className:"rt-threshold-legend"},o("span",null,"Corte: tool-calling \u2265 80%, schema \u2265 80% e nota \u2265 80"),o("span",{className:"nm-mono"},De?.evalVersion||"sota-v2")))),o("section",{className:"rt-filter-bar","data-routing-filter-bar":"true"},o("div",{className:"rt-filter-row"},o("div",{className:"rt-provider-chips",role:"group","aria-label":"Filtrar por provedor"},o("button",{type:"button",className:"rt-chip","data-provider-chip":"all","data-active":R==="all"?"true":"false",onClick:()=>{A("all"),Oe(1)}},o("span",null,"Todos"),o("span",{className:"rt-chip-count"},String(B.totalActive))),B.providers.map(P=>o("button",{key:P.id,type:"button",className:"rt-chip","data-provider-chip":P.id,"data-active":R===P.id?"true":"false",onClick:()=>{A(P.id),Oe(1)}},st(e,{brand:P.brand,groupId:P.id,groupLabel:P.label,size:14,hostIcons:w}),o("span",null,P.label),o("span",{className:"rt-chip-count"},String(P.count))))),o("div",{style:{display:"flex",alignItems:"center",gap:"6px",flexWrap:"wrap"}},p&&o("button",{type:"button",className:"nm-btn","data-variant":"soft",onClick:p},"Proteger VIPs"),o("button",{type:"button",className:"nm-btn","data-variant":"soft","data-run-manual-eval":"true",onClick:na,disabled:V||M||Me.items.length===0,title:"Testa tool-calling, integridade e lat\xEAncia dos top 8 modelos e atualiza o Ranking e o OrgFy"},V?K||"Rodando eval...":"Rodar eval (top 8)"),o("button",{type:"button",className:"nm-btn","data-variant":"primary",onClick:Ot,disabled:M||V},M?"Testando...":"Testar top 6"))),o("div",{className:"rt-filter-controls"},o("label",{className:"rt-field"},o("span",{className:"rt-field-label"},"Tier"),o("select",{className:"nm-select","data-filter-tier":"true",value:N,onChange:P=>{E(P.target.value),Oe(1)}},tp.map(P=>o("option",{key:P.id,value:P.id},P.label)))),o("label",{className:"rt-field"},o("span",{className:"rt-field-label"},"Crit\xE9rio"),o("select",{className:"nm-select","data-filter-strategy":"true",value:I.strategy,onChange:P=>{Fe(ae=>({...ae,strategy:P.target.value})),Oe(1)}},ap.map(P=>o("option",{key:P.id,value:P.id},P.label)))),o("label",{className:"rt-field"},o("span",{className:"rt-field-label"},"Teto custo/req"),o("select",{className:"nm-select","data-filter-cost-cap":"true",value:I.maxCostPerReqUsd===null?"":String(I.maxCostPerReqUsd),onChange:P=>{const ae=P.target.value?Number(P.target.value):null;Fe(ee=>({...ee,maxCostPerReqUsd:ae})),Oe(1)}},o("option",{value:""},"Sem teto"),o("option",{value:"0.005"},"\u2264 US$ 0,005"),o("option",{value:"0.02"},"\u2264 US$ 0,020"),o("option",{value:"0.05"},"\u2264 US$ 0,050"))),o("label",{className:"rt-field"},o("span",{className:"rt-field-label"},"Buscar"),o("input",{type:"text",className:"nm-input","data-filter-search":"true",placeholder:"Filtrar modelo...",value:j,onChange:P=>{se(P.target.value),Oe(1)}}))),o("div",{className:"rt-toggles"},o("label",{className:"rt-toggle-pill","data-active":le?"true":"false"},o("input",{type:"checkbox",className:"nm-check","data-filter-only-eligible":"true",checked:le,onChange:P=>{be(!!P.target.checked),Oe(1)}}),"S\xF3 eleg\xEDveis"),o("label",{className:"rt-toggle-pill","data-active":I.forceFree?"true":"false"},o("input",{type:"checkbox",className:"nm-check","data-filter-force-free":"true",checked:I.forceFree,onChange:P=>{Fe(ae=>({...ae,forceFree:!!P.target.checked})),Oe(1)}}),"For\xE7ar modelos :free"))),o("div",{className:"rt-winner-bar","data-has-winner":Qe?"true":"false","data-routing-winner":"true"},o("div",{className:"rt-winner-left"},o("span",{className:"nm-pill","data-tone":"accent"},Qe!=null&&Qe.pinned?"Fixado":"Auto #1"),Qe&&st(e,{model:Qe.model,platform:Qe.platform,groupId:Qe.group,size:16,hostIcons:w}),o("span",{className:"rt-winner-name",title:Qe?Qe.model:void 0},Qe?at(Qe.model):"Nenhum eleg\xEDvel"),Qe&&o("span",{className:"nm-num",style:{fontSize:"11.5px",color:"var(--nm-muted)"}},`nota ${Po(Qe.score)}, ${Qe.calls.toLocaleString("pt-BR")} reqs, ${Il(Qe.avgCostUsd)}`)),Ye.length>0&&(()=>{var P,ae;const ee=Ye.find(Se=>Se.key===oe)||Ye[0],ye=String(((P=ee?.config)==null?void 0:P.model)||"").trim(),$e=String(((ae=ee?.config)==null?void 0:ae.provider)||"").trim();return o("div",{className:"rt-winner-apply"},o("div",{className:"rt-winner-agent-wrap"},o("span",{className:"rt-winner-agent-label"},"Agente:"),o("span",{className:"rt-winner-agent-brand","data-selected-agent-model-icon":"true",title:ye?`Modelo atual do agente: ${ye}`:"Modelo padr\xE3o do agente"},st(e,{model:ye||void 0,groupId:$e||void 0,size:15,hostIcons:w})),o("select",{className:"nm-select","data-winner-agent-select":"true","aria-label":"Selecionar agente para aplicar modelo",value:oe,onChange:Se=>U(Se.target.value)},Ye.map(Se=>o("option",{key:Se.key,value:Se.key},Se.name||Se.key)))),Qe&&o("button",{type:"button",className:"nm-btn","data-variant":"soft",onClick:()=>ra(Qe.model,Qe.group),disabled:J!==null},"Aplicar #1"))})()),o("section",{className:"rt-table-card"},o("table",{className:"rt-table","data-testid":"routing-ranking-table"},o("colgroup",null,o("col",{className:"rt-col-rank"}),o("col",{className:"rt-col-model"}),o("col",{className:"rt-col-score"}),o("col",{className:"rt-col-lat"}),o("col",{className:"rt-col-calls"}),o("col",{className:"rt-col-cost"}),o("col",{className:"rt-col-mode"}),o("col",{className:"rt-col-actions"})),o("thead",null,o("tr",null,o("th",{key:"rank"},"#"),qe("Modelo","model"),qe("Nota","score","right"),qe("Lat\xEAncia p50","latency","right"),qe("Chamadas","calls","right","Chamadas nos \xFAltimos 30 dias (alinhado \xE0 Vis\xE3o geral)"),qe("Custo","cost","right"),o("th",{key:"mode"},"Modo"),o("th",{key:"actions","data-align":"right"},"A\xE7\xF5es"))),o("tbody",null,Me.items.length===0?o("tr",{className:"rt-empty-row"},o("td",{colSpan:8,style:{padding:"24px 16px",textAlign:"center",color:"var(--nm-muted)"}},"Nenhum modelo corresponde aos crit\xE9rios atuais.")):Me.items.map((P,ae)=>{var ee,ye;const $e=(Me.page-1)*ke+ae+1,Se=at(P.model),tt=jt===P.model,ht=P.quarantined?"danger":P.online===!0?"ok":P.online===!1?"danger":"idle",Ln=P.quarantined?"Quarentena":P.online===!0?"Online":P.online===!1?"Erro":"Sem teste",La=xn(P.group),Rn=Eo(P),lo=it(P.model),xt=l[P.model]||((ee=Object.entries(l||{}).find(([Bi])=>it(Bi)===lo))==null?void 0:ee[1])||null,Ra=Il(P.avgCostUsd,{isFree:P.isFree,estimatedProbeUsd:((ye=u?.[P.model])==null?void 0:ye.estimatedCostUsd)??null}),uo=m?ti(e,`Modo de acesso de ${Se}`,[pt(e,{kind:"auto","aria-label":`Auto para ${Se}`,title:"Auto: liberado para pool autom\xE1tico dos agentes",active:P.accessMode==="auto",hostUI:b,onClick:()=>m(P.model,"auto"),dataAttrs:{"data-row-mode":"auto","data-model":P.model}}),pt(e,{kind:"vip","aria-label":`VIP para ${Se}`,title:"VIP: reservado para Iris e Conselho",active:P.accessMode==="vip",hostUI:b,onClick:()=>m(P.model,"vip"),dataAttrs:{"data-row-mode":"vip","data-model":P.model}}),pt(e,{kind:"block","aria-label":`Bloquear ${Se}`,title:"Bloqueado para roteamento autom\xE1tico",active:P.accessMode==="blocked",destructive:!0,hostUI:b,onClick:()=>m(P.model,"blocked"),dataAttrs:{"data-row-mode":"blocked","data-model":P.model}})]):pt(e,{kind:P.autoAssignBlocked?"block":"auto","aria-label":P.autoAssignBlocked?`Desbloquear ${Se}`:`Bloquear ${Se} para auto`,title:P.autoAssignBlocked?"Bloqueado para auto (clique para liberar)":"Liberado para auto (clique para bloquear)",active:!P.autoAssignBlocked,destructive:P.autoAssignBlocked,hostUI:b,onClick:()=>Bt(P.model)});return o("tr",{key:P.model,"data-ranking-row":P.model,"data-blocked":P.autoAssignBlocked?"true":"false"},o("td",{className:"rt-cell-muted nm-num"},String($e)),o("td",{"data-col":"model"},o("div",{className:"rt-model-cell"},o("span",{className:"rt-model-icon"},st(e,{model:P.model,platform:P.platform,groupId:P.group,size:16,hostIcons:w})),o("div",{className:"rt-model-layers"},o("div",{className:"rt-model-top"},o("span",{className:"rt-model-name",title:P.model,"data-model-display":"true"},Se),tt&&o("span",{className:"rt-mini-tag","data-tone":"accent"},"Fixado"),P.isFree&&o("span",{className:"rt-mini-tag"},"Gr\xE1tis")),o("div",{className:"rt-model-sub","data-model-sub":"true"},o("span",null,La),P.toolCallOk!==null&&o("span",{className:"rt-tc-badge","data-ok":P.toolCallOk?"true":"false",title:P.toolCallOk?"Tool-calling validado":"Falha no tool-calling"},P.toolCallOk?"TC":"TC!"),o("span",{className:"rt-status-inline","data-tone":ht==="idle"?void 0:ht,title:P.inLadder?`Ativo na escada${P.ladderTiers.length?` (${P.ladderTiers.join(", ")})`:""}`:P.ladderExclusionReason||Ln},o("span",{className:"nm-led","data-tone":ht==="idle"?void 0:ht}),Ln),xt?.status==="testing"&&o("span",{className:"rt-test-badge","data-tone":"info","data-row-test-status":"testing"},"Testando..."),xt?.status==="ok"&&o("span",{className:"rt-test-badge","data-tone":"ok","data-row-test-status":"ok"},typeof xt.latency=="number"?`Teste OK (${Fa(xt.latency)})`:"Teste OK"),xt?.status==="error"&&o("span",{className:"rt-test-badge","data-tone":"danger","data-row-test-status":"error",title:xt.errorMsg||"Falha no teste de sa\xFAde"},"Falha no teste"))))),o("td",{className:"rt-cell-num rt-cell-score","data-col":"score","data-label":"Nota"},Po(P.score)),o("td",{className:"rt-cell-num rt-cell-muted","data-col":"latency","data-label":"Lat\xEAncia p50"},Fa(Rn)),o("td",{className:"rt-cell-num rt-cell-muted","data-col":"calls","data-label":"Chamadas"},P.calls>0?P.calls.toLocaleString("pt-BR"):"\u2014"),o("td",{className:"rt-cell-num rt-cell-muted","data-col":"cost","data-label":"Custo"},Ra),o("td",{"data-col":"mode"},uo),o("td",{"data-col":"actions"},o("div",{className:"rt-cell-actions"},pt(e,{kind:"pin","aria-label":tt?`Desafixar ${Se}`:`Fixar ${Se} neste tier`,title:tt?"Desafixar deste tier":`Fixar como padr\xE3o para ${N}`,active:tt,hostUI:b,onClick:()=>_a(P.model),dataAttrs:{"data-row-action":"pin","data-model":P.model}}),pt(e,{kind:"test","aria-label":`Testar ${Se}`,title:"Testar lat\xEAncia e resposta HTTP 200",busy:xt?.status==="testing",hostUI:b,onClick:()=>void je(P),dataAttrs:{"data-row-action":"test","data-model":P.model}}),pt(e,{kind:"apply","aria-label":`Aplicar ${Se} no agente`,title:Ye.length===0?"Nenhum agente selecionado":P.accessMode==="blocked"?"Modelo bloqueado":"Aplicar este modelo no agente selecionado",disabled:Ye.length===0||P.accessMode==="blocked"||J===P.model,busy:J===P.model,hostUI:b,onClick:()=>void ra(P.model,P.group),dataAttrs:{"data-row-action":"apply","data-model":P.model}}))))}))),o("div",{className:"rt-pagination","data-routing-pagination":"true"},o("span",null,Me.total===0?"0 modelos":`Mostrando ${Me.startIdx}\u2013${Me.endIdx} de ${Me.total.toLocaleString("pt-BR")} modelos`),o("div",{className:"rt-page-controls"},o("div",{className:"nm-segmented",role:"group","aria-label":"Itens por p\xE1gina"},op.map(P=>o("button",{key:P,type:"button",className:"nm-seg-btn","data-page-size":String(P),"data-active":ke===P?"true":"false",onClick:()=>{Ee(P),Oe(1)}},`${P}/p\xE1g`))),o("button",{type:"button",className:"nm-btn","data-page-nav":"prev",disabled:Me.page<=1,onClick:()=>Oe(P=>Math.max(1,P-1))},"Anterior"),o("span",{className:"nm-num"},`${Me.page}/${Me.totalPages}`),o("button",{type:"button",className:"nm-btn","data-page-nav":"next",disabled:Me.page>=Me.totalPages,onClick:()=>Oe(P=>Math.min(Me.totalPages,P+1))},"Pr\xF3xima")))))}}function cp(a,t){var e,o;if(!t)return null;try{const n=a?.agents,r=Array.isArray((o=(e=n?.snapshot)==null?void 0:e.call(n))==null?void 0:o.agents)?n.snapshot().agents:[],i=String(t.pubkey||"").trim().toLowerCase(),l=String(t.agentKey||"").trim(),d=String(t.name||"").trim().toLowerCase(),s=(l?r.find(u=>String(u?.key||"")===l):null)||(i?r.find(u=>String(u?.pubkey||"").toLowerCase()===i):null)||(d?r.find(u=>String(u?.name||"").toLowerCase()===d):null)||null;if(!s)return null;const c=(typeof n?.types=="function"?n.types():[]).find(u=>String(u?.key||"")===String(s.type||"")),m=Array.isArray(c?.tabs)?c.tabs:[],p=m.find(u=>u?.role==="activity"&&typeof u?.component=="function")||m.find(u=>typeof u?.component=="function"&&/activity|transcript/i.test(String(u?.id||u?.title||"")))||null;return p!=null&&p.component?{rawAgent:s,ActivityTabComponent:p.component}:null}catch{return null}}function pp(a){const t=a.react,e=t.createElement,o=typeof t?.Component=="function"?class extends t.Component{constructor(n){super(n),this.state={error:null}}static getDerivedStateFromError(n){return{error:n instanceof Error?n.message:String(n||"Erro ao renderizar Transcript")}}componentDidUpdate(n){n.resetKey!==this.props.resetKey&&this.state.error&&this.setState({error:null})}render(){return this.state.error?e("div",{style:{padding:"16px",display:"flex",flexDirection:"column",gap:"8px",fontSize:"12px"}},e("div",{style:{fontWeight:600,color:"var(--nm-danger)"}},"N\xE3o foi poss\xEDvel renderizar o Transcript nativo aqui."),e("div",{className:"nm-mono",style:{fontSize:"11px",color:"var(--nm-muted)"}},this.state.error)):this.props.children}}:({children:n})=>n??null;return function({target:n,onClose:r}){var i,l;t.useEffect(()=>{if(!n)return;const x=S=>{S.key==="Escape"&&r()};return window.addEventListener("keydown",x),()=>window.removeEventListener("keydown",x)},[n,r]);const d=t.useMemo(()=>cp(a,n),[n?.agentKey,n?.pubkey,n?.name,n?.opening]),s=t.useCallback(()=>{},[]),c=t.useCallback(async()=>{},[]),m=t.useMemo(()=>{if(n!=null&&n.channelId)return{channelId:n.channelId,...n.rootId?{rootId:n.rootId}:{}}},[n?.channelId,n?.rootId]),p=t.useMemo(()=>{if(n!=null&&n.channelId)return{opening:n.opening,done:s}},[n?.channelId,n?.opening,s]);if(!n)return null;const u=d?.rawAgent||null,g=d?.ActivityTabComponent||null,y=u?.name||n.name||n.agentKey||"Agente",v=(i=u?.config)!=null&&i.model?`${((l=u?.config)==null?void 0:l.provider)||"goose"} / ${u.config.model}`:"",f=`${u?.key||n.agentKey||""}:${n.channelId||""}:${n.opening}`;return e("div",{"data-nm-activity-drawer":"true",onClick:x=>{x.target===x.currentTarget&&r()},style:{position:"fixed",inset:0,zIndex:60,background:"rgba(0, 0, 0, 0.45)",display:"flex",justifyContent:"flex-end"}},e("aside",{role:"complementary","aria-label":`Atividade de ${y}`,style:{width:"min(560px, 95vw)",height:"100%",background:"var(--nm-card)",borderLeft:"1px solid var(--nm-border)",display:"flex",flexDirection:"column",overflow:"hidden"}},e("style",null,`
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
          `),e("div",{style:{display:"flex",alignItems:"center",gap:"10px",padding:"12px 16px",borderBottom:"1px solid var(--nm-border)",flexShrink:0}},u!=null&&u.picture?e("img",{src:u.picture,alt:y,style:{width:"28px",height:"28px",objectFit:"contain",display:"block",flexShrink:0}}):e("span",{style:{width:"28px",textAlign:"center",fontSize:"12px",fontWeight:600,color:"var(--text-secondary, var(--nm-fg-secondary))",flexShrink:0}},y.slice(0,2).toUpperCase()),e("div",{style:{flex:1,minWidth:0}},e("div",{title:`Atividade de ${y}`,style:{fontWeight:600,fontSize:"13px",color:"var(--nm-fg)",overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}},`Atividade de ${y}`),v&&e("div",{title:v,style:{fontSize:"11px",color:"var(--nm-muted)",overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}},v)),e("button",{type:"button",className:"nm-btn",onClick:r,"aria-label":"Fechar atividade",style:{padding:"4px 9px",fontSize:"12px"}},"\xD7")),e("div",{"data-nm-activity-body":"true",style:{position:"relative",flex:1,minHeight:0,overflowY:"auto",padding:"14px 16px",display:"flex",flexDirection:"column"}},g&&u?e(o,{resetKey:f},e(g,{key:`${u.key}:${n.channelId||""}:${n.rootId||""}`,agent:u,conversation:m,initialTranscript:p,close:r,save:c})):e("div",{className:"nm-surface",style:{padding:"14px",fontSize:"12px",color:"var(--nm-muted)"}},`Aba nativa de atividade indispon\xEDvel para ${y} neste dispositivo.`))))}}const mp=`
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
`;function ri(a){const t=String(a||"").toLowerCase();return t.includes(":free")||t.includes("-free")||t.endsWith("free")}function kn(a){return String(a||"").trim().toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[^a-z0-9]+/g,"-").replace(/^-+|-+$/g,"")}function El(a){const t=new Date(a);return`${t.getUTCFullYear()}-${String(t.getUTCMonth()+1).padStart(2,"0")}-${String(t.getUTCDate()).padStart(2,"0")}`}function gp(a,t){const e=/^(\d{4})-(\d{2})-(\d{2})$/.exec(a);if(!e)return a;const o=Date.UTC(Number(e[1]),Number(e[2])-1,Number(e[3]));return El(o+t*864e5)}const fp=5*60*1e3;function vp(a,t,e,o,n,r,i){var l,d;if(!a)return null;const s=[];for(let c=1;c<=n;c++){const m=`${So}usage_list_p${c}_${o}_${t}_${e}___`;let p=null;try{p=a.getItem(m)}catch{return null}if(!p)return c===1?null:s;try{const u=JSON.parse(p),g=Date.parse(u?.fetched_at||"");if(!Number.isFinite(g)||Math.abs(r-g)>i)return null;const y=Array.isArray((l=u?.data)==null?void 0:l.items)?u.data.items:[];s.push(...y);const v=typeof((d=u?.data)==null?void 0:d.pages)=="number"?u.data.pages:null;if(y.length<o||v!==null&&c>=v)break}catch{return null}}return s}async function Fl(a,t){var e;const o=String(t.token||"").trim();if(!o||o==="connected")return{};if(!$t(o,t.preferMcp))return{};try{const n=t.nowMs??Date.now(),r=El(n),i=gp(r,-29),l=t.maxPages??5,d=100,s=t.storage!==void 0?t.storage:typeof localStorage<"u"&&localStorage?localStorage:null,c=vp(s,i,r,d,l,n,t.cacheTtlMs??fp);if(c!==null)return c.length>0?Dl(c):{};const m=await Pt(a,{getToken:()=>o,storage:s,now:()=>n,userAgent:"BuzzDesktop/3.0"}).fetchPaginatedUsageLogs({start_date:i,end_date:r,maxPages:l,pageSize:d}),p=Array.isArray((e=m.data)==null?void 0:e.items)?m.data.items:[];return p.length>0?Dl(p):{}}catch{return{}}}function hp(a){const t=String(a||"").trim();if(!t)return"AG";const e=t.split(/\s+/).filter(Boolean);return e.length>=2?`${e[0].charAt(0)}${e[1].charAt(0)}`.toUpperCase():t.slice(0,2).toUpperCase()}function Ol(a){return typeof a!="number"||!Number.isFinite(a)||a<=0?"\u2014":`US$ ${a.toLocaleString("pt-BR",{minimumFractionDigits:2,maximumFractionDigits:2})}`}function yp(a){return typeof a!="number"||!Number.isFinite(a)||a<=0?"\u2014":Math.trunc(a).toLocaleString("pt-BR")}function bp(a,t=Date.now()){if(!a)return"\u2014";const e=Date.parse(a);if(!Number.isFinite(e))return"\u2014";const o=Math.max(0,Math.floor((t-e)/1e3));if(o<60)return"agora";const n=Math.floor(o/60);if(n<60)return`h\xE1 ${n} min`;const r=Math.floor(n/60);if(r<24)return`h\xE1 ${r} h`;const i=Math.floor(r/24);return i===1?"h\xE1 1 dia":`h\xE1 ${i} dias`}function ii(a){const t=String(a||"").trim();return t?t.replace(/\s*\([^)]*\)\s*$/g,"").trim()||t:"padr\xE3o"}function si(a,t){return String(a||"").trim().toLowerCase().startsWith("tier/")?"unknown":Pa({model:a,groupId:t})}function li(a,t,e){const o=String(t||"").trim().toLowerCase(),n=String(e||"").trim().toLowerCase();return o.startsWith("tier/")||n==="nexusmind_router"?"Roteador":Vt[a]||"Outros"}function Dl(a){const t={};for(const e of a||[]){if(!e||typeof e!="object")continue;const o=or(e.session_id);if(!o||o===ua)continue;const n=kn(o);if(!n)continue;t[n]||(t[n]={cost30dUsd:0,requests30d:0,lastUsedAt:null});const r=t[n];r.requests30d+=1;const i=e.actual_cost??e.total_cost,l=typeof i=="number"&&Number.isFinite(i)&&i>0?i:0;if(r.cost30dUsd+=l,typeof e.created_at=="string"&&e.created_at.trim()){const d=Date.parse(e.created_at),s=r.lastUsedAt?Date.parse(r.lastUsedAt):NaN;Number.isFinite(d)&&(!Number.isFinite(s)||d>s)&&(r.lastUsedAt=e.created_at)}}return t}function xp(a,t){if(!t||typeof t!="object")return{cost30dUsd:0,requests30d:0,lastUsedAt:null};const e=new Set,o=kn(a.key),n=kn(a.name);a.key&&e.add(a.key),o&&e.add(o),n&&e.add(n);for(const r of[o,n])r&&(r.startsWith("orgfy-")&&e.add(r.slice(6)),r.startsWith("agent-")&&e.add(r.slice(6)));for(const r of e){const i=t[r];if(i)return i}for(const[r,i]of Object.entries(t)){const l=kn(r);if(l&&e.has(l))return i}return{cost30dUsd:0,requests30d:0,lastUsedAt:null}}function Fo(a){var t,e;try{const o=((e=(t=a?.agents)==null?void 0:t.snapshot)==null?void 0:e.call(t))||{},n=new Set(Array.isArray(o.running)?o.running.map(l=>String(l?.key||"")):[]),r=new Set,i=[];for(const l of[o.agents,o.running])if(Array.isArray(l))for(const d of l){const s=String(d?.key||"").trim();if(!s||r.has(s))continue;r.add(s);const c=d!=null&&d.config&&typeof d.config=="object"?d.config:{},m=String(d?.name||c?.name||s).trim()||s,p=typeof d?.picture=="string"&&d.picture.trim()?d.picture.trim():void 0;i.push({key:s,pubkey:typeof d?.pubkey=="string"?d.pubkey:void 0,name:m,picture:p,running:n.has(s)||d?.status==="running",provider:String(c?.provider||"padr\xE3o"),model:String(c?.model||"padr\xE3o"),harness:String(c?.harness||"goose"),config:c})}return i.sort((l,d)=>l.running!==d.running?l.running?-1:1:l.name.localeCompare(d.name,"pt-BR"))}catch{return[]}}function wn(a){return Fo(a).length}function kp(a,t){const e=a.createElement;return e("div",{className:"nm-card nm-agents-filterbar","data-agents-filterbar":"true"},e("div",{className:"nm-agents-filter-row"},e("input",{type:"search",className:"nm-input nm-agents-search",placeholder:t.searchPlaceholder,"aria-label":t.searchPlaceholder,"data-agent-search":"true",value:t.search,onChange:o=>t.onSearchChange(o.target.value)}),e("div",{className:"nm-segmented",role:"group","aria-label":"Filtrar por estado"},[{id:"all",label:`Todos (${t.totalCount})`},{id:"online",label:`Online (${t.onlineCount})`},{id:"inactive",label:`Inativo (${t.inactiveCount})`}].map(o=>e("button",{key:o.id,type:"button",className:"nm-seg-btn","data-active":t.statusFilter===o.id?"true":"false","data-agent-filter-status":o.id,"aria-pressed":t.statusFilter===o.id?"true":"false",onClick:()=>t.onStatusFilterChange(o.id)},o.label))),e("select",{className:"nm-select nm-agents-sort","aria-label":"Ordenar agentes","data-agent-sort":"true",value:t.sortBy,onChange:o=>t.onSortChange(o.target.value)},e("option",{value:"spend"},"Ordenar: gasto 30 d"),e("option",{value:"name"},"Ordenar: nome"),e("option",{value:"last_used"},"Ordenar: \xFAltimo uso"))),e("div",{className:"nm-agents-chips",role:"group","aria-label":"Filtros por uso e provedor"},t.chips.map(o=>e("button",{key:o.id,type:"button",className:"nm-filter-chip","data-active":o.active?"true":"false","aria-pressed":o.active?"true":"false",onClick:o.onClick,...o.dataAttrs||{}},o.icon||null,e("span",null,o.label),typeof o.count=="number"&&e("span",{className:"nm-filter-chip-count"},`${o.count}`))),t.hasActiveFilters&&e("button",{type:"button",className:"nm-btn","data-variant":"ghost","data-agent-clear-filters":"true",onClick:t.onClearFilters,style:{padding:"4px 8px",fontSize:"11.5px"}},"Limpar filtros")))}function Ul(a,t){const e=a.react,o=e.createElement,n=pp(a);return function({models:r,disabledModels:i,modelTests:l,onNotify:d,vipPolicy:s,onToggleVipAgent:c,onFailoverAgent:m,agentUsageBySlug:p,renderModelMark:u,hostUI:g,nowMs:y}){const[v,f]=e.useState(()=>Fo(a)),[x,S]=e.useState(""),[h,C]=e.useState("all"),[b,w]=e.useState(!1),[_,T]=e.useState("all"),[z,N]=e.useState(!1),[E,R]=e.useState("spend"),[A,I]=e.useState(null),[$,k]=e.useState({}),[O,F]=e.useState(null),[H,M]=e.useState(null),[L,V]=e.useState(!1),re=e.useCallback(()=>{f(Fo(a))},[]);e.useEffect(()=>{re();const X=a?.agents;if(typeof X?.subscribe=="function")try{const B=X.subscribe(()=>{re()});return()=>{typeof B=="function"&&B()}}catch{}},[re]),e.useEffect(()=>{let X=!0;return va(a).then(B=>{if(!X)return;const ce=$a(),_e=ha({catalogModels:r,groups:t,usageByModel:B.byModel,usageSampleSize:B.sampleSize,liveProbes:l,disabledModels:i,tier:"tier2_balanced",policy:ce}),me=_e.bestByTier.tier2_balanced||_e.bestByTier.geral;me!=null&&me.model&&me!=null&&me.group&&F({model:me.model,group:me.group})}).catch(()=>{}),()=>{X=!1}},[r,i,l]);const K=e.useMemo(()=>{const X=Ya(a);return X.foundNames.length>0||!g?X:Ya(g)},[g]),q=e.useMemo(()=>{if(!g||typeof g!="object")return null;const X=(_e,me)=>{try{return _e[me]}catch{return}},B=X(g,"IconButton"),ce=X(g,"Tooltip");return typeof B!="function"&&typeof ce!="function"?null:{IconButton:typeof B=="function"?B:void 0,Tooltip:typeof ce=="function"?ce:void 0}},[g]),oe=p??{},U=e.useMemo(()=>{const X=new Set(i||[]),B=(r||[]).filter(ce=>ce?.id&&!X.has(ce.id)).map(ce=>({id:String(ce.id),group:String(ce.primaryGroup||Array.isArray(ce.groups)&&ce.groups[0]||"")}));return B.length>0?B:Object.values(t||{}).map(ce=>({id:ce.defaultModel,group:ce.id}))},[r,i]),J=e.useMemo(()=>v.map(X=>{const B=xp(X,oe),ce=B.cost30dUsd>0||B.requests30d>0||!!B.lastUsedAt,_e=si(X.model,X.provider),me=X.model.toLowerCase().startsWith("tier/")||X.provider.toLowerCase()==="nexusmind_router"?"router":_e,Ie=li(_e,X.model,X.provider),ot=B.lastUsedAt?Date.parse(B.lastUsedAt):NaN;return{agent:X,usage:B,hasUsage:ce,brand:_e,providerBucket:me,providerLabel:Ie,lastUsedMs:Number.isFinite(ot)?ot:0}}),[v,oe]),Q=e.useMemo(()=>{const X=new Map;for(const B of J){const ce=X.get(B.providerBucket);ce?ce.count+=1:X.set(B.providerBucket,{key:B.providerBucket,brand:B.brand,label:B.providerLabel,count:1,sampleModel:B.agent.model})}return Array.from(X.values()).sort((B,ce)=>ce.count!==B.count?ce.count-B.count:B.label.localeCompare(ce.label,"pt-BR"))},[J]),le=e.useMemo(()=>{const X=x.trim().toLowerCase();return J.filter(B=>{const{agent:ce,hasUsage:_e,providerBucket:me,providerLabel:Ie}=B;return!(h==="online"&&!ce.running||h==="inactive"&&ce.running||b&&!_e||_!=="all"&&me!==_||z&&!ri(ce.model)||X&&!ce.name.toLowerCase().includes(X)&&!ce.model.toLowerCase().includes(X)&&!ce.provider.toLowerCase().includes(X)&&!Ie.toLowerCase().includes(X))}).sort((B,ce)=>E==="name"?B.agent.name.localeCompare(ce.agent.name,"pt-BR"):E==="last_used"?ce.lastUsedMs!==B.lastUsedMs?ce.lastUsedMs-B.lastUsedMs:ce.usage.cost30dUsd!==B.usage.cost30dUsd?ce.usage.cost30dUsd-B.usage.cost30dUsd:B.agent.name.localeCompare(ce.agent.name,"pt-BR"):ce.usage.cost30dUsd!==B.usage.cost30dUsd?ce.usage.cost30dUsd-B.usage.cost30dUsd:ce.usage.requests30d!==B.usage.requests30d?ce.usage.requests30d-B.usage.requests30d:B.agent.running!==ce.agent.running?B.agent.running?-1:1:B.agent.name.localeCompare(ce.agent.name,"pt-BR"))},[J,x,h,b,_,z,E]),be=x.trim().length>0||h!=="all"||b||_!=="all"||z,j=e.useMemo(()=>le.filter(X=>X.hasUsage),[le]),se=e.useMemo(()=>le.filter(X=>!X.hasUsage),[le]),ne=!be&&E==="spend"&&j.length>0&&se.length>0,te=ne?j:le,ue=ne?se:[],we=L,ke=e.useMemo(()=>v.filter(X=>ri(X.model)).length,[v]),Ee=e.useMemo(()=>v.filter(X=>X.running).length,[v]),Ke=Math.max(0,v.length-Ee),Oe=e.useMemo(()=>J.filter(X=>X.hasUsage).length,[J]),G=e.useMemo(()=>J.reduce((X,B)=>X+B.usage.cost30dUsd,0),[J]),fe=[{id:"tier/vip-iris",group:"nexusmind_router",label:"tier/vip-iris"},{id:"tier/diretoria",group:"nexusmind_router",label:"tier/diretoria"},{id:"tier/frontier",group:"nexusmind_router",label:"tier/frontier"},{id:"tier/reasoning",group:"nexusmind_router",label:"tier/reasoning"},{id:"tier/code",group:"nexusmind_router",label:"tier/code"},{id:"tier/fast",group:"nexusmind_router",label:"tier/fast"}],Pe=X=>{const B=String(X||"").toLowerCase();return/\biris\b/.test(B)?"tier/vip-iris":/(\bbento\b(?!\s*arquit)|conselho|board|\bcoo\b|\bceo\b|\bcfo\b|\bcto\b|\bcro\b|\bcpo\b|\bcgo\b|lara)/.test(B)&&!/arquit/.test(B)?"tier/diretoria":/(arquit|teo|vera|hugo|revis|\bqa\b|segur|secur)/.test(B)?"tier/reasoning":/(\bpo\b|or[aá]culo|scout|cron|pesquisa|\bsol\b)/.test(B)?"tier/fast":"tier/code"},Xe=(X,B,ce)=>{if(String(X||"").toLowerCase().startsWith("tier/"))return"nexusmind_router";const _e=U.find(me=>me.id===X);if(_e!=null&&_e.group)return _e.group;if(B&&X===B&&ce)return ce},De=X=>{const B=String(X||"").toLowerCase();if(B.startsWith("tier/"))return"nexusmind_router";const ce=U.find(_e=>_e.id===X);return ce!=null&&ce.group?ce.group:B.includes("grok")?"nexusmind_grok":B.includes("gemini")||B.includes("thinking")?"nexusmind_antigravity":B.includes("claude")?"nexusmind_anthropic":"nexusmind_openai"},[D,ge]=e.useState(!1),ve=async()=>{const X=a?.agents;if(typeof X?.save!="function"){d({type:"error",text:"API ctx.agents.save() indispon\xEDvel neste runtime."});return}ge(!0);let B=0;try{const ce=Fo(a);for(const _e of ce){const me=Pe(_e.name);if(_e.provider.toLowerCase()==="nexusmind_router"&&_e.model.toLowerCase()===me)continue;const Ie={..._e.config&&typeof _e.config=="object"?_e.config:{},provider:"nexusmind_router",model:me};try{await X.save(_e.key,{config:Ie}),B+=1}catch{}}re(),d({type:"success",text:B>0?`${B} agente(s) migrado(s) para nexusmind_router / tier/* com sucesso.`:"Todos os agentes j\xE1 est\xE3o padronizados no Roteador Local (tier/*)."})}finally{ge(!1)}},he=async(X,B,ce)=>{var _e,me;const Ie=a?.agents;if(typeof Ie?.save!="function"){d({type:"error",text:"API ctx.agents.save() indispon\xEDvel neste runtime."});return}const ot=ce||De(B);I(X.key);try{const je=Fo(a).find(mt=>mt.key===X.key)||X,Me={...je.config&&typeof je.config=="object"?je.config:{},provider:ot,model:B};await Ie.save(X.key,{config:Me}),re(),d({type:"success",text:`${X.name} atualizado para ${B} (${ot.replace("nexusmind_","")}).`});try{(me=(_e=a?.notifications)==null?void 0:_e.notify)==null||me.call(_e,{title:"NexusMind Gateway",body:`${X.name} \u2192 ${B}`})}catch{}}catch(je){d({type:"error",text:`Falha ao atualizar ${X.name}: ${je?.message||je}`})}finally{I(null)}},We=()=>{var X,B;try{(B=(X=a?.navigation)==null?void 0:X.open)==null||B.call(X,{version:1,kind:"page",pluginId:"digital.cortexx.orgfy",pageId:"orgfy"})}catch{}},xe=(X,B,ce=16)=>{if(ce===16&&typeof u=="function")return u(X,B);const _e=si(X,B),me=li(_e,X,B),Ie=String(X||"").toLowerCase().startsWith("tier/")||String(B||"").toLowerCase()==="nexusmind_router";return st(e,{brand:_e,model:Ie?me:X,groupId:B,groupLabel:me,size:ce,hostIcons:K,title:me})},Fe=X=>{const{agent:B,usage:ce}=X,_e=A===B.key,me=ri(B.model),Ie=$[B.key]??B.model,ot=Xe(Ie,B.model,B.provider),je=!!(Ie&&Ie!==B.model),Me=!!(s&&la(B.name,s)),mt=!!(O&&!Me&&B.model!==O.model),Qe=xe(B.model,B.provider,16),jt=si(Ie,ot),Bt=li(jt,Ie,ot),_a=String(Ie||"").toLowerCase().startsWith("tier/")||String(ot||"").toLowerCase()==="nexusmind_router",Ot=st(e,{brand:jt,model:_a?Bt:Ie,groupId:ot,groupLabel:Bt,size:16,hostIcons:K,title:Bt}),na=Ol(ce.cost30dUsd),ra=yp(ce.requests30d),dt=bp(ce.lastUsedAt,y);return o("div",{key:B.key,className:"nm-agent-row",role:"listitem","data-agent-row":B.key},o("div",{className:"nm-agent-main"},B.picture?o("img",{src:B.picture,alt:B.name,"data-agent-avatar":"image",style:{width:"30px",height:"30px",objectFit:"contain",display:"block",flexShrink:0,marginTop:"2px"}}):o("span",{"data-agent-avatar":"initials","aria-hidden":"true",style:{width:"30px",height:"30px",display:"inline-flex",alignItems:"center",justifyContent:"center",fontSize:"12px",fontWeight:600,color:"var(--text-secondary, var(--nm-fg-secondary))",flexShrink:0,marginTop:"2px"}},hp(B.name)),o("div",{className:"nm-agent-layers"},o("div",{className:"nm-agent-top"},o("span",{className:"nm-agent-name",title:B.name},B.name),Me&&o("span",{className:"nm-pill","data-tone":"warn",style:{fontSize:"10px",padding:"1px 6px",flexShrink:0}},"VIP"),o("span",{className:"nm-agent-status"},o("span",{"data-agent-led":B.running?"online":"inactive",style:{width:"6px",height:"6px",borderRadius:"50%",backgroundColor:B.running?"var(--nm-ok)":"var(--nm-muted)",flexShrink:0}}),B.running?"Online":"Inativo")),o("div",{className:"nm-agent-bottom"},o("span",{className:"nm-agent-model"},Qe?o("span",{"data-agent-model-mark":"true",style:{display:"inline-flex",alignItems:"center",flexShrink:0}},Qe):null,o("span",{className:"nm-agent-model-name","data-agent-model-name":B.key,title:B.model},B.model),me&&o("span",{className:"nm-pill","data-tone":"warn",style:{fontSize:"10px",padding:"1px 6px",flexShrink:0}},"Gr\xE1tis")),o("span",{className:"nm-agent-metrics"},o("span",{className:"nm-num","data-agent-spend":B.key,title:ce.requests30d>0?`${na} em 30 d (${ra} req)`:"Gasto nos \xFAltimos 30 dias",style:{fontWeight:ce.cost30dUsd>0?600:400,color:ce.cost30dUsd>0?"var(--text-primary, var(--nm-fg))":"var(--text-tertiary, var(--nm-muted))"}},na),o("span",{className:"nm-num","data-agent-last-used":B.key,title:ce.lastUsedAt?`\xDAltimo uso: ${ce.lastUsedAt}`:"Sem uso recente",style:{color:"var(--text-secondary, var(--nm-muted))"}},dt))))),o("div",{className:"nm-agent-picker-wrap"},o("div",{className:"nm-agent-model-picker","data-agent-picker-wrap":B.key,"data-agent-picker-brand":jt},o("span",{"data-agent-picker-mark":B.key,style:{display:"inline-flex",alignItems:"center",flexShrink:0}},Ot),o("select",{"data-agent-model-select":B.key,"aria-label":`Modelo de ${B.name}`,title:Ie,value:Ie,onChange:et=>k(gt=>({...gt,[B.key]:et.target.value}))},!fe.some(et=>et.id===B.model)&&!U.some(et=>et.id===B.model)&&o("option",{key:"__current",value:B.model},ii(B.model)),o("optgroup",{key:"__tiers",label:"Roteador local"},fe.map(et=>o("option",{key:et.id,value:et.id},ii(et.label)))),o("optgroup",{key:"__models",label:"Modelos diretos"},U.slice(0,80).map(et=>o("option",{key:et.id,value:et.id},ii(et.id)))))),je&&o("button",{type:"button",className:"nm-btn","data-variant":"primary","data-agent-save":B.key,onClick:()=>he(B,Ie),disabled:_e,style:{padding:"5px 10px",fontSize:"11.5px",flexShrink:0}},_e?"Salvando...":"Salvar")),o("div",{className:"nm-agent-actions-wrap"},o("div",{className:"nm-icon-action-bar","data-agent-actions":B.key},pt(e,{kind:"test","aria-label":`Atividade de ${B.name}`,title:`Atividade \u2014 ver hist\xF3rico de ${B.name}`,hostUI:q,onClick:()=>{M({agentKey:B.key,pubkey:B.pubkey,name:B.name,opening:Date.now()})},dataAttrs:{"data-agent-action":"activity","data-agent-key":B.key}}),c&&s&&pt(e,{kind:"vip","aria-label":Me?`Remover prote\xE7\xE3o VIP de ${B.name}`:`Proteger ${B.name} como VIP`,title:Me?"VIP ativo \u2014 protegido contra troca autom\xE1tica":"Proteger como agente VIP",active:Me,hostUI:q,onClick:()=>c(B.name),dataAttrs:{"data-agent-action":"vip","data-agent-key":B.key}}),m&&pt(e,{kind:"power","aria-label":`Failover de ${B.name}`,title:`Failover \u2014 trocar modelo de ${B.name} respeitando isolamento VIP`,disabled:_e,busy:_e,hostUI:q,onClick:async()=>{I(B.key);try{await m(B.key),re()}finally{I(null)}},dataAttrs:{"data-agent-action":"failover","data-agent-key":B.key}}),mt&&pt(e,{kind:"qualify","aria-label":`Usar modelo #1 em ${B.name}`,title:`Usar #1 (${O.model})`,disabled:_e,busy:_e,hostUI:q,onClick:()=>he(B,O.model,O.group),dataAttrs:{"data-agent-action":"use-top1","data-agent-key":B.key}}))))},Ye=[{id:"used-30d",label:"Com uso em 30 d",count:Oe,active:b,onClick:()=>w(X=>!X),dataAttrs:{"data-agent-filter-used30d":"true"}},...ke>0?[{id:"only-free",label:"S\xF3 :free",count:ke,active:z,onClick:()=>N(X=>!X),dataAttrs:{"data-agent-filter-free":"true"}}]:[],...Q.map(X=>({id:`prov:${X.key}`,label:X.label,count:X.count,icon:st(e,{brand:X.brand,model:X.key==="router"?X.label:X.sampleModel,groupLabel:X.label,size:14,hostIcons:K,title:X.label}),active:_===X.key,onClick:()=>T(B=>B===X.key?"all":X.key),dataAttrs:{"data-agent-provider-chip":X.key}}))],Je=()=>{S(""),C("all"),w(!1),T("all"),N(!1)};return o("div",{"data-agents-tab":"true"},o("style",{"data-nm-agents-icon-actions":"true"},hn),o("style",{"data-nm-agents-v5":"true"},mp),o("div",{className:"nm-card nm-agents-summary"},o("div",{className:"nm-agents-summary-stats"},o("span",{className:"nm-num"},"Agentes: ",o("strong",{style:{color:"var(--text-primary, var(--nm-fg))"}},`${v.length}`)),o("span",{className:"nm-pill","data-tone":"ok"},`${Ee} online`),G>0?o("span",{className:"nm-num"},"Gasto 30 d: ",o("strong",{style:{color:"var(--text-primary, var(--nm-fg))"}},Ol(G))):v.length>0&&o("span",{"data-agents-empty-usage":"true",style:{color:"var(--text-secondary, var(--nm-muted))"}},"Sem uso nos \xFAltimos 30 dias"),ke>0&&o("span",{className:"nm-pill","data-tone":"warn"},`${ke} usando :free`),O&&o("span",{className:"nm-pill nm-agents-top1-pill","data-tone":"accent",title:`Modelo #1 no ranking: ${O.model}`},`#1 ${O.model}`)),o("div",{className:"nm-agents-summary-actions"},o("button",{type:"button",className:"nm-btn","data-variant":"primary",disabled:D,onClick:ve,title:"Padroniza todos os agentes no Roteador Local (nexusmind_router / tier/*)",style:{padding:"5px 10px",fontSize:"12px"}},D?"Aplicando tiers...":"Aplicar tiers em todos"),o("button",{type:"button",className:"nm-btn",onClick:re,style:{padding:"5px 10px",fontSize:"12px"}},"Atualizar"),o("button",{type:"button",className:"nm-btn","data-variant":"soft",onClick:We,title:"Abrir OrgFy Factory via navega\xE7\xE3o nativa do Buzz",style:{padding:"5px 10px",fontSize:"12px"}},"OrgFy Factory \u2197"))),kp(e,{search:x,onSearchChange:S,searchPlaceholder:"Buscar agente ou modelo",statusFilter:h,onStatusFilterChange:C,totalCount:v.length,onlineCount:Ee,inactiveCount:Ke,sortBy:E,onSortChange:R,chips:Ye,hasActiveFilters:be,onClearFilters:Je}),o("div",{className:"nm-card","data-agents-card":"true"},o("div",{className:"nm-agents-list",role:"list","aria-label":"Lista de agentes"},te.length===0?o("div",{style:{padding:"24px 16px",textAlign:"center",fontSize:"12.5px",color:"var(--nm-muted)"}},v.length===0?"Nenhum agente retornado por ctx.agents.snapshot().":"Nenhum agente corresponde ao filtro atual."):te.map(Fe)),ue.length>0&&o("div",{"data-agents-unused-group":"true",style:{borderTop:"1px solid var(--border-primary, var(--nm-border))"}},o("button",{type:"button","data-agents-unused-toggle":"true","aria-expanded":we?"true":"false",onClick:()=>V(X=>!X),style:{width:"100%",display:"flex",alignItems:"center",justifyContent:"space-between",padding:"11px 14px",border:"none",backgroundColor:"transparent",color:"var(--text-secondary, var(--nm-fg-secondary))",fontSize:"12.5px",fontWeight:500,cursor:"pointer",textAlign:"left"}},o("span",{className:"nm-num"},`Sem uso nos \xFAltimos 30 dias (${ue.length})`),o("span",{style:{color:"var(--affordance-accent-prominent, var(--nm-primary-text))",fontWeight:600}},we?"Ocultar":"Mostrar")),we&&o("div",{className:"nm-agents-list",role:"list","data-agents-unused-list":"true",style:{borderTop:"1px solid var(--border-primary, var(--nm-border))"}},ue.map(Fe)))),o(n,{target:H,onClose:()=>M(null)}))}}function di(a){const t=a.errorCause||a.reason||"",e=ko(t,a.httpStatus),o=a.errorCause?a.errorCause:ir(a.errorKind,a.reason,e);return a.errorKind!=="unknown"&&a.errorKind!=="ok"?{badge:e?`HTTP ${e} \xB7 ${a.errorKind}`:a.errorKind,detail:o}:e?{badge:`HTTP ${e}`,detail:o}:/manual/i.test(t)?{badge:"manual",detail:o}:{badge:"erro",detail:o}}const Ll={enabled:!0,wakeOnFailover:!0,notifyOnFailover:!0,benchIntervalMin:30,pollIntervalSec:12},Rl={ok:0,weekly_limit:60*60*1e3,not_found:120*60*1e3,auth_error:120*60*1e3,malformed_tool:30*60*1e3,stream_cut:10*60*1e3,rate_limit:10*60*1e3,server_error:10*60*1e3,timeout:5*60*1e3,unknown:10*60*1e3},ql="nexusmind_quarantine_v1",jl="nexusmind_failover_log_v1",Bl="nexusmind_autopilot_cfg_v1",wp="/Users/heltonfraga/.buzz/.scratch/nexusmind-failover-log.json";function _n(){var a,t;try{const e=(t=(a=globalThis?.localStorage)==null?void 0:a.getItem)==null?void 0:t.call(a,Bl);if(!e)return{...Ll};const o=JSON.parse(e);return{enabled:o?.enabled!==!1,wakeOnFailover:o?.wakeOnFailover!==!1,notifyOnFailover:o?.notifyOnFailover!==!1,benchIntervalMin:Math.max(5,Math.min(240,Number(o?.benchIntervalMin||30))),pollIntervalSec:Math.max(5,Math.min(120,Number(o?.pollIntervalSec||12)))}}catch{return{...Ll}}}function _p(a){var t,e;try{(e=(t=globalThis?.localStorage)==null?void 0:t.setItem)==null||e.call(t,Bl,JSON.stringify(a))}catch{}}function Jt(a=Date.now()){var t,e;try{const o=(e=(t=globalThis?.localStorage)==null?void 0:t.getItem)==null?void 0:e.call(t,ql);if(!o)return{};const n=JSON.parse(o);if(!n||typeof n!="object")return{};const r={};for(const[i,l]of Object.entries(n)){const d=Date.parse(l?.expiresAt||"");Number.isFinite(d)&&d>a&&(r[i]=l)}return r}catch{return{}}}function ui(a){var t,e;try{(e=(t=globalThis?.localStorage)==null?void 0:t.setItem)==null||e.call(t,ql,JSON.stringify(a))}catch{}}function Kl(a,t,e,o,n,r=Date.now()){const i=Ca(e,o),l=Rl[i]||Rl.unknown,d=Jt(r),s=d[a],c={model:a,group:t,reason:String(e||i).slice(0,180),errorKind:i,quarantinedAt:new Date(r).toISOString(),expiresAt:new Date(r+l).toISOString(),hitCount:(s?.hitCount||0)+1,lastAgent:n||s?.lastAgent};return d[a]=c,ui(d),c}function ci(a){if(!a)return ui({}),{};const t=Jt();return delete t[a],ui(t),t}function Oo(){var a,t;try{const e=(t=(a=globalThis?.localStorage)==null?void 0:a.getItem)==null?void 0:t.call(a,jl);if(!e)return[];const o=JSON.parse(e);return Array.isArray(o)?o:[]}catch{return[]}}async function Wl(a,t){var e,o;const n=Oo(),r=[t,...n].slice(0,60);try{(o=(e=globalThis?.localStorage)==null?void 0:e.setItem)==null||o.call(e,jl,JSON.stringify(r))}catch{}const i=a?.host;if(typeof i?.writeFile=="function")try{await i.writeFile(wp,JSON.stringify({updatedAt:new Date().toISOString(),events:r},null,2))}catch{}return r}function Gl(a){var t,e,o,n,r;const i=a.vipPolicy||sa(),l=a.qualityBench||Ba(),d=a.quarantines||Jt(),s=a.disabledModels||[],c=la(a.agentName,i),m=String(a.currentModel||"").trim().toLowerCase(),p=h=>!!d[h],u=h=>{const C=l[h];return!!(C&&!C.online)};if(c){const h=Array.from(new Set([...i.vipFallbackChain||[],...i.vipModels||[]])).filter(_=>{if(!_||ft(_)||_.toLowerCase()===m)return!1;const T=At(_,a.groups);return!(qa(_,T?.id,i,s)==="blocked"||p(_)||u(_))}),C=_=>_.sort((T,z)=>{const N=l[T],E=l[z],R=(N!=null&&N.toolCallOk?50:0)+(N?.qualityScore??0);return(E!=null&&E.toolCallOk?50:0)+(E?.qualityScore??0)-R}),b=h.filter(_=>!Wt(_));if(b.length>0){C(b);const _=b[0],T=At(_,a.groups);return{ok:!0,isVip:!0,model:_,group:T?.id||"nexusmind_anthropic",score:((t=l[_])==null?void 0:t.qualityScore)??95,reason:`Failover VIP pago para ${a.agentName}: ${_} (${T?.id||"vip"}).`}}const w=(((e=a.rankingSnapshot)==null?void 0:e.models)||[]).filter(_=>{var T;const z=String(_?.model||"").trim();if(!z||z.toLowerCase()===m||ft(z)||Wt(z)||_.isDisabled||_.online===!1||p(z)||u(z))return!1;const N=_.group||((T=At(z,a.groups))==null?void 0:T.id);if(qa(z,N,i,s)==="blocked")return!1;const E=l[z];return!!(_.evalApproved===!0||_.toolCallOk===!0||E&&E.online&&E.toolCallOk===!0)}).sort((_,T)=>(T.score||0)-(_.score||0));if(w.length>0){const _=w[0];return{ok:!0,isVip:!0,model:_.model,group:_.group||((o=At(_.model,a.groups))==null?void 0:o.id)||"nexusmind_openai",score:_.score??90,reason:`Failover VIP (pago alternativo) para ${a.agentName}: ${_.model}.`}}if(h.length>0){C(h);const _=h[0],T=At(_,a.groups);return{ok:!0,isVip:!0,model:_,group:T?.id||"nexusmind_openai",score:((n=l[_])==null?void 0:n.qualityScore)??70,reason:`Failover VIP de conting\xEAncia (0 pagos dispon\xEDveis) para ${a.agentName}: ${_}.`}}return{ok:!1,isVip:!0,model:null,group:null,score:null,reason:`Nenhum modelo VIP pago saud\xE1vel dispon\xEDvel para ${a.agentName} (prote\xE7\xE3o anti-downgrade ativa).`}}const g=[],y=new Set,v=(h,C,b,w)=>{var _;const T=String(h||"").trim();if(!T||y.has(T.toLowerCase())||T.toLowerCase()===m||ft(T))return;y.add(T.toLowerCase());const z=C||((_=At(T,a.groups))==null?void 0:_.id)||"nexusmind_openai";if(qa(T,z,i,s)!=="auto"||p(T)||u(T))return;const N=l[T],E=!!(w===!0||N&&N.online&&N.toolCallOk===!0);if(N&&N.toolCallOk===!1)return;const R=E?40:0,A=N?N.qualityScore*.65+b*.35:b;g.push({model:T,group:z,score:Number((A+R).toFixed(1)),toolCallOk:N?N.toolCallOk:E?!0:null,evalApproved:E})};for(const h of((r=a.rankingSnapshot)==null?void 0:r.models)||[])h.isDisabled||h.online===!1||v(h.model,h.group,h.score,!!(h.evalApproved??h.toolCallOk));const f=g.some(h=>h.evalApproved);if(!f)for(const h of Object.values(a.groups))h!=null&&h.defaultModel&&v(h.defaultModel,h.id,65,!1);const x=f?g.filter(h=>h.evalApproved):g;x.sort((h,C)=>h.evalApproved!==C.evalApproved?h.evalApproved?-1:1:h.toolCallOk===!0!=(C.toolCallOk===!0)?h.toolCallOk===!0?-1:1:C.score-h.score);const S=x[0];return S?{ok:!0,isVip:!1,model:S.model,group:S.group,score:S.score,reason:`Failover Eval-First para ${a.agentName}: ${S.model} (${S.group}, score ${S.score}${S.evalApproved?" \xB7 Eval \u2713":""}).`}:{ok:!1,isVip:!1,model:null,group:null,score:null,reason:`Nenhum modelo 'auto' aprovado no Eval e fora de quarentena dispon\xEDvel para ${a.agentName}.`}}async function Sp(a,t,e,o,n){if(!o.ok||!o.model)return o;const r=a?.decisions;if(typeof r?.decide!="function")return o;const i=(n?.models||[]).filter(l=>!l.isDisabled&&l.online!==!1&&(l.evalApproved===!0||l.toolCallOk===!0)).filter(l=>e?l.accessMode!=="blocked":l.accessMode==="auto"||!l.autoAssignBlocked).slice(0,3);if(i.length<2)return o;try{const l=await r.decide({question:`Entre estes modelos j\xE1 aprovados no Eval, qual escolher para o failover do agente ${t} (${e?"VIP/Estrat\xE9gico":"Execu\xE7\xE3o"})?`,options:i.map(c=>`${c.model} (${c.group}, evalScore=${c.score}, lat=${c.pingLatencyMs??"?"}ms)`)}),d=String(l?.choice||l?.decision||l?.option||"").toLowerCase(),s=i.find(c=>d.includes(String(c.model||"").toLowerCase()));if(s&&s.model!==o.model)return{...o,model:s.model,group:s.group,score:s.score,reason:`${o.reason} [Decision API \u2192 ${s.model}]`}}catch{}return o}async function Do(a,t,e){var o,n,r,i,l;const d=a?.agents,s=((o=d?.snapshot)==null?void 0:o.call(d))||{},c=[...s.running||[],...s.agents||[]],m=String(e.agentKeyOrName||"").trim().toLowerCase(),p=c.find(N=>String(N?.key||"").toLowerCase()===m||String(N?.name||"").toLowerCase()===m||String(N?.name||"").toLowerCase().includes(m)),u=p?.name||e.agentKeyOrName,g=p?.key||e.agentKeyOrName,y=((n=p?.config)==null?void 0:n.model)||null,v=((r=p?.config)==null?void 0:r.provider)||((i=At(y||"",t))==null?void 0:i.id)||"nexusmind_openai",f=e.vipPolicy||sa(),x=la(u,f),S=ko(e.errorText,e.httpStatus),h=e.errorText?Ca(e.errorText,S):"unknown",C=ir(h,e.errorText||"Failover acionado manualmente",S);if(String(v).toLowerCase()==="nexusmind_router"||String(y||"").toLowerCase().startsWith("tier/")){const N={id:`fo_${Date.now()}_${Math.random().toString(36).slice(2,7)}`,timestamp:new Date().toISOString(),agentKey:g,agentName:u,isVip:x,fromModel:y,toModel:y,toGroup:"nexusmind_router",reason:e.errorText||"Roteador local ativo",httpStatus:S,errorKind:h,errorCause:C,trigger:e.trigger,applied:!1,wokeAgent:!1,note:`${u} j\xE1 est\xE1 protegido pelo Roteador Local (nexusmind_router/${y}); failover tratado in-flight.`};return await Wl(a,N),N}y&&e.errorText&&Kl(y,v,e.errorText,e.httpStatus,u);let b=Gl({agentName:u,currentModel:y,rankingSnapshot:e.rankingSnapshot,vipPolicy:f,qualityBench:e.qualityBench,disabledModels:e.disabledModels,groups:t});b=await Sp(a,u,x,b,e.rankingSnapshot);let w=!1,_=!1,T=b.reason;if(b.ok&&b.model&&p&&typeof d?.save=="function")try{const N={...p.config&&typeof p.config=="object"?p.config:{},model:b.model,provider:b.group||"nexusmind_openai"};if(await d.save(p.key,{config:N}),w=!0,e.wakeAfter&&typeof d?.wake=="function")try{await d.wake(p.key),_=!0}catch{}if(e.notify&&typeof((l=a?.notifications)==null?void 0:l.send)=="function")try{a.notifications.send({title:x?`Failover VIP \xB7 ${u}`:`Failover Autom\xE1tico \xB7 ${u}`,body:`${y||"anterior"} \u2192 ${b.model} (${h})`})}catch{}}catch(N){T=`Falha ao salvar agente: ${N?.message||N}`}else p||(T=`Agente '${e.agentKeyOrName}' n\xE3o encontrado no Buzz.`);const z={id:`fo_${Date.now()}_${Math.random().toString(36).slice(2,7)}`,timestamp:new Date().toISOString(),agentKey:g,agentName:u,isVip:x,fromModel:y,toModel:b.model,toGroup:b.group,reason:e.errorText||"Failover acionado manualmente",httpStatus:S,errorKind:h,errorCause:C,trigger:e.trigger,applied:w,wokeAgent:_,note:T};await Wl(a,z);try{const N=globalThis;typeof N?.dispatchEvent=="function"&&typeof N?.CustomEvent=="function"&&N.dispatchEvent(new N.CustomEvent("nexusmind.failover.completed",{detail:z}))}catch{}return z}function Vl(a){var t,e,o,n,r;const i=[],l=(e=(t=a?.relay)==null?void 0:t.snapshot)==null?void 0:e.call(t),d=(o=l?.session)==null?void 0:o.agentActivity;if(!d||typeof d!="object")return i;const s=((r=(n=a?.agents)==null?void 0:n.snapshot)==null?void 0:r.call(n))||{},c=[...s.running||[],...s.agents||[]],m=new Map;for(const u of c)u!=null&&u.pubkey&&m.set(String(u.pubkey).toLowerCase(),u),u!=null&&u.key&&m.set(String(u.key).toLowerCase(),u);const p=d instanceof Map?Array.from(d.entries()):Object.entries(d);for(const[u,g]of p){const y=Array.isArray(g)?g:g&&typeof g=="object"?[g]:[];for(const v of y){const f=String(v?.error||v?.statusText||v?.message||"");if(!(v?.status==="error"||/ran into this error|weekly limit|malformed_function_call|stream ended|resource not found \(404\)|http 429|50[234]/i.test(f))||!f)continue;const x=Ca(f);if(x==="ok"||x==="unknown")continue;const S=String(v?.agentPubkey||v?.pubkey||u||"").toLowerCase(),h=m.get(S),C=h?.key||u,b=h?.name||v?.agentName||u,w=String(v?.turnId||v?.id||v?.updatedAt||""),_=`${C}:${x}:${w||f.slice(0,48)}`;i.push({agentKey:C,agentName:b,errorText:f.slice(0,220),errorKind:x,signature:_})}}return i}function Hl(a={}){const t=String(a.monitorHealth||"").trim().toLowerCase(),e=a.routerHealth,o=a.profileStatus,n=a.dashboardStatus,r=Number(a.modelsCount||0);return t==="critical"||t==="down"||t==="outage"?{state:"down",label:"Fora do ar",tone:"danger",title:"Monitor de canais em estado cr\xEDtico"}:e&&e.ok===!1&&o!=="live"&&n!=="live"?{state:"down",label:"Fora do ar",tone:"danger",title:"Roteador local indispon\xEDvel"}:o==="error"&&n==="error"||a.hasError&&o!=="live"&&n!=="live"&&r===0?{state:"down",label:"Fora do ar",tone:"danger",title:"Gateway sem resposta"}:t==="warning"||t==="degraded"||e&&typeof e.openCircuits=="number"&&e.openCircuits>0||o==="stale"||n==="stale"||o==="error"||n==="error"||a.hasError?{state:"degraded",label:"Inst\xE1vel",tone:"warn",title:"Alguns canais ou dados est\xE3o degradados"}:t==="healthy"||t==="ok"||e?.ok===!0||o==="live"||n==="live"||r>0?{state:"ok",label:"Gateway no ar",tone:"ok",title:"Gateway operacional"}:{state:"checking",label:"Verificando",tone:"neutral",title:"Consultando estado do gateway"}}function Jl(a,t){const e=a.createElement;return e("span",{className:"nm-health-pill","data-health":t.state,"data-tone":t.tone,title:t.title||t.label},e("i",{className:"nm-led","data-tone":t.tone,"aria-hidden":"true"}),e("span",null,t.label))}function Ql(a,t){var e,o;const n=a.createElement,r=(e=t.hostUI)==null?void 0:e.PanelHeader,i=(o=t.hostUI)==null?void 0:o.Tabs,l=t.tabVariant??"segmented",d=typeof i=="function"&&t.tabsStyle!=="v3",s=t.tabs.map(g=>({value:g.id,label:g.count!==void 0&&g.count!==null&&g.count!==""?`${g.label} (${g.count})`:g.label,disabled:g.disabled})),c=d?n(i,{value:t.activeTab,items:s,label:t.navLabel??t.title,onValueChange:t.onTabChange,variant:l}):n("nav",{className:"nm-tabs",role:"tablist","aria-label":t.navLabel??t.title,"data-variant":l},t.tabs.map(g=>{const y=t.activeTab===g.id,v=g.count!==void 0&&g.count!==null&&g.count!=="";return n("button",{key:g.id,type:"button",role:"tab","aria-selected":y?"true":"false",className:"nm-tab","data-active":y?"true":"false",disabled:!!g.disabled,onClick:()=>t.onTabChange(g.id)},g.label,v?n("span",{className:"nm-tab-count nm-num"},String(g.count)):null)})),m=n("span",{className:"nm-brand"},t.icon?n("span",{className:"nm-brand-mark","aria-hidden":"true"},t.icon):null,n("span",{className:"nm-shell-title"},t.title),t.statusBadge??null),p=typeof r=="function"?n(r,{title:m,actions:t.actions,variant:t.headerVariant??"default"}):n("header",{className:"nm-shell-header nm-top","data-shell-mode":"fallback"},n("div",{className:"nm-brand"},t.icon?n("span",{className:"nm-brand-mark","aria-hidden":"true"},t.icon):null,n("h1",{className:"nm-shell-title"},t.title),t.statusBadge??null),t.actions?n("div",{className:"nm-shell-actions"},t.actions):null),u=d?n("div",{className:"nm-shell-nav-wrap"},c):c;return n("div",{className:"nm-shell","data-host-ui-header":typeof r=="function"?"true":"false","data-host-ui-tabs":d?"true":"false"},p,u,t.banner??null,n("div",{className:"nm-shell-body"},t.children))}const Np="https://nexusmind.digital",Sn=`${Np}/redeem`,Xl="overview";function pi(a){const t=Number.isFinite(a)?a:0;return new Intl.NumberFormat("pt-BR",{style:"currency",currency:"USD",minimumFractionDigits:2,maximumFractionDigits:2}).format(t).replace(/\u00a0/g," ")}function Yl(a={}){const t=Number(a.activeModelsCount||0),e=Number(a.agentsCount||0);return[{id:"overview",label:"Vis\xE3o geral"},{id:"usage",label:"Uso"},{id:"models",label:"Modelos",count:t>0?t:void 0},{id:"routing",label:"Roteamento"},{id:"quality",label:"Qualidade"},{id:"agents",label:"Agentes",count:e>0?e:void 0},...a.devShowcaseEnabled?[{id:"showcase",label:"Vitrine (dev)"}]:[]]}function Zl(a,t){const e=a.createElement;return e("div",{className:"nm-status-border","data-status":t.status,"data-pulse":t.pulse?"true":"false",role:t.ariaLabel?"region":void 0,"aria-label":t.ariaLabel,style:t.padding?{padding:t.padding}:void 0},t.children)}function Za(a,t){const e=a.createElement,o=t.kind??"custom",n=t.tone??"neutral";return e("span",{className:"nm-metric-chip","data-kind":o,"data-tone":n,title:t.title??`${t.label}: ${t.value}`},e("span",{className:"nm-metric-chip-label"},t.label),e("span",{className:"nm-metric-chip-val"},t.value))}function mi(a="accent"){switch(a){case"ok":return"var(--nm-ok)";case"warn":return"var(--nm-warn)";case"danger":return"var(--nm-danger)";case"info":return"var(--nm-info)";default:return"var(--nm-primary)"}}function ed(a,t){const e=a.createElement,o=Math.max(40,t.width??112),n=Math.max(16,t.height??28),r=2,i=(t.values||[]).filter(f=>typeof f=="number"&&Number.isFinite(f)),l=mi(t.tone);if(i.length===0)return e("svg",{className:"nm-sparkline",viewBox:`0 0 ${o} ${n}`,width:o,height:n,role:"img","aria-label":t.ariaLabel??"Sem dados"},e("line",{x1:r,y1:n/2,x2:o-r,y2:n/2,stroke:"var(--nm-border-strong)",strokeWidth:1.25,strokeDasharray:"3 3"}));const d=Math.min(...i),s=Math.max(...i)-d||1,c=o-r*2,m=n-r*2,p=i.map((f,x)=>{const S=i.length===1?o/2:r+x/(i.length-1)*c,h=r+(1-(f-d)/s)*m;return[Number(S.toFixed(2)),Number(h.toFixed(2))]}),u=p.map(([f,x],S)=>`${S===0?"M":"L"}${f} ${x}`).join(" "),g=p[p.length-1],y=p[0],v=p.length>1?`${u} L${g[0]} ${n-r} L${y[0]} ${n-r} Z`:"";return e("svg",{className:"nm-sparkline",viewBox:`0 0 ${o} ${n}`,width:o,height:n,role:"img","aria-label":t.ariaLabel??"Tend\xEAncia"},v&&e("path",{d:v,fill:l,fillOpacity:.14}),p.length>1&&e("path",{d:u,fill:"none",stroke:l,strokeWidth:1.75,strokeLinecap:"round",strokeLinejoin:"round"}),e("circle",{cx:g[0],cy:g[1],r:2.3,fill:l}))}let Cp=0;function td(a,t){const e=a.createElement,o=Math.max(120,t.width??360),n=Math.max(64,t.height??110),r=6,i=8,l=(t.points||[]).filter(b=>b&&typeof b.value=="number"&&Number.isFinite(b.value)),d=mi(t.tone),s=t.formatValue??(b=>String(b));if(l.length===0)return e("div",{className:"nm-area-chart","data-empty":"true"},e("div",{className:"nm-kpi-sub"},"Sem pontos para exibir."));const c=l.map(b=>b.value),m=Math.min(...c),p=Math.max(...c),u=p-m||1,g=o-r*2,y=n-i*2,v=l.map((b,w)=>{const _=l.length===1?o/2:r+w/(l.length-1)*g,T=i+(1-(b.value-m)/u)*y;return[Number(_.toFixed(2)),Number(T.toFixed(2)),b]}),f=v.map(([b,w],_)=>`${_===0?"M":"L"}${b} ${w}`).join(" "),x=v[0],S=v[v.length-1],h=v.length>1?`${f} L${S[0]} ${n-i} L${x[0]} ${n-i} Z`:"",C=`nm-area-grad-${++Cp}`;return e("div",{className:"nm-area-chart"},e("svg",{className:"nm-area-chart-svg",viewBox:`0 0 ${o} ${n}`,role:"img","aria-label":t.ariaLabel??"Gr\xE1fico de \xE1rea"},e("defs",null,e("linearGradient",{id:C,x1:"0",y1:"0",x2:"0",y2:"1"},e("stop",{offset:"0%",style:{stopColor:d,stopOpacity:.24}}),e("stop",{offset:"100%",style:{stopColor:d,stopOpacity:0}}))),[0,.5,1].map((b,w)=>e("line",{key:w,x1:r,y1:Number((i+b*y).toFixed(2)),x2:o-r,y2:Number((i+b*y).toFixed(2)),stroke:"var(--nm-border)",style:{strokeWidth:1}})),h&&e("path",{d:h,fill:`url(#${C})`}),v.length>1&&e("path",{d:f,fill:"none",stroke:d,style:{strokeWidth:2,strokeLinecap:"round",strokeLinejoin:"round"}}),v.map(([b,w,_],T)=>e("circle",{key:`${_.label}-${T}`,cx:b,cy:w,r:T===v.length-1?3.5:2,fill:T===v.length-1?"var(--nm-card-bg, var(--bg-panel, Canvas))":d,stroke:T===v.length-1?d:void 0,style:T===v.length-1?{strokeWidth:2}:void 0}))),e("div",{className:"nm-area-chart-axis"},e("span",null,l[0].label),e("span",null,`m\xEDn ${s(m)} \xB7 m\xE1x ${s(p)}`),e("span",null,l[l.length-1].label)))}function Nn(a,t){const e=a.createElement,o=t.items||[];if(o.length===0)return e("div",{className:"nm-bar-list","data-empty":"true"},e("div",{className:"nm-kpi-sub"},"Sem itens para listar."));const n=Math.max(t.maxValue??0,...o.map(r=>Number.isFinite(r.value)?r.value:0),1);return e("div",{className:"nm-bar-list",role:"list","aria-label":t.ariaLabel??"Lista de barras"},o.map((r,i)=>{const l=Math.max(0,Math.min(100,Math.max(0,r.value)/n*100)),d=mi(r.tone);return e("div",{key:r.id??`${r.label}-${i}`,className:"nm-bar-list-item",role:"listitem"},e("div",{className:"nm-bar-list-head"},e("span",{className:"nm-bar-list-label",style:r.leading?{display:"inline-flex",alignItems:"center",gap:"6px",minWidth:0}:void 0},r.leading||null,e("span",{style:{overflow:"hidden",textOverflow:"ellipsis"}},r.label)),e("span",{className:"nm-bar-list-val",style:r.secondaryLabel?{display:"inline-flex",alignItems:"baseline",gap:"8px",flexWrap:"wrap",justifyContent:"flex-end"}:void 0},e("span",null,r.valueLabel??String(r.value)),r.secondaryLabel?e("span",{className:"nm-bar-list-secondary","data-bar-secondary":"true",style:{fontSize:"11px",fontWeight:400,color:"var(--nm-muted)"}},r.secondaryLabel):null)),e("svg",{viewBox:"0 0 100 6",width:"100%",height:6,preserveAspectRatio:"none","aria-hidden":"true"},e("rect",{x:0,y:0,width:100,height:6,rx:3,fill:"var(--nm-surface)"}),e("rect",{x:0,y:0,width:Number(l.toFixed(2)),height:6,rx:3,fill:d})))}))}let gi=0;function eo(a){gi+=1;const t=String(a||"").replace(/[^a-zA-Z0-9_-]/g,"");return t?`nm-trend-grad-${t}-${gi}`:`nm-trend-grad-${gi}`}function Mp(a){return a==="ok"?"var(--nm-ok)":a==="warn"?"var(--nm-warn)":a==="danger"?"var(--nm-danger)":a==="info"?"var(--nm-info)":"var(--ov-accent, var(--affordance-accent-prominent, var(--nm-primary, AccentColor)))"}function fi(a){const t=a.createElement;return function(e){var o,n;const r=typeof a.useId=="function"?a.useId():"",i=typeof a.useMemo=="function"?a.useMemo(()=>eo(r),[]):eo(r),[l,d]=a.useState(null),s=(e.points||[]).filter(j=>j&&typeof j.value=="number"&&Number.isFinite(j.value));if(s.length===0)return t("div",{className:"ov-chart-empty",...e.wrapperAttr||{}},e.emptyLabel||"Sem s\xE9rie temporal dispon\xEDvel para o per\xEDodo.");const c=Math.max(160,e.width??680),m=Math.max(80,e.height??160),p=6,u=6,g=18,y=18,v=c-p-u,f=m-g-y,x=e.accentColor||Mp(e.tone),S=e.panelBgColor||"var(--ov-bg-panel, var(--nm-card-bg, var(--bg-panel, Canvas)))",h=e.gridColor||"var(--ov-border, var(--nm-border, var(--border-primary)))",C=e.mutedColor||"var(--ov-fg-ter, var(--nm-muted, var(--text-tertiary)))",b=e.borderStrongColor||"var(--ov-border-strong, var(--nm-border-strong, var(--border-prominent)))",w=e.surfaceInsetColor||"var(--ov-surface-inset, var(--nm-surface-inset, var(--surface-inset, Canvas)))",_=s.map(j=>j.value),T=typeof e.avgValue=="number"&&Number.isFinite(e.avgValue)&&e.avgValue>0?e.avgValue:null,z=Math.max(..._,T??0,.01),N=s.map((j,se)=>{const ne=s.length===1?p+v/2:p+se/(s.length-1)*v,te=g+f-j.value/z*f;return{x:ne,y:te,pt:j}}),E=N[N.length-1],R=!!(E!=null&&E.pt.isPartialToday&&N.length>=2),A=R?N.slice(0,-1):N,I=R?N[N.length-2]:null,$=R?E:null,k=A.map((j,se)=>`${se===0?"M":"L"}${j.x.toFixed(1)},${j.y.toFixed(1)}`).join(" "),O=A.length>0?A:N,F=(g+f).toFixed(1),H=O.length>=2?`${O.map((j,se)=>`${se===0?"M":"L"}${j.x.toFixed(1)},${j.y.toFixed(1)}`).join(" ")} L${O[O.length-1].x.toFixed(1)},${F} L${O[0].x.toFixed(1)},${F} Z`:"",M=T!==null?g+f-T/z*f:null,L=l!==null&&l>=0&&l<N.length?l:null,V=L!==null?N[L]:null,re=N.length-1,K=L!==null?L:re,q=N[K],oe="var(--ov-fg, var(--nm-fg, var(--text-primary)))",U=j=>se=>{const ne=se?.key;ne==="ArrowLeft"?(typeof se?.preventDefault=="function"&&se.preventDefault(),d(Math.max(0,j-1))):ne==="ArrowRight"?(typeof se?.preventDefault=="function"&&se.preventDefault(),d(Math.min(N.length-1,j+1))):ne==="Home"?(typeof se?.preventDefault=="function"&&se.preventDefault(),d(0)):ne==="End"?(typeof se?.preventDefault=="function"&&se.preventDefault(),d(N.length-1)):ne==="Escape"&&(typeof se?.preventDefault=="function"&&se.preventDefault(),d(null))},J=((o=s[0])==null?void 0:o.label)||"",Q=s.length>=3&&((n=s[Math.floor(s.length/2)])==null?void 0:n.label)||"",le=E!=null&&E.pt.isPartialToday?"hoje, parcial":E?.pt.label||"",be=s.length>1?v/(s.length-1):v;return t("div",{className:"ov-chart-wrap","data-active-index":L!==null?String(L):"",style:{position:"relative",display:"flex",flexDirection:"column",gap:e.fixedReadout?"10px":"0px",width:"100%",minWidth:0},onMouseLeave:()=>d(null),...e.wrapperAttr||{}},e.fixedReadout&&q&&t("div",{className:"nm-trend-sync-readout","data-sync-readout":"true","data-readout-mode":L!==null?"hover":"default","data-readout-index":String(K),role:"status","aria-live":"polite",style:{display:"flex",flexWrap:"wrap",alignItems:"center",justifyContent:"space-between",gap:"10px",minHeight:"38px",boxSizing:"border-box",padding:"8px 12px",borderRadius:"10px",background:w,border:`1px solid ${b}`,fontSize:"12px",lineHeight:"1.25",fontVariantNumeric:"tabular-nums"}},t("span",{"data-sync-readout-date":"true",style:{fontWeight:600,color:oe,minWidth:"136px",whiteSpace:"nowrap",fontVariantNumeric:"tabular-nums"}},q.pt.tooltipTitle||(q.pt.isPartialToday?`${q.pt.label} (hoje, parcial)`:q.pt.label)),t("div",{style:{display:"flex",flexWrap:"wrap",alignItems:"center",gap:"14px"}},t("span",{"data-sync-metric":e.readoutMetricId||"value",style:{display:"inline-flex",alignItems:"center",gap:"6px",color:oe,whiteSpace:"nowrap"}},t("span",{"aria-hidden":"true",style:{width:"8px",height:"8px",borderRadius:"999px",background:x,display:"inline-block",flexShrink:0}}),e.readoutMetricLabel?t("span",{style:{color:C}},e.readoutMetricLabel):null,t("strong",{"data-sync-metric-value":e.readoutMetricId||"value",style:{display:"inline-block",minWidth:"60px",textAlign:"right",fontWeight:600,fontVariantNumeric:"tabular-nums"}},q.pt.tooltipValue||String(q.pt.value))))),!e.fixedReadout&&V&&t("div",{className:"ov-chart-tooltip","data-chart-tooltip":"true",style:{position:"absolute",top:"6px",right:"8px",background:w,border:`1px solid ${b}`,borderRadius:"10px",padding:"6px 10px",fontSize:"12px",pointerEvents:"none",zIndex:2,fontVariantNumeric:"tabular-nums"}},t("div",{style:{fontWeight:600}},V.pt.tooltipTitle||(V.pt.isPartialToday?`${V.pt.label} (hoje, parcial)`:V.pt.label)),V.pt.tooltipValue&&t("div",null,V.pt.tooltipValue),V.pt.tooltipSub&&t("div",{style:{color:C,fontSize:"11px"}},V.pt.tooltipSub)),t("svg",{className:"ov-chart-svg",style:{width:"100%",height:"auto",display:"block",overflow:"visible"},viewBox:`0 0 ${c} ${m}`,role:"img","aria-label":e.ariaLabel||"Gr\xE1fico de tend\xEAncia"},t("defs",null,t("linearGradient",{id:i,x1:"0",y1:"0",x2:"0",y2:"1"},t("stop",{offset:"0%",stopOpacity:.22,style:{stopColor:x,stopOpacity:.22}}),t("stop",{offset:"100%",stopOpacity:0,style:{stopColor:x,stopOpacity:0}}))),t("line",{x1:p,y1:g+f,x2:c-u,y2:g+f,stroke:h,style:{strokeWidth:1}}),H&&t("path",{d:H,fill:`url(#${i})`}),M!==null&&t("g",{"data-avg-line":"true"},t("line",{x1:p,y1:M.toFixed(1),x2:c-u,y2:M.toFixed(1),stroke:C,style:{strokeWidth:1,strokeDasharray:"4 4",opacity:.75}}),e.avgLabel&&t("text",{x:(c-u-6).toFixed(1),y:Math.max(12,M-5).toFixed(1),textAnchor:"end",style:{textAnchor:"end",fontSize:"10.5px",fill:C}},e.avgLabel)),k&&t("path",{d:k,fill:"none",stroke:x,style:{strokeWidth:2,strokeLinecap:"round",strokeLinejoin:"round"}}),I&&$&&t("g",{"data-partial-today-segment":"true"},t("line",{x1:I.x.toFixed(1),y1:I.y.toFixed(1),x2:$.x.toFixed(1),y2:$.y.toFixed(1),stroke:x,style:{strokeWidth:2,strokeDasharray:"4 4",strokeLinecap:"round"}}),t("circle",{cx:$.x.toFixed(1),cy:$.y.toFixed(1),r:"4",fill:S,stroke:x,style:{strokeWidth:2}})),!R&&E&&t("circle",{cx:E.x.toFixed(1),cy:E.y.toFixed(1),r:"4",fill:S,stroke:x,style:{strokeWidth:2}}),V&&t("g",null,t("line",{x1:V.x.toFixed(1),y1:g,x2:V.x.toFixed(1),y2:g+f,stroke:b,style:{strokeWidth:1,strokeDasharray:"2 2"}}),t("circle",{cx:V.x.toFixed(1),cy:V.y.toFixed(1),r:"4.5",fill:x,stroke:S,style:{strokeWidth:2}})),N.map((j,se)=>t("rect",{key:j.pt.id||`${j.pt.label}-${se}`,"data-area-hit-index":String(se),x:Math.max(0,j.x-be/2).toFixed(1),y:0,width:Math.max(10,be).toFixed(1),height:m,fill:"transparent",style:{cursor:"crosshair"},onMouseEnter:()=>d(se),onFocus:()=>d(se),onKeyDown:U(se),tabIndex:0,"aria-label":j.pt.tooltipValue?`${j.pt.tooltipTitle||j.pt.label}: ${j.pt.tooltipValue}`:j.pt.label}))),t("div",{className:"ov-chart-axis",style:{display:"flex",alignItems:"center",justifyContent:"space-between",fontSize:"11px",color:C,marginTop:"4px",fontVariantNumeric:"tabular-nums"}},t("span",null,J),Q?t("span",null,Q):null,t("span",{style:E!=null&&E.pt.isPartialToday?{color:"var(--ov-fg-sec, var(--nm-fg, inherit))",fontWeight:500}:void 0},le)))}}function ad(a){if(a.accentColor)return a.accentColor;switch(a.tone){case"ok":return"var(--nm-ok)";case"warn":return"var(--nm-warn)";case"danger":return"var(--nm-danger)";case"info":return"var(--nm-info)";default:return"var(--ov-accent, var(--affordance-accent-prominent, var(--nm-primary, AccentColor)))"}}function Ap(a){return a==="ok"?"var(--nm-ok)":a==="warn"?"var(--nm-warn)":"var(--ov-fg-ter, var(--nm-muted, var(--text-tertiary)))"}function od(a){const t=a.createElement;return function(e){var o,n;const r=typeof a.useId=="function"?a.useId():"",i=(e.series||[]).filter(Boolean),l=(e.points||[]).filter(Boolean),d=typeof a.useMemo=="function"?a.useMemo(()=>{const M={};for(const L of i)M[L.id]=eo(`${r}-${L.id}`);return M},[i.map(M=>M.id).join("|")]):(()=>{const M={};for(const L of i)M[L.id]=eo(`${r}-${L.id}`);return M})(),[s,c]=a.useState(null),m=e.activeIndex!==void 0?e.activeIndex:s,p=M=>{e.onActiveIndexChange&&e.onActiveIndexChange(M),e.activeIndex===void 0&&c(M)};if(i.length===0||l.length===0)return t("div",{className:"ov-chart-empty","data-trend-multiples":"true","data-series-count":String(i.length),...e.wrapperAttr||{}},e.emptyLabel||"Sem s\xE9rie temporal dispon\xEDvel para o per\xEDodo.");const u=Math.max(160,e.width??680),g=Math.max(56,e.rowHeight??74),y=6,v=6,f=10,x=10,S=u-y-v,h=g-f-x,C="var(--ov-bg-panel, var(--nm-card-bg, var(--bg-panel, Canvas)))",b="var(--ov-border, var(--nm-border, var(--border-primary)))",w="var(--ov-fg-ter, var(--nm-muted, var(--text-tertiary)))",_="var(--ov-fg, var(--nm-fg, var(--text-primary)))",T="var(--ov-border-strong, var(--nm-border-strong, var(--border-prominent)))",z="var(--ov-surface-inset, var(--nm-surface-inset, var(--surface-inset, Canvas)))",N=m!==null&&m>=0&&m<l.length?m:null,E=l.length-1,R=N!==null?N:E,A=l[R],I=M=>L=>{const V=L?.key;V==="ArrowLeft"?(typeof L?.preventDefault=="function"&&L.preventDefault(),p(Math.max(0,M-1))):V==="ArrowRight"?(typeof L?.preventDefault=="function"&&L.preventDefault(),p(Math.min(l.length-1,M+1))):V==="Home"?(typeof L?.preventDefault=="function"&&L.preventDefault(),p(0)):V==="End"?(typeof L?.preventDefault=="function"&&L.preventDefault(),p(l.length-1)):V==="Escape"&&(typeof L?.preventDefault=="function"&&L.preventDefault(),p(null))},$=((o=l[0])==null?void 0:o.label)||"",k=l.length>=3&&((n=l[Math.floor(l.length/2)])==null?void 0:n.label)||"",O=l[l.length-1],F=O!=null&&O.isPartialToday?"hoje, parcial":O?.label||"",H=l.length>1?S/(l.length-1):S;return t("div",{className:"nm-trend-multiples","data-trend-multiples":"true","data-series-count":String(i.length),"data-active-index":N!==null?String(N):"",role:"group","aria-label":e.ariaLabel||"Tend\xEAncia em pequenos m\xFAltiplos sincronizados",style:{display:"flex",flexDirection:"column",gap:"10px",width:"100%",minWidth:0},onMouseLeave:()=>p(null),...e.wrapperAttr||{}},t("div",{className:"nm-trend-sync-readout","data-sync-readout":"true","data-readout-mode":N!==null?"hover":"default","data-readout-index":String(R),role:"status","aria-live":"polite",style:{display:"flex",flexWrap:"wrap",alignItems:"center",justifyContent:"space-between",gap:"10px",minHeight:"38px",boxSizing:"border-box",padding:"8px 12px",borderRadius:"10px",background:z,border:`1px solid ${T}`,fontSize:"12px",lineHeight:"1.25",fontVariantNumeric:"tabular-nums"}},t("span",{"data-sync-readout-date":"true",style:{fontWeight:600,color:_,minWidth:"136px",whiteSpace:"nowrap",fontVariantNumeric:"tabular-nums"}},A.tooltipTitle||(A.isPartialToday?`${A.label} (hoje, parcial)`:A.label)),t("div",{style:{display:"flex",flexWrap:"wrap",alignItems:"center",gap:"14px"}},i.map(M=>{var L,V;const re=Number(((L=A.values)==null?void 0:L[M.id])??0),K=((V=A.formattedValues)==null?void 0:V[M.id])??M.formatValue(Number.isFinite(re)?re:0),q=ad(M);return t("span",{key:M.id,"data-sync-metric":M.id,style:{display:"inline-flex",alignItems:"center",gap:"6px",color:_,whiteSpace:"nowrap"}},t("span",{"aria-hidden":"true",style:{width:"8px",height:"8px",borderRadius:"999px",background:q,display:"inline-block",flexShrink:0}}),t("span",{style:{color:w}},M.label),t("strong",{"data-sync-metric-value":M.id,style:{display:"inline-block",minWidth:"60px",textAlign:"right",fontWeight:600,fontVariantNumeric:"tabular-nums"}},K))}))),i.map((M,L)=>{const V=ad(M),re=d[M.id]||eo(M.id),K=l.map(we=>{var ke;const Ee=Number(((ke=we.values)==null?void 0:ke[M.id])??0);return Number.isFinite(Ee)?Math.max(0,Ee):0}),q=Math.max(...K,.01),oe=l.map((we,ke)=>{const Ee=l.length===1?y+S/2:y+ke/(l.length-1)*S,Ke=f+h-K[ke]/q*h;return{x:Ee,y:Ke,value:K[ke],pt:we}}),U=oe[oe.length-1],J=!!(U!=null&&U.pt.isPartialToday&&oe.length>=2),Q=J?oe.slice(0,-1):oe,le=J?oe[oe.length-2]:null,be=J?U:null,j=Q.map((we,ke)=>`${ke===0?"M":"L"}${we.x.toFixed(1)},${we.y.toFixed(1)}`).join(" "),se=Q.length>0?Q:oe,ne=(f+h).toFixed(1),te=se.length>=2?`${se.map((we,ke)=>`${ke===0?"M":"L"}${we.x.toFixed(1)},${we.y.toFixed(1)}`).join(" ")} L${se[se.length-1].x.toFixed(1)},${ne} L${se[0].x.toFixed(1)},${ne} Z`:"",ue=m!==null&&oe[m]?oe[m]:null;return t("div",{key:M.id,className:"nm-trend-multiple-row","data-multiple-series":M.id,style:{display:"flex",flexDirection:"column",gap:"4px",paddingTop:L>0?"8px":"0px",borderTop:L>0?`1px solid ${b}`:"none",minWidth:0}},t("div",{className:"nm-trend-multiple-head",style:{display:"flex",alignItems:"baseline",justifyContent:"space-between",flexWrap:"wrap",gap:"8px",fontVariantNumeric:"tabular-nums"}},t("div",{style:{display:"inline-flex",alignItems:"center",gap:"7px"}},t("span",{"aria-hidden":"true",style:{width:"8px",height:"8px",borderRadius:"999px",background:V,display:"inline-block"}}),t("span",{style:{fontSize:"12.5px",fontWeight:600,color:_}},M.label)),t("div",{style:{display:"inline-flex",alignItems:"baseline",gap:"10px"}},t("span",{"data-multiple-total":M.id,style:{fontSize:"14px",fontWeight:600,color:_}},M.totalLabel),M.deltaLabel&&t("span",{"data-multiple-delta":M.id,style:{fontSize:"11.5px",fontWeight:500,color:Ap(M.deltaTone)}},M.deltaLabel))),t("svg",{className:"nm-trend-multiple-svg",style:{width:"100%",height:"auto",display:"block",overflow:"visible"},viewBox:`0 0 ${u} ${g}`,role:"img","aria-label":`${M.label}: ${M.totalLabel}`},t("defs",null,t("linearGradient",{id:re,x1:"0",y1:"0",x2:"0",y2:"1"},t("stop",{offset:"0%",stopOpacity:.22,style:{stopColor:V,stopOpacity:.22}}),t("stop",{offset:"100%",stopOpacity:0,style:{stopColor:V,stopOpacity:0}}))),t("line",{x1:y,y1:f+h,x2:u-v,y2:f+h,stroke:b,style:{strokeWidth:1}}),te&&t("path",{d:te,fill:`url(#${re})`}),j&&t("path",{d:j,fill:"none",stroke:V,style:{strokeWidth:2,strokeLinecap:"round",strokeLinejoin:"round"}}),le&&be&&t("g",{"data-partial-today-segment":"true"},t("line",{x1:le.x.toFixed(1),y1:le.y.toFixed(1),x2:be.x.toFixed(1),y2:be.y.toFixed(1),stroke:V,style:{strokeWidth:2,strokeDasharray:"4 4",strokeLinecap:"round"}}),t("circle",{cx:be.x.toFixed(1),cy:be.y.toFixed(1),r:"3.5",fill:C,stroke:V,style:{strokeWidth:2}})),!J&&U&&t("circle",{cx:U.x.toFixed(1),cy:U.y.toFixed(1),r:"3.5",fill:C,stroke:V,style:{strokeWidth:2}}),ue&&t("g",{"data-sync-cursor":"true"},t("line",{x1:ue.x.toFixed(1),y1:f,x2:ue.x.toFixed(1),y2:f+h,stroke:T,style:{strokeWidth:1,strokeDasharray:"2 2"}}),t("circle",{cx:ue.x.toFixed(1),cy:ue.y.toFixed(1),r:"4",fill:V,stroke:C,style:{strokeWidth:2}})),oe.map((we,ke)=>{var Ee;return t("rect",{key:`${M.id}-${we.pt.id}-${ke}`,"data-multiple-hit-index":String(ke),x:Math.max(0,we.x-H/2).toFixed(1),y:0,width:Math.max(10,H).toFixed(1),height:g,fill:"transparent",style:{cursor:"crosshair"},onMouseEnter:()=>p(ke),onFocus:()=>p(ke),onKeyDown:I(ke),tabIndex:L===0?0:-1,"aria-label":`${M.label} em ${we.pt.tooltipTitle||we.pt.label}: ${((Ee=we.pt.formattedValues)==null?void 0:Ee[M.id])??M.formatValue(we.value)}`})})))}),t("div",{className:"ov-chart-axis","data-shared-time-axis":"true",style:{display:"flex",alignItems:"center",justifyContent:"space-between",fontSize:"11px",color:w,marginTop:"2px",fontVariantNumeric:"tabular-nums"}},t("span",null,$),k?t("span",null,k):null,t("span",{style:O!=null&&O.isPartialToday?{color:"var(--ov-fg-sec, var(--nm-fg, inherit))",fontWeight:500}:void 0},F)))}}function Cn(a,t){const e=a.createElement,o=t.status?"ui-card nm-kpi-tile nm-status-border":"ui-card nm-kpi-tile";return e("div",{className:o,"data-status":t.status},e("div",{className:"nm-kpi-head"},e("span",{className:"nm-kpi-label"},t.label),t.delta&&e("span",{className:"nm-kpi-delta","data-tone":t.deltaTone??"neutral"},t.delta)),e("div",{className:"nm-kpi-val-row"},e("div",{className:"nm-kpi-val"},t.value),t.sparkline?ed(a,t.sparkline):null),t.subtitle?e("div",{className:"nm-kpi-sub"},t.subtitle):null,t.dataAge?ai(a,{...t.dataAge,hostUI:t.hostUI}):null)}function Et(a,t){var e;const o=a.createElement,n=(e=t.hostUI)==null?void 0:e.EmptyState;if(typeof n=="function")return o(n,{icon:t.icon,title:t.title,description:t.description,action:t.action,level:t.level??3});const r=t.level===4?"h4":"h3";return o("div",{className:"nm-empty-state",role:"status"},t.icon?o("div",{className:"nm-empty-icon","aria-hidden":"true"},t.icon):null,o(r,{className:"nm-empty-title"},t.title),t.description?o("p",{className:"nm-empty-desc"},t.description):null,t.action?o("div",null,t.action):null)}function ya(a,t={}){const e=a.createElement,o=Math.max(1,Math.floor(t.count??1)),n=t.width??"100%",r=t.height??14,i=t.radius??8,l=d=>e("span",{key:d,className:"nm-skeleton","aria-hidden":"true",style:{width:typeof n=="number"?`${n}px`:n,height:typeof r=="number"?`${r}px`:r,borderRadius:typeof i=="number"?`${i}px`:i}});return o===1?e("span",{className:"nm-skeleton",role:"status","aria-label":t.ariaLabel??"Carregando",style:{width:typeof n=="number"?`${n}px`:n,height:typeof r=="number"?`${r}px`:r,borderRadius:typeof i=="number"?`${i}px`:i}}):e("div",{role:"status","aria-label":t.ariaLabel??"Carregando",style:{display:"flex",flexDirection:"column",gap:`${t.gap??8}px`,width:"100%"}},Array.from({length:o},(d,s)=>l(s)))}const Tp="nexusmind_dev_showcase";function nd(a){var t,e,o,n;const r=a??(typeof window<"u"?window:null);if(!r)return!1;try{const i=String(((t=r.location)==null?void 0:t.search)||""),l=String(((e=r.location)==null?void 0:e.hash)||"");if(/(?:^|[?&])dev(?:=1|=true|&|$)/i.test(i)||/(?:[?&]|#.*(?:[?&]|\/))dev(?:=1|=true|&|$)/i.test(l))return!0}catch{}try{if(((n=(o=r.localStorage)==null?void 0:o.getItem)==null?void 0:n.call(o,Tp))==="1")return!0}catch{}return!1}const Ip=Object.freeze([180,210,195,160,172,154,148]),zp=Object.freeze([{label:"Ex. T-5",value:42},{label:"Ex. T-4",value:58},{label:"Ex. T-3",value:51},{label:"Ex. T-2",value:74},{label:"Ex. T-1",value:68},{label:"Ex. T0",value:82}]),$p=Object.freeze([{id:"ex-1",label:"Modelo Exemplo A (ilustrativo)",value:86,valueLabel:"86% (exemplo)",tone:"ok"},{id:"ex-2",label:"Modelo Exemplo B (ilustrativo)",value:64,valueLabel:"64% (exemplo)",tone:"accent"},{id:"ex-3",label:"Modelo Exemplo C (ilustrativo)",value:38,valueLabel:"38% (exemplo)",tone:"warn"}]);function rd(a){const t=a.createElement;return function(e){const[o,n]=a.useState("live"),[r,i]=a.useState("ok"),[l,d]=a.useState(!1),s=e.nowMs??Date.now(),c=o==="live"?12e3:o==="stale"?9*6e4:45*6e4,m=s-c,p=ep(e.hostUI??null);return t("div",{className:"nm-shell-body","data-dev-showcase":"true"},t("div",{className:"nm-showcase-banner",role:"note"},t("div",null,t("strong",null,"Vitrine Dev (Design System Nativo Buzz 1.0.14) \u2014 "),t("span",null,"Todos os valores abaixo s\xE3o dados de exemplo ilustrativos para valida\xE7\xE3o visual; nenhuma m\xE9trica real de conta ou gateway \xE9 exibida aqui.")),t("div",{style:{display:"flex",gap:"6px",flexWrap:"wrap",alignItems:"center"}},["live","stale","error"].map(u=>t("button",{key:u,type:"button",className:"nm-btn","data-variant":o===u?"primary":void 0,onClick:()=>n(u)},`DataAge: ${u}`)),t("button",{type:"button",className:"nm-btn","data-variant":l?"soft":void 0,onClick:()=>d(u=>!u)},l?"Mostrar conte\xFAdo":"Simular Skeleton"))),l?t("div",{className:"nm-kpi-grid"},[0,1,2].map(u=>t("div",{key:u,className:"ui-card-pad"},ya(a,{count:3,height:14,gap:10})))):t("div",{className:"nm-kpi-grid"},Cn(a,{label:"EXEMPLO \xB7 LAT\xCANCIA P50",value:"148 ms",delta:"-12% (ex.)",deltaTone:"ok",subtitle:"Dado ilustrativo de demonstra\xE7\xE3o",sparkline:{values:Ip,tone:"ok",ariaLabel:"Sparkline de exemplo"},dataAge:{source:"exemplo",updatedAt:m,state:o,nowMs:s},status:"ok",hostUI:e.hostUI}),Cn(a,{label:"EXEMPLO \xB7 TAXA DE SUCESSO",value:"98.4%",delta:"est\xE1vel (ex.)",deltaTone:"info",subtitle:"Dado ilustrativo de demonstra\xE7\xE3o",sparkline:{values:[96,97,98,97.5,98.4],tone:"info",ariaLabel:"Sparkline de exemplo"},dataAge:{source:"exemplo",updatedAt:m,state:o,nowMs:s},status:"degraded",hostUI:e.hostUI}),Cn(a,{label:"EXEMPLO \xB7 CUSTO ESTIMADO",value:"$0.0042",delta:"amostra",deltaTone:"warn",subtitle:"Dado ilustrativo de demonstra\xE7\xE3o",sparkline:{values:[50,48,45,44,42],tone:"accent",ariaLabel:"Sparkline de exemplo"},dataAge:{source:"exemplo",updatedAt:m,state:o,nowMs:s},status:"failover",hostUI:e.hostUI})),t("div",{className:"nm-showcase-grid"},Zl(a,{status:r,pulse:r==="failover",padding:"14px 16px",ariaLabel:"Exemplo StatusBorder",children:t("div",{style:{display:"flex",flexDirection:"column",gap:"10px"}},t("div",{style:{display:"flex",alignItems:"center",justifyContent:"space-between",gap:"8px",flexWrap:"wrap"}},t("span",{className:"nm-kpi-label"},`EXEMPLO \xB7 STATUSBORDER (${r})`),t("div",{style:{display:"flex",gap:"4px",flexWrap:"wrap"}},["ok","degraded","failover","idle"].map(u=>t("button",{key:u,type:"button",className:"nm-seg-btn","data-active":r===u?"true":"false",onClick:()=>i(u)},u)))),t("div",{style:{display:"flex",gap:"6px",flexWrap:"wrap"}},Za(a,{kind:"latency",label:"Lat\xEAncia (ex.)",value:"148ms",tone:"ok"}),Za(a,{kind:"success",label:"Sucesso (ex.)",value:"98.4%",tone:"info"}),Za(a,{kind:"cost",label:"Custo (ex.)",value:"$0.004",tone:"warn"}),Za(a,{kind:"custom",label:"Fallback (ex.)",value:"1 hop",tone:"danger"})),ai(a,{source:"vitrine-exemplo",updatedAt:m,state:o,nowMs:s,hostUI:e.hostUI}))}),t("div",{className:"ui-card-pad",style:{display:"flex",flexDirection:"column",gap:"10px"}},t("span",{className:"nm-kpi-label"},"EXEMPLO \xB7 AREACHART (SVG PURO)"),td(a,{points:zp,tone:"accent",formatValue:u=>`${u} (ex.)`,ariaLabel:"Gr\xE1fico de \xE1rea de exemplo"})),t("div",{className:"ui-card-pad",style:{display:"flex",flexDirection:"column",gap:"10px"}},t("span",{className:"nm-kpi-label"},"EXEMPLO \xB7 BARLIST (SVG PURO)"),Nn(a,{items:$p,maxValue:100,ariaLabel:"Lista de barras de exemplo"}))),t("div",{className:"nm-showcase-grid"},Et(a,{title:"Exemplo de EmptyState",description:"Quando ctx.ui.EmptyState existir no host, delega automaticamente; sen\xE3o usa este fallback nativo.",action:t("button",{type:"button",className:"nm-btn","data-variant":"soft",onClick:()=>i("ok")},"A\xE7\xE3o de exemplo"),hostUI:e.hostUI}),t("div",{className:"ui-card-pad",style:{display:"flex",flexDirection:"column",gap:"8px",fontSize:"12px"}},t("span",{className:"nm-kpi-label"},"AUDITORIA RUNTIME \xB7 CTX.UI"),t("div",{className:"nm-kpi-sub"},`Pacote @buzz/author: ${oi.packageVersion} \xB7 ctx.ui em runtime: ${p.length>0?p.join(", "):"ausente (usando fallback nativo)"}`),t("div",{className:"nm-kpi-sub"},`Design System no pacote (${oi.existsInBuzzAuthorDesignSystem.length}): PanelHeader, Tabs, EmptyState, Button, InlineChip, Tooltip...`))))}}const id=150,vi=25,sd=Object.freeze([25,50,100]);function ld(a,t,e){const o=Number.isFinite(a)?Math.max(0,Math.floor(a)):0,n=Number.isFinite(e)&&e>0?Math.floor(e):vi,r=Math.max(1,Math.ceil(o/n)),i=Number.isFinite(t)?Math.floor(t):1,l=Math.min(r,Math.max(1,i)),d=o===0?0:(l-1)*n,s=o===0?0:Math.min(o,d+n),c=o===0?0:d+1,m=s,p=o===0?"Mostrando 0 de 0":`Mostrando ${c}\u2013${m} de ${o}`;return{page:l,pageSize:n,totalItems:o,totalPages:r,startIndex:d,endIndex:s,startDisplay:c,endDisplay:m,summaryText:p}}function dd(a,t){if(t<=7){const r=[];for(let i=1;i<=t;i++)r.push(i);return r}const e=[1],o=Math.max(2,a-1),n=Math.min(t-1,a+1);o>2&&e.push("ellipsis");for(let r=o;r<=n;r++)e.push(r);return n<t-1&&e.push("ellipsis"),e.push(t),e}function ud(a,t,e,o){try{const n=o??(typeof localStorage<"u"?localStorage:null);if(!n)return{...t};const r=n.getItem(a);if(!r)return{...t};const i=JSON.parse(r);return!i||typeof i!="object"?{...t}:e(i,t)}catch{return{...t}}}function cd(a,t,e){try{const o=e??(typeof localStorage<"u"?localStorage:null);if(!o)return;o.setItem(a,JSON.stringify(t))}catch{}}const pd=`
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
`;function md(a,t){const e=a.createElement,o=new Set(t.selectedProviders||[]),n=t.itemNoun||"modelos",r=`${t.matchedCount} de ${t.totalCount} ${n}`,i=Array.isArray(t.facets)&&t.facets.length>0,l=Array.isArray(t.providerChips)&&t.providerChips.length>0,d=Array.isArray(t.groupTabs)&&t.groupTabs.length>0;return e("div",{className:"nm-filterbar","data-filterbar":t.dataFilterBarId||"true"},e("div",{className:"nm-filterbar-row","data-filterbar-row":"true"},e("input",{type:"search",className:"nm-filterbar-search",placeholder:t.searchPlaceholder||"Buscar modelo ou ID","aria-label":t.searchAriaLabel||"Buscar modelo","data-filter-search":"true",value:t.searchValue,onChange:s=>{var c;return t.onSearchChange(String(((c=s?.target)==null?void 0:c.value)??""))}}),(i||d)&&t.onToggleFiltersOpen&&e("button",{type:"button",className:"nm-filterbar-btn","aria-expanded":t.filtersOpen?"true":"false","data-filter-toggle-panel":"true",onClick:t.onToggleFiltersOpen},e("span",null,"Filtros"),typeof t.activeFacetCount=="number"&&t.activeFacetCount>0?e("span",{className:"nm-filterbar-badge","data-active-facets":String(t.activeFacetCount)},String(t.activeFacetCount)):null,e("span",{"aria-hidden":"true"},t.filtersOpen?"\u25B4":"\u25BE")),Array.isArray(t.sortOptions)&&t.sortOptions.length>0&&t.onSortChange&&e("label",{className:"nm-filterbar-select-wrap","data-filter-sort-wrap":"true"},e("span",{className:"nm-filterbar-select-label"},"Ordenar"),e("select",{className:"nm-filterbar-select","aria-label":"Ordenar por","data-filter-sort":"true",value:t.sortValue||t.sortOptions[0].value,onChange:s=>{var c,m;return(m=t.onSortChange)==null?void 0:m.call(t,String(((c=s?.target)==null?void 0:c.value)??""))}},t.sortOptions.map(s=>e("option",{key:s.value,value:s.value,disabled:!!s.disabled},s.label)))),e("span",{className:"nm-filterbar-summary","data-filter-summary":"true","aria-live":"polite"},r),t.hasActiveFilters&&e("button",{type:"button",className:"nm-filterbar-clear","data-filter-clear":"true",onClick:t.onClearFilters},"Limpar filtros"),t.trailingActions||null),l&&e("div",{className:"nm-filterbar-strip",role:"group","aria-label":"Provedor","data-filter-providers":"true"},e("span",{className:"nm-filterbar-strip-label","data-filter-providers-label":"true"},"Provedor"),t.providerChips.map(s=>{const c=o.has(s.value);return e("button",{key:s.value,type:"button",className:"nm-filterbar-chip","aria-pressed":c?"true":"false","data-provider-chip":s.value,disabled:!!s.disabled,title:s.title||s.label,onClick:()=>{var m;s.disabled||(m=t.onToggleProvider)==null||m.call(t,s.value)}},s.brand?st(a,{brand:s.brand,hostIcons:t.hostIcons,size:14}):null,e("span",null,s.label),e("span",{className:"nm-filterbar-chip-count"},String(s.count)))})),(d||i)&&e("div",{className:"nm-filterbar-facets",hidden:!t.filtersOpen,"data-filter-facets-panel":t.filtersOpen?"open":"closed"},d&&e("div",{className:"nm-filterbar-facets-row","data-filter-group-row":"true"},e("span",{className:"nm-filterbar-strip-label","data-filter-group-label":"true"},"Grupo da conta"),e("div",{className:"nm-models-seg-scroll"},e("div",{className:"nm-models-seg",role:"group","aria-label":"Grupo da conta","data-models-group-tabs":"true"},t.groupTabs.map(s=>{const c=t.selectedGroup===s.value;return e("button",{key:s.value,type:"button",className:"nm-models-seg-btn","aria-pressed":c?"true":"false","data-group-tab":s.value,disabled:!!s.disabled,title:s.title||s.label,onClick:()=>{var m;s.disabled||(m=t.onSelectGroup)==null||m.call(t,s.value)}},s.brand?st(a,{brand:s.brand,hostIcons:t.hostIcons,size:15}):null,e("span",null,s.label),e("span",{className:"nm-models-seg-count"},String(s.count)))})))),i&&t.filtersOpen&&e("div",{className:"nm-filterbar-facets-group","data-filter-selects":"true"},t.facets.map(s=>{const c=s.value!==s.defaultValue;return e("label",{key:s.id,className:"nm-filterbar-select-wrap","data-filter-facet":s.id,"data-active":c?"true":"false"},e("span",{className:"nm-filterbar-select-label"},s.label),e("select",{className:"nm-filterbar-select","aria-label":s.ariaLabel||s.label,"data-filter-select":s.id,value:s.value,onChange:m=>{var p;return s.onChange(String(((p=m?.target)==null?void 0:p.value)??""))}},s.options.map(m=>e("option",{key:m.value,value:m.value,disabled:!!m.disabled},typeof m.count=="number"?`${m.label} (${m.count})`:m.label))))}))))}function gd(a,t){const e=a.createElement,{pagination:o}=t;if(o.totalItems===0)return null;const n=dd(o.page,o.totalPages),r=t.pageSizeOptions||sd;return e("div",{className:"nm-pagination","data-pagination-bar":"true",role:"navigation","aria-label":"Pagina\xE7\xE3o da lista"},e("span",{"data-pagination-summary":"true"},o.summaryText),e("div",{className:"nm-pagination-controls"},e("label",{className:"nm-filterbar-select-wrap","data-pagination-size-wrap":"true"},e("span",{className:"nm-filterbar-select-label"},"Por p\xE1gina"),e("select",{className:"nm-filterbar-select","aria-label":"Itens por p\xE1gina","data-pagination-size":"true",value:String(o.pageSize),onChange:i=>{var l;const d=Number((l=i?.target)==null?void 0:l.value);(d===25||d===50||d===100)&&t.onPageSizeChange(d)}},r.map(i=>e("option",{key:String(i),value:String(i)},String(i))))),e("button",{type:"button",className:"nm-pagination-btn","data-pagination-prev":"true",disabled:o.page<=1,"aria-label":"P\xE1gina anterior",onClick:()=>t.onPageChange(Math.max(1,o.page-1))},"Anterior"),n.map((i,l)=>i==="ellipsis"?e("span",{key:`el-${l}`,className:"nm-pagination-ellipsis","aria-hidden":"true"},"\u2026"):e("button",{key:`p-${i}`,type:"button",className:"nm-pagination-btn","data-pagination-page":String(i),"aria-current":i===o.page?"page":void 0,onClick:()=>t.onPageChange(i)},String(i))),e("button",{type:"button",className:"nm-pagination-btn","data-pagination-next":"true",disabled:o.page>=o.totalPages,"aria-label":"Pr\xF3xima p\xE1gina",onClick:()=>t.onPageChange(Math.min(o.totalPages,o.page+1))},"Pr\xF3xima")))}const Pp=`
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
`;function Ep(a){const t=Date.parse(a)-Date.now();if(!Number.isFinite(t)||t<=0)return"expirando";const e=Math.ceil(t/6e4);return e>=60?`${Math.floor(e/60)}h ${e%60}m`:`${e}m`}function fd(a){try{return new Date(a).toLocaleTimeString("pt-BR",{hour:"2-digit",minute:"2-digit",second:"2-digit"})}catch{return a}}function hi(a){const t=String(a||"").trim();if(!t)return!1;const e=t.toLowerCase();return e!=="padr\xE3o"&&e!=="padrao"&&e!=="default"&&e!=="none"&&e!=="null"}function ba(a){return String(a||"").trim().toLowerCase()}function Mn(a){const t=new Set,e=[];for(const o of a){if(!hi(o))continue;const n=o.trim(),r=n.toLowerCase();t.has(r)||(t.add(r),e.push(n))}return e}function vd(a,t){const e=a.react,o=e.createElement;return function({models:n,disabledModels:r,vipPolicy:i,onUpdateVipPolicy:l,autopilotCfg:d,onUpdateAutopilotCfg:s,quarantines:c,onRefreshQuarantines:m,qualityBench:p,onUpdateQualityBench:u,failoverLog:g,onRefreshFailoverLog:y,rankingSnapshot:v,onNotify:f,hostUI:x}){const[S,h]=e.useState(!1),[C,b]=e.useState(null),[w,_]=e.useState(""),[T,z]=e.useState(null),[N,E]=e.useState("all"),[R,A]=e.useState(null),[I,$]=e.useState(null),[k,O]=e.useState(()=>(i.vipFallbackChain||[]).join(", ")),[F,H]=e.useState(()=>(i.vipFallbackChain||[]).join(", ")),[M,L]=e.useState(null),V=e.useCallback(async()=>{const D=await rs(a);if(!D)return;$(D);const ge=D["tier/vip-iris"].map(he=>he.model),ve=D["tier/diretoria"].map(he=>he.model);ge.length>0&&O(ge.join(", ")),ve.length>0&&H(ve.join(", "))},[]);e.useEffect(()=>{V()},[V]);const re=e.useMemo(()=>{var D,ge;try{const ve=((ge=(D=a?.agents)==null?void 0:D.snapshot)==null?void 0:ge.call(D))||{},he=new Set,We=[];for(const xe of[ve.running,ve.agents])if(Array.isArray(xe))for(const Fe of xe)!(Fe!=null&&Fe.key)||he.has(Fe.key)||(he.add(Fe.key),We.push(Fe));return We.sort((xe,Fe)=>String(xe.name||xe.key).localeCompare(String(Fe.name||Fe.key)))}catch{return[]}},[g.length,R]),K=re.filter(D=>la(D.name||D.key,i)),q=re.filter(D=>!la(D.name||D.key,i)),oe=e.useMemo(()=>{var D,ge;const ve=new Map;for(const he of n||[]){const We=String(he?.id||"").trim(),xe=he?.primaryGroup||(Array.isArray(he?.groups)?he.groups[0]:void 0);We&&xe&&t[xe]&&ve.set(We.toLowerCase(),xe)}for(const he of re){const We=String(((D=he?.config)==null?void 0:D.model)||"").trim(),xe=String(((ge=he?.config)==null?void 0:ge.provider)||"").trim();hi(We)&&xe&&t[xe]&&!ve.has(We.toLowerCase())&&ve.set(We.toLowerCase(),xe)}return ve},[n,re]),U=D=>{if(on(D))return{id:"nexusmind_router",platformKey:"router",groupName:"Roteador Local",displayName:"NexusMind Local Router (4199)",defaultKey:"local-router",defaultModel:D,defaultCtx:131072,defaultOut:8192};const ge=oe.get(D.toLowerCase());return ge&&t[ge]?t[ge]:(D.includes("/")||D.toLowerCase().includes(":free"))&&t.nexusmind_openai?t.nexusmind_openai:At(D,t)},J=e.useMemo(()=>Mn(K.map(D=>{var ge;return String(((ge=D?.config)==null?void 0:ge.model)||"")})),[K]),Q=e.useMemo(()=>Mn(re.map(D=>{var ge;return String(((ge=D?.config)==null?void 0:ge.model)||"")})),[re]),le=e.useMemo(()=>{const D=(I?.["tier/vip-iris"]||[]).map(he=>he.model),ge=(I?.["tier/diretoria"]||[]).map(he=>he.model),ve=[...D,...ge];return Mn([...J,...ve.length>0?ve:i.vipFallbackChain||[],...i.vipModels||[]])},[J,I,i.vipModels,i.vipFallbackChain]),be=e.useMemo(()=>new Set(le.map(ba)),[le]),j=e.useMemo(()=>new Set(Q.map(ba)),[Q]),se=D=>{if(!hi(D))return null;const ge=p[D.trim()];if(ge)return ge;const ve=D.trim().toLowerCase(),he=String(D.split("/").pop()||D).trim().toLowerCase();for(const[We,xe]of Object.entries(p||{})){const Fe=We.toLowerCase();if(Fe===ve||Fe===he||String(We.split("/").pop()||We).toLowerCase()===he)return xe}return null},ne=Object.values(c||{}),te=Object.values(p||{}).sort((D,ge)=>D.online!==ge.online?D.online?-1:1:D.toolCallOk!==ge.toolCallOk?D.toolCallOk?-1:1:ge.qualityScore-D.qualityScore),ue=te.filter(D=>D.online&&D.toolCallOk).length,we=te.filter(D=>!D.online||!D.toolCallOk).length,ke=te.filter(D=>be.has(ba(D.model))).length,Ee=te.filter(D=>j.has(ba(D.model))).length,Ke=e.useMemo(()=>te.filter(D=>N==="vip"?be.has(ba(D.model)):N==="in_use"?j.has(ba(D.model)):N==="ok"?D.online&&D.toolCallOk:N==="issues"?!D.online||!D.toolCallOk:!0),[te,N,be,j]),Oe=async D=>{h(!0),b(D);try{let ge=[],ve="";if(D==="vip_all")ge=le,ve="VIPs (agentes VIP + marcados + cadeia)";else if(D==="in_use")ge=Q,ve="modelos em uso nos agentes";else{const Je=(v?.models||[]).filter(X=>X.accessMode==="auto"&&!X.isDisabled).slice(0,8).map(X=>X.model);ge=Je.length>0?Je:Object.values(t).filter(X=>X.id!=="nexusmind_anthropic").map(X=>X.defaultModel),ve="Pool Auto (Top 8)"}if(ge.length===0){f({type:"info",text:`Nenhum modelo encontrado para testar em ${ve}.`});return}const he=ge.map(Je=>({model:Je,group:U(Je)}));E(D==="vip_all"?"vip":D==="in_use"?"in_use":"all"),_(`Testando 0/${he.length} (${ve})...`);const We=await wo(a,he,(Je,X,B)=>{_(`${Je}/${X} \u2014 ${B.model} (${B.online?B.toolCallOk?`TC OK (${B.qualityScore})`:`Sem TC (${B.qualityScore})`:B.errorKind})`)});u(We),await sr(a,We);const xe=ge.map(Je=>We[Je]).filter(Boolean),Fe=xe.filter(Je=>Je.online&&Je.toolCallOk).length,Ye=xe.filter(Je=>!Je.online||!Je.toolCallOk).length;f({type:Ye>0?"info":"success",text:`Bench ${ve}: ${Fe}/${xe.length} OK em Tool-Calling${Ye>0?`, ${Ye} com falha`:""}. Ranking e OrgFy sincronizados.`})}finally{h(!1),b(null),_("")}},G=async D=>{z(D);try{const ge=U(D),ve=await dr(a,D,ge),he={...p||{},[D]:ve};await lr(a,he),await sr(a,he),u(he),f({type:ve.online&&ve.toolCallOk?"success":"error",text:ve.online&&ve.toolCallOk?`${D}: OK (Tool-Calling, ${ve.latencyMs} ms, ${ve.qualityScore}/100).`:`${D}: ${ve.errorMsg||ve.errorKind} (${ve.qualityScore}/100).`})}finally{z(null)}},fe=async()=>{await lr(a,{}),u({}),f({type:"info",text:"Hist\xF3rico do benchmark limpo."})},Pe=async D=>{A(D.key);try{const ge=await Do(a,t,{agentKeyOrName:D.key,errorText:"Failover manual acionado no Cockpit NexusMind",trigger:"manual",rankingSnapshot:v,vipPolicy:i,qualityBench:p,disabledModels:r,wakeAfter:d.wakeOnFailover,notify:d.notifyOnFailover});m(),y(),f({type:ge.applied?"success":"error",text:ge.applied?`${ge.agentName}: ${ge.fromModel||"anterior"} \u2192 ${ge.toModel}`:ge.note||`N\xE3o foi poss\xEDvel trocar ${ge.agentName}.`})}finally{A(null)}},Xe=async(D,ge)=>{const ve=os(ge,he=>U(he).id);if(ve.length===0){f({type:"error",text:`Informe ao menos 1 modelo para ${D}.`});return}L(D);try{const he=await is(a,D,ve);if(!he.ok){f({type:"error",text:he.message});return}const We={"tier/vip-iris":D==="tier/vip-iris"?ve:I?.["tier/vip-iris"]||[],"tier/diretoria":D==="tier/diretoria"?ve:I?.["tier/diretoria"]||[],manualTierGroups:Array.from(new Set([...I?.manualTierGroups||[],he.groupKey])),updatedAt:new Date().toISOString()};$(We);const xe=Mn([...We["tier/vip-iris"].map(Fe=>Fe.model),...We["tier/diretoria"].map(Fe=>Fe.model)]);xe.length>0&&l({...i,vipFallbackChain:xe}),f({type:"success",text:he.message})}finally{L(null)}},De=()=>{const D=Yn(i,n);l(D),f({type:"success",text:"Escudo VIP aplicado: Anthropic + GPT-6.1 Terra + modelos frontier travados para Iris e Conselho."})};return o("div",{className:"nm-ap-root"},o("style",{"data-autopilot-style":"true"},Pp),o("div",{className:"nm-kpi-grid"},o("div",{className:"nm-kpi-card"},o("div",{style:{display:"flex",justifyContent:"space-between",alignItems:"center",gap:"6px"}},o("span",{className:"nm-kpi-label"},"Autopiloto failover"),o("span",{className:"nm-pill","data-tone":d.enabled?"ok":"warn"},d.enabled?"Ativo":"Pausado")),o("div",{className:"nm-kpi-val nm-num"},d.enabled?"Vigil\xE2ncia 24/7":"Manual"),o("div",{className:"nm-num",style:{fontSize:"11px",color:"var(--nm-muted)"}},`Verifica\xE7\xE3o a cada ${d.pollIntervalSec}s, ${g.length} eventos`)),o("div",{className:"nm-kpi-card"},o("span",{className:"nm-kpi-label"},"Escudo VIP (Iris e Conselho)"),o("div",{className:"nm-kpi-val nm-num"},`${K.length} VIP / ${q.length} pool`),o("div",{className:"nm-num",style:{fontSize:"11px",color:"var(--nm-muted)"}},`${le.length} modelos VIP (${J.length} em uso, ${i.vipModels.length} marcados)`)),o("div",{className:"nm-kpi-card"},o("span",{className:"nm-kpi-label"},"Circuit breaker (quarentena)"),o("div",{className:"nm-kpi-val nm-num",style:{color:ne.length>0?"var(--nm-danger)":"var(--nm-ok)"}},`${ne.length} isolado${ne.length===1?"":"s"}`),o("div",{style:{fontSize:"11px",color:"var(--nm-muted)"}},ne.length>0?"Auto-expira ap\xF3s cooldown":"Nenhum modelo em quarentena")),o("div",{className:"nm-kpi-card"},o("span",{className:"nm-kpi-label"},"Benchmark tool-calling"),o("div",{className:"nm-kpi-val nm-num"},te.length>0?`${ue}/${te.length} OK`:"N\xE3o rodado"),o("div",{className:"nm-num",style:{fontSize:"11px",color:"var(--nm-muted)"}},w||(we>0?`${we} modelo(s) com erro ou sem TC`:"Valida tool_calls, stream e lat\xEAncia")))),o("div",{className:"nm-card-pad",style:{display:"flex",alignItems:"center",justifyContent:"space-between",flexWrap:"wrap",gap:"10px"}},o("div",{style:{display:"flex",alignItems:"center",gap:"14px",flexWrap:"wrap"}},o("label",{style:{display:"inline-flex",alignItems:"center",gap:"7px",fontSize:"12px",fontWeight:600,cursor:"pointer"}},o("input",{type:"checkbox",className:"nm-check",checked:d.enabled,onChange:D=>s({...d,enabled:!!D.target.checked})}),"Auto-Failover Inteligente"),o("label",{style:{display:"inline-flex",alignItems:"center",gap:"6px",fontSize:"11.5px",color:"var(--nm-fg-secondary)",cursor:"pointer"}},o("input",{type:"checkbox",className:"nm-check",checked:d.wakeOnFailover,onChange:D=>s({...d,wakeOnFailover:!!D.target.checked})}),"Acordar agente ap\xF3s troca"),o("label",{style:{display:"inline-flex",alignItems:"center",gap:"6px",fontSize:"11.5px",color:"var(--nm-fg-secondary)",cursor:"pointer"}},o("input",{type:"checkbox",className:"nm-check",checked:i.autoProtectAnthropic,onChange:D=>l({...i,autoProtectAnthropic:!!D.target.checked})}),"Travar toda Anthropic como VIP")),o("div",{style:{display:"flex",alignItems:"center",gap:"8px",flexWrap:"wrap"}},o("button",{type:"button",className:"nm-btn","data-variant":"soft",onClick:De},"Proteger VIPs (1-clique)"),o("button",{type:"button",className:"nm-btn","data-variant":"primary","data-bench-vip-all":"true",disabled:S||le.length===0,onClick:()=>Oe("vip_all"),title:`Testa todos os ${le.length} modelos VIP`},S&&C==="vip_all"?"Testando VIPs...":`Testar VIPs (${le.length})`),o("button",{type:"button",className:"nm-btn","data-variant":"soft","data-bench-in-use":"true",disabled:S||Q.length===0,onClick:()=>Oe("in_use"),title:`Testa todos os ${Q.length} modelos distintos configurados nos agentes do Buzz agora`},S&&C==="in_use"?"Testando em uso...":`Testar em Uso (${Q.length})`),o("button",{type:"button",className:"nm-btn",disabled:S,onClick:()=>Oe("auto_top"),title:"Testa os 8 melhores candidatos do pool autom\xE1tico para workers"},S&&C==="auto_top"?"Testando Pool...":"Bench Pool Auto (Top 8)"))),ne.length>0&&o("div",{className:"nm-card"},o("div",{style:{display:"flex",alignItems:"center",justifyContent:"space-between",padding:"10px 14px",borderBottom:"1px solid var(--nm-border)",flexWrap:"wrap",gap:"8px"}},o("span",{style:{fontSize:"12px",fontWeight:600,color:"var(--nm-danger)"}},`Circuit Breaker \u2014 ${ne.length} modelo(s) em quarentena`),o("button",{type:"button",className:"nm-btn",onClick:()=>{ci(),m(),f({type:"info",text:"Quarentena limpa para todos os modelos."})},style:{padding:"4px 9px",fontSize:"11px"}},"Liberar todos")),ne.map(D=>o("div",{key:D.model,className:"nm-list-row",style:{flexWrap:"wrap",gap:"8px"}},o("div",{style:{display:"flex",flexDirection:"column",gap:"2px",minWidth:0,flex:"1 1 200px"}},o("div",{style:{display:"flex",alignItems:"center",gap:"8px",flexWrap:"wrap"}},st(e,{model:D.model,size:14,hostUI:x}),o("span",{style:{fontSize:"12px",fontWeight:600},title:D.model},at(D.model)),o("span",{className:"nm-pill","data-tone":"danger"},D.errorKind),o("span",{className:"nm-num",style:{fontSize:"11px",color:"var(--nm-muted)"}},`expira em ${Ep(D.expiresAt)}`)),o("div",{style:{fontSize:"11px",color:"var(--nm-muted)",wordBreak:"break-word"}},`${D.reason}${D.lastAgent?` (${D.lastAgent})`:""}`)),o("button",{type:"button",className:"nm-btn",onClick:()=>{ci(D.model),m()},style:{padding:"4px 9px",fontSize:"11px"}},"Liberar")))),o("div",{className:"nm-card-pad",style:{display:"flex",flexDirection:"column",gap:"10px",minWidth:0}},o("div",{style:{display:"flex",alignItems:"center",justifyContent:"space-between",flexWrap:"wrap",gap:"8px"}},o("span",{style:{fontSize:"12.5px",fontWeight:600}},"Escadas VIP no roteador local"),o("span",{style:{fontSize:"11px",color:"var(--nm-muted)"}},I?"Sincronizado com group/vip-iris e group/vip-leadership":"Carregando model-control-plane.json...")),o("div",{style:{display:"flex",flexDirection:"column",gap:"8px",minWidth:0}},o("div",{className:"nm-ap-ladder-row"},o("span",{className:"nm-pill","data-tone":"warn",style:{minWidth:"100px",justifyContent:"center"}},"tier/vip-iris"),o("input",{type:"text",className:"nm-input nm-mono nm-ap-ladder-input",value:k,onChange:D=>O(D.target.value),placeholder:"gemini-4-hydrogen-sonar, gemini-4-hydrogen-high, claude-sonnet-4-6"}),o("button",{type:"button",className:"nm-btn","data-variant":"soft",disabled:M==="tier/vip-iris",onClick:()=>Xe("tier/vip-iris",k)},M==="tier/vip-iris"?"Salvando...":"Salvar Iris")),o("div",{className:"nm-ap-ladder-row"},o("span",{className:"nm-pill","data-tone":"info",style:{minWidth:"100px",justifyContent:"center"}},"tier/diretoria"),o("input",{type:"text",className:"nm-input nm-mono nm-ap-ladder-input",value:F,onChange:D=>H(D.target.value),placeholder:"gemini-4-hydrogen-high, claude-sonnet-4-6, gemini-4-hydrogen-sonar"}),o("button",{type:"button",className:"nm-btn","data-variant":"soft",disabled:M==="tier/diretoria",onClick:()=>Xe("tier/diretoria",F)},M==="tier/diretoria"?"Salvando...":"Salvar Diretoria"))),le.length>0&&o("div",{style:{fontSize:"11px",color:"var(--nm-muted)",lineHeight:"1.45",wordBreak:"break-word"}},o("strong",{style:{color:"var(--nm-fg-secondary)",fontWeight:600}},`Modelos inclu\xEDdos em "Testar VIPs (${le.length})": `),o("span",{className:"nm-mono"},le.join(", "))),re.length>0&&o("div",{style:{display:"flex",flexWrap:"wrap",gap:"6px",paddingTop:"4px"}},re.map(D=>{var ge;const ve=la(D.name||D.key,i),he=String(((ge=D.config)==null?void 0:ge.model)||"padr\xE3o"),We=at(he),xe=se(he),Fe=xe?xe.online?xe.toolCallOk?"var(--nm-ok)":"var(--nm-warn)":"var(--nm-danger)":null,Ye=xe?xe.online?xe.toolCallOk?`Bench OK, Tool-Calling v\xE1lido (${xe.latencyMs??"?"} ms, ${xe.qualityScore}/100)`:`Respondeu mas falhou em Tool-Calling (${xe.qualityScore}/100)`:`Falha no Bench: ${xe.errorMsg||xe.errorKind}`:"Modelo ainda n\xE3o testado no Bench";return o("div",{key:D.key,className:"nm-surface",title:Ye,style:{display:"inline-flex",alignItems:"center",gap:"7px",padding:"4px 8px",fontSize:"11px",maxWidth:"100%",borderColor:xe&&(!xe.online||!xe.toolCallOk)?"var(--nm-danger)":ve?"var(--nm-warn-border)":"var(--nm-border)"}},Fe&&o("span",{style:{width:"7px",height:"7px",borderRadius:"999px",backgroundColor:Fe,flexShrink:0}}),o("span",{style:{fontWeight:600}},D.name||D.key),o("span",{style:{fontSize:"10.5px",color:"var(--nm-muted)",overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}},We),o("button",{type:"button",className:"nm-pill","data-tone":ve?"warn":"info",onClick:()=>l(Jo(i,D.name||D.key)),title:ve?"Agente VIP protegido (clique para mover ao Pool Auto)":"Agente no Pool Auto (clique para promover a VIP)",style:{cursor:"pointer"}},ve?"VIP":"Pool"),o("button",{type:"button",className:"nm-btn","data-variant":"ghost",disabled:R===D.key,onClick:()=>Pe(D),title:"For\xE7ar failover inteligente agora",style:{padding:"1px 5px",fontSize:"10px"}},R===D.key?"...":"Trocar"))}))),te.length>0&&o("div",{className:"nm-card",style:{minWidth:0}},o("div",{style:{padding:"10px 14px",borderBottom:"1px solid var(--nm-border)",display:"flex",alignItems:"center",justifyContent:"space-between",flexWrap:"wrap",gap:"8px"}},o("div",{style:{display:"flex",alignItems:"center",gap:"10px",flexWrap:"wrap"}},o("span",{style:{fontSize:"12px",fontWeight:600}},`Benchmark de qualidade real (${Ke.length}/${te.length})`),o("div",{className:"nm-segmented",style:{flexWrap:"wrap"}},[{id:"all",label:`Todos (${te.length})`},{id:"vip",label:`VIPs (${ke})`},{id:"in_use",label:`Em uso (${Ee})`},{id:"ok",label:`TC OK (${ue})`},{id:"issues",label:`Com problema (${we})`}].map(D=>o("button",{key:D.id,type:"button",className:"nm-seg-btn","data-active":N===D.id?"true":"false",onClick:()=>E(D.id),style:{fontSize:"10.5px",padding:"3px 7px"}},D.label)))),o("button",{type:"button",className:"nm-btn","data-variant":"ghost",onClick:fe,style:{fontSize:"11px",padding:"3px 8px"}},"Limpar hist\xF3rico")),o("div",{className:"nm-ap-table-wrap"},o("table",{className:"nm-ap-table"},o("colgroup",null,o("col",{style:{width:"31%"}}),o("col",{style:{width:"11%"}}),o("col",{style:{width:"10%"}}),o("col",{style:{width:"10%"}}),o("col",{style:{width:"10%"}}),o("col",{style:{width:"18%"}}),o("col",{style:{width:"10%"}})),o("thead",null,o("tr",null,o("th",null,"Modelo"),o("th",null,"Escopo"),o("th",{className:"nm-ap-num"},"Nota"),o("th",null,"TC / Stream"),o("th",{className:"nm-ap-num"},"Lat\xEAncia"),o("th",null,"Estado / erro"),o("th",{className:"nm-ap-num"},"A\xE7\xE3o"))),o("tbody",null,Ke.length===0?o("tr",null,o("td",{colSpan:7,style:{padding:"18px",textAlign:"center",color:"var(--nm-muted)",fontSize:"11.5px"}},"Nenhum modelo testado neste filtro.")):Ke.slice(0,30).map(D=>{const ge=be.has(ba(D.model)),ve=j.has(ba(D.model)),he=T===D.model;return o("tr",{key:D.model},o("td",{title:D.model},o("div",{style:{display:"flex",alignItems:"center",gap:"6px",minWidth:0}},st(e,{model:D.model,groupId:D.group,size:14,hostUI:x}),o("span",{style:{fontWeight:500,overflow:"hidden",textOverflow:"ellipsis"}},at(D.model)))),o("td",null,ge?o("span",{className:"nm-pill","data-tone":"warn",style:{fontSize:"9.5px"}},"VIP"):ve?o("span",{className:"nm-pill","data-tone":"info",style:{fontSize:"9.5px"}},"Em uso"):o("span",{style:{fontSize:"10px",color:"var(--nm-muted)"}},"Pool")),o("td",{className:"nm-ap-num",style:{fontWeight:700,color:D.qualityScore>=75?"var(--nm-ok)":D.qualityScore>=40?"var(--nm-warn)":"var(--nm-danger)"}},`${D.qualityScore}/100`),o("td",null,o("span",{className:"nm-pill","data-tone":D.toolCallOk?"ok":"danger"},D.toolCallOk?"TC OK":"Sem TC")),o("td",{className:"nm-ap-num",style:{color:"var(--nm-muted)"}},D.latencyMs!==null?`${D.latencyMs}ms`:"\u2014"),o("td",{style:{fontSize:"11px",color:D.online?"var(--nm-muted)":"var(--nm-danger)"},title:D.errorMsg||"Saud\xE1vel"},D.errorMsg||"Saud\xE1vel"),o("td",{className:"nm-ap-num"},o("button",{type:"button",className:"nm-btn",disabled:he||S,onClick:()=>G(D.model),style:{padding:"3px 7px",fontSize:"10px"}},he?"...":"Testar")))})))),o("div",{className:"nm-ap-cards"},Ke.slice(0,30).map(D=>{const ge=T===D.model;return o("div",{key:`bcard-${D.model}`,className:"nm-ap-card"},o("div",{style:{display:"flex",justifyContent:"space-between",alignItems:"center",gap:"8px"}},o("div",{style:{display:"flex",alignItems:"center",gap:"6px",minWidth:0}},st(e,{model:D.model,groupId:D.group,size:14,hostUI:x}),o("span",{style:{fontSize:"12px",fontWeight:600,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"},title:D.model},at(D.model))),o("span",{className:"nm-num",style:{fontWeight:700,fontSize:"12px"}},`${D.qualityScore}/100`)),o("div",{style:{display:"flex",justifyContent:"space-between",alignItems:"center",gap:"6px",flexWrap:"wrap",fontSize:"11px",color:"var(--nm-muted)"}},o("span",null,`${D.toolCallOk?"TC OK":"Sem TC"} / ${D.latencyMs!==null?`${D.latencyMs}ms`:"\u2014"} / ${D.errorMsg||"Saud\xE1vel"}`),o("button",{type:"button",className:"nm-btn",disabled:ge||S,onClick:()=>G(D.model),style:{padding:"2px 7px",fontSize:"10px"}},ge?"...":"Re-testar")))}))),o("div",{className:"nm-card",style:{minWidth:0}},o("div",{style:{padding:"10px 14px",borderBottom:"1px solid var(--nm-border)",fontSize:"12px",fontWeight:600}},`Telemetria de failovers (${g.length})`),g.length===0?o("div",{style:{padding:"20px",textAlign:"center",fontSize:"12px",color:"var(--nm-muted)"}},"Nenhum failover disparado ainda. O watchdog monitora erros reais (404, weekly limit, stream ended, malformed_function_call) e troca automaticamente."):o(e.Fragment,null,o("div",{className:"nm-ap-table-wrap"},o("table",{className:"nm-ap-table"},o("colgroup",null,o("col",{style:{width:"11%"}}),o("col",{style:{width:"16%"}}),o("col",{style:{width:"28%"}}),o("col",{style:{width:"22%"}}),o("col",{style:{width:"10%"}}),o("col",{style:{width:"13%"}})),o("thead",null,o("tr",null,["Hora","Agente","Troca","Erro","Origem","Resultado"].map(D=>o("th",{key:D},D)))),o("tbody",null,g.slice(0,15).map(D=>{const ge=di(D),ve=`${D.fromModel?at(D.fromModel):"\u2014"} \u2192 ${D.toModel?at(D.toModel):"bloqueado"}`;return o("tr",{key:D.id},o("td",{className:"nm-num",style:{fontSize:"11.5px",color:"var(--nm-muted)"}},fd(D.timestamp)),o("td",null,o("span",{style:{fontWeight:600}},D.agentName),D.isVip&&o("span",{className:"nm-pill","data-tone":"warn",style:{marginLeft:"6px",fontSize:"9.5px"}},"VIP")),o("td",{style:{fontSize:"11px"},title:`${D.fromModel||"\u2014"} \u2192 ${D.toModel||"bloqueado"}`},ve),o("td",{title:ge.detail},o("span",{className:"nm-pill","data-tone":ge.badge==="manual"?"info":"danger"},ge.badge)),o("td",{style:{fontSize:"11.5px",color:"var(--nm-muted)"}},D.trigger),o("td",null,o("span",{className:"nm-pill","data-tone":D.applied?"ok":"warn"},D.applied?D.wokeAgent?"Aplicado + Wake":"Aplicado":"Protegido")))})))),o("div",{className:"nm-ap-cards"},g.slice(0,15).map(D=>{const ge=di(D);return o("div",{key:`fcard-${D.id}`,className:"nm-ap-card"},o("div",{style:{display:"flex",justifyContent:"space-between",alignItems:"center",gap:"8px"}},o("span",{style:{fontWeight:600,fontSize:"12px"}},D.agentName),o("span",{className:"nm-pill","data-tone":D.applied?"ok":"warn",style:{fontSize:"10px"}},D.applied?"Aplicado":"Protegido")),o("div",{style:{fontSize:"11px",color:"var(--nm-fg-secondary)",wordBreak:"break-word"}},`${D.fromModel?at(D.fromModel):"\u2014"} \u2192 ${D.toModel?at(D.toModel):"bloqueado"}`),o("div",{style:{fontSize:"10.5px",color:"var(--nm-muted)"}},`${fd(D.timestamp)} / ${ge.badge} / ${D.trigger}`))})))))}}const Fp=`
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
`,Op=[{alias:"tier/vip-iris",groupKey:"group/vip-iris",label:"VIP Iris (CEO)",badge:"VIP (Sticky Retry 2\xD75s)"},{alias:"tier/diretoria",groupKey:"group/vip-leadership",label:"Diretoria e Conselho",badge:"VIP"},{alias:"tier/frontier",groupKey:"group/frontier",label:"Frontier / Arquitetura (Pool Auto)"},{alias:"tier/reasoning",groupKey:"group/reasoning",label:"Racioc\xEDnio / QA (Pool Auto)"},{alias:"tier/code",groupKey:"group/code",label:"C\xF3digo / Dev (Pool Auto)"},{alias:"tier/fast",groupKey:"group/fast",label:"R\xE1pido / Opera\xE7\xF5es (Pool Auto)"}],hd=[{id:"nexusmind_openai",shortLabel:"OpenAI",label:"OpenAI / Nvidia / Mistral (nexusmind_openai)"},{id:"nexusmind_anthropic",shortLabel:"Anthropic",label:"Anthropic Claude (nexusmind_anthropic)"},{id:"nexusmind_antigravity",shortLabel:"Antigravity",label:"Antigravity / Gemini (nexusmind_antigravity)"},{id:"nexusmind_grok",shortLabel:"Grok",label:"xAI Grok (nexusmind_grok)"}];function yi(a){const t=hd.find(e=>e.id===a);return t?t.shortLabel:String(a||"OpenAI").replace(/^nexusmind_/,"")}function Dp(a){if(!a||a<0)return"\u2014";if(a<60)return`${Math.round(a)}s`;if(a<3600)return`${Math.floor(a/60)}m ${Math.round(a%60)}s`;const t=Math.floor(a/3600),e=Math.floor(a%3600/60);return`${t}h ${e}m`}function bi(a){if(!a)return"\u2014";try{return new Date(a).toLocaleTimeString("pt-BR",{hour:"2-digit",minute:"2-digit",second:"2-digit"})}catch{return a.slice(11,19)||"\u2014"}}function yd(a){const t=a.react,e=t.createElement;return function(o){const[n,r]=t.useState(null),[i,l]=t.useState(null),[d,s]=t.useState(null),[c,m]=t.useState({}),[p,u]=t.useState(null),[g,y]=t.useState(null),[v,f]=t.useState("nexusmind_anthropic"),[x,S]=t.useState(""),[h,C]=t.useState(""),[b,w]=t.useState("0"),[_,T]=t.useState(null),z=t.useMemo(()=>{if(Array.isArray(o.models)&&o.models.length>0)return o.models;try{const U=localStorage.getItem("nexusmind_cached_models");return U?JSON.parse(U):[]}catch{return[]}},[o.models]),N=t.useMemo(()=>{const U=z.filter(Q=>(Array.isArray(Q?.groups)?Q.groups:Q!=null&&Q.primaryGroup?[Q.primaryGroup]:[]).includes(v)).map(Q=>String(Q?.id||"").trim()).filter(Boolean),J=Array.from(new Set(U)).sort((Q,le)=>Q.localeCompare(le));return J.length>0?J:v==="nexusmind_anthropic"?["claude-sonnet-4-6","claude-opus-4-6","claude-sonnet-5-5","claude-opus-5-5","claude-haiku-5-5"]:v==="nexusmind_antigravity"?["gemini-2.5-flash","gemini-2.5-pro","gemini-3.8-flash","claude-opus-4-6-thinking"]:v==="nexusmind_grok"?["grok-4.5","grok-4","grok-3"]:["nvidia/nvidia/nemotron-3.5-super-vl-120b-a12b","nvidia/nvidia/nemotron-3.5-bolt-e4b","nvidia/mistralai/mistral-large-4-1t-a52b","gpt-6.1-terra","gpt-6.2-sol"]},[z,v]);t.useEffect(()=>{N.includes(x)||S(N[0]||"")},[N,x]);const E=t.useCallback(async()=>{const[U,J]=await Promise.all([Go(a),vo(a)]);r(U),l(J)},[]);t.useEffect(()=>{E();const U=setInterval(()=>{E()},8e3);return()=>clearInterval(U)},[E]);const R=async(U,J)=>{var Q;s(U);try{const le=await J();(Q=o.onNotify)==null||Q.call(o,{type:le.ok?"success":"error",text:le.message}),await E()}finally{s(null)}},A=async U=>{var J;u(U);try{const Q=await Qi(a,U);m(le=>({...le,[U]:Q})),(J=o.onNotify)==null||J.call(o,{type:Q.ok?"success":"error",text:Q.ok?`${U} \u2192 ${Q.actualModel||"OK"} (${Q.provider||"router"}, hop ${Q.hop}, ${Q.latencyMs}ms)`:`${U} falhou: ${Q.error||`HTTP ${Q.status}`}`}),await E()}finally{u(null)}},I=async(U,J)=>{var Q;T(U);try{const le=await Xi(a,U,J);(Q=o.onNotify)==null||Q.call(o,{type:le.ok?"success":"error",text:le.message}),await E()}finally{T(null)}},$=async(U,J,Q,le)=>{const be=Q+le;if(be<0||be>=J.length)return;const j=J.map(ne=>({model:ne.model,provider:ne.provider})),[se]=j.splice(Q,1);j.splice(be,0,se),await I(U,j)},k=async(U,J,Q)=>{var le;if(J.length<=1){(le=o.onNotify)==null||le.call(o,{type:"error",text:"Mantenha pelo menos 1 modelo no tier ou clique em 'Voltar p/ Auto'."});return}const be=J.filter((j,se)=>se!==Q).map(j=>({model:j.model,provider:j.provider}));await I(U,be)},O=async(U,J)=>{var Q;const le=h.trim()||x.trim();if(!le){(Q=o.onNotify)==null||Q.call(o,{type:"error",text:"Selecione ou digite um modelo para adicionar."});return}const be=J.filter(se=>!(se.model.toLowerCase()===le.toLowerCase()&&se.provider.toLowerCase()===v.toLowerCase())).map(se=>({model:se.model,provider:se.provider})),j={model:le,provider:v};if(b==="last")be.push(j);else{const se=Math.max(0,Math.min(be.length,Number(b)||0));be.splice(se,0,j)}C(""),await I(U,be)},F=async U=>{var J;T(U);try{const Q=await Bu(a,U);(J=o.onNotify)==null||J.call(o,{type:Q.ok?"success":"error",text:Q.message}),await E()}finally{T(null)}},H=!!(n!=null&&n.online),M=n?.open_circuits||{},L=n?.open_provider_circuits||{},V=new Set(n?.manualTierGroups||[]),re=Object.keys(M).length+Object.keys(L).length,K=Object.entries(i?.absorbed_errors||{}),q=K.reduce((U,[,J])=>U+Number(J||0),0),oe=(i?.recent_events||[]).slice(0,15);return e("div",{className:"nm-lr-root"},e("style",{"data-local-router-style":"true"},Fp),e("div",{className:"nm-surface",style:{padding:"12px 14px",display:"flex",alignItems:"center",justifyContent:"space-between",flexWrap:"wrap",gap:"10px",minWidth:0}},e("div",{style:{display:"flex",alignItems:"center",gap:"10px",flexWrap:"wrap",minWidth:0}},e("span",{className:"nm-pill","data-tone":H?"ok":"err",style:{fontSize:"11px",fontWeight:600}},H?"Online":"Offline"),e("span",{className:"nm-mono",style:{fontSize:"12px",fontWeight:600,color:"var(--nm-fg)",wordBreak:"break-all"}},Ou),H&&e("span",{className:"nm-num",style:{fontSize:"11.5px",color:"var(--nm-muted)"}},`v${n?.version||"2.0"}, PID ${n?.pid||"\u2014"}, uptime ${Dp(n?.uptime_sec)}`)),e("div",{style:{display:"flex",gap:"6px",flexWrap:"wrap"}},e("button",{type:"button",className:"nm-btn","data-variant":"primary",disabled:d!==null,onClick:()=>R("start",()=>Uu(a))},d==="start"?"Iniciando...":H?"Reiniciar":"Iniciar Roteador"),H&&e("button",{type:"button",className:"nm-btn",disabled:d!==null,onClick:()=>R("stop",()=>Lu(a))},d==="stop"?"Parando...":"Parar"),e("button",{type:"button",className:"nm-btn",disabled:d!==null||!H,onClick:()=>R("reset",()=>Hi(a))},d==="reset"?"Limpando...":"Resetar Circuitos"),e("button",{type:"button",className:"nm-btn",disabled:d!==null,onClick:()=>R("register",()=>Ji(a))},d==="register"?"Registrando...":"Registrar Goose e Pi"),e("button",{type:"button",className:"nm-btn",disabled:d!==null,onClick:()=>R("discover",()=>Ru(a,{maxModels:80}))},d==="discover"?"Testando 4 APIs...":"Descobrir e Testar (4 APIs)"),e("button",{type:"button",className:"nm-btn",disabled:d!==null,onClick:()=>R("launchagent",()=>qu(a))},d==="launchagent"?"Instalando...":"Auto-Start macOS"),e("button",{type:"button",className:"nm-btn","data-variant":"ghost",onClick:()=>void E()},"Atualizar"))),e("div",{className:"nm-kpi-grid"},e("div",{className:"nm-kpi-card"},e("span",{className:"nm-kpi-label"},"Taxa de sucesso"),e("div",{className:"nm-kpi-val nm-num"},`${(i?.success_rate_pct??100).toFixed(1)}%`),e("div",{className:"nm-num",style:{fontSize:"11px",color:"var(--nm-muted)"}},`${i?.ok_count??0}/${i?.window_size??0} HTTP 200, ${i?.failed_count??0} falhas`)),e("div",{className:"nm-kpi-card"},e("span",{className:"nm-kpi-label"},"Recupera\xE7\xF5es em voo"),e("div",{className:"nm-kpi-val nm-num"},String(i?.hops_recovered??0)),e("div",{className:"nm-num",style:{fontSize:"11px",color:"var(--nm-muted)"}},`${q} erro(s) upstream absorvidos`)),e("div",{className:"nm-kpi-card"},e("span",{className:"nm-kpi-label"},"Lat\xEAncia mediana (p50)"),e("div",{className:"nm-kpi-val nm-num"},i!=null&&i.p50_latency_ms?`${(i.p50_latency_ms/1e3).toFixed(2)}s`:"\u2014"),e("div",{className:"nm-num",style:{fontSize:"11px",color:"var(--nm-muted)"}},"Circuit breaker de lat\xEAncia ativo (60s/120s)")),e("div",{className:"nm-kpi-card"},e("span",{className:"nm-kpi-label"},"Circuitos abertos"),e("div",{className:"nm-kpi-val nm-num"},String(re)),e("div",{className:"nm-num",style:{fontSize:"11px",color:"var(--nm-muted)"}},`${Object.keys(M).length} modelo(s), ${Object.keys(L).length} provedor(es)`))),re>0&&e("div",{className:"nm-surface",style:{padding:"12px 14px",borderColor:"var(--nm-warn-border)",display:"flex",flexDirection:"column",gap:"8px"}},e("div",{style:{fontSize:"12px",fontWeight:600,color:"var(--nm-warn)"}},"Circuit breakers ativos (cooldown 180s)"),e("div",{style:{display:"flex",flexWrap:"wrap",gap:"8px"}},...Object.entries(L).map(([U,J])=>e("span",{key:`prov-${U}`,className:"nm-pill nm-num","data-tone":"err",title:J.reason},`Provedor ${U} (${Math.round(J.remaining_sec)}s)`)),...Object.entries(M).map(([U,J])=>e("span",{key:`mod-${U}`,className:"nm-pill nm-num","data-tone":"warn",title:J.reason},`${at(U)} (${Math.round(J.remaining_sec)}s)`)))),n?.discovery_report&&e("div",{className:"nm-surface",style:{padding:"10px 14px",display:"flex",alignItems:"center",justifyContent:"space-between",flexWrap:"wrap",gap:"8px",fontSize:"11.5px"}},e("div",{style:{display:"flex",alignItems:"center",gap:"8px",flexWrap:"wrap"}},e("span",{style:{fontWeight:600,color:"var(--nm-fg)"}},"Cobertura 4 APIs:"),...(n.discovery_report.apis||[]).map(U=>e("span",{key:U.provider,className:"nm-pill nm-num","data-tone":(U.approvedCount||0)>0?"ok":U.online?void 0:"err",style:{fontSize:"10.5px",display:"inline-flex",alignItems:"center",gap:"5px"}},st(t,{platform:U.platform,groupId:U.provider,size:12,hostUI:o.hostUI}),`${U.platform}: ${U.approvedCount??0} aprov. / ${U.rawCount} cat.`))),e("span",{className:"nm-num",style:{fontSize:"11px",color:"var(--nm-muted)"}},`${n.discovery_report.autoApprovedCount??0} auto, ${n.discovery_report.vipApprovedCount??0} VIP (${bi(n.discovery_report.updatedAt)})`)),e("div",{className:"nm-surface","data-tier-ladder-editor":"true",style:{padding:"12px 14px",display:"flex",flexDirection:"column",gap:"10px",minWidth:0}},e("div",{style:{display:"flex",justifyContent:"space-between",alignItems:"center",flexWrap:"wrap",gap:"6px"}},e("span",{style:{fontSize:"13px",fontWeight:600,color:"var(--nm-fg)"}},"Escadas de failover por tier"),e("span",{style:{fontSize:"11px",color:"var(--nm-muted)"}},"Clique em Editar em qualquer tier para escolher API, modelo e posi\xE7\xE3o (#1 ao \xFAltimo)")),e("div",{style:{display:"flex",flexDirection:"column",gap:"8px",minWidth:0}},Op.map(U=>{var J;const Q=((J=n?.tierFallbackGroups)==null?void 0:J[U.groupKey])||[],le=c[U.alias],be=p===U.alias,j=g===U.groupKey,se=V.has(U.groupKey),ne=_===U.groupKey;return e("div",{key:U.alias,style:{display:"flex",flexDirection:"column",gap:"8px",padding:"10px 12px",borderRadius:"8px",backgroundColor:"var(--surface-inset, var(--nm-inset))",border:`1px solid ${j?"var(--nm-primary)":"var(--border-primary, var(--nm-border))"}`,minWidth:0}},e("div",{style:{display:"flex",alignItems:"center",justifyContent:"space-between",flexWrap:"wrap",gap:"10px",minWidth:0}},e("div",{style:{display:"flex",flexDirection:"column",gap:"6px",minWidth:0,flex:"1 1 220px"}},e("div",{style:{display:"flex",alignItems:"center",gap:"8px",flexWrap:"wrap"}},e("code",{className:"nm-mono",style:{fontSize:"12px",fontWeight:600,color:"var(--nm-fg)"}},U.alias),e("span",{style:{fontSize:"11px",color:"var(--nm-muted)"}},U.label),U.badge&&e("span",{className:"nm-pill","data-tone":"accent",style:{fontSize:"10px"}},U.badge),se&&e("span",{className:"nm-pill","data-tone":"ok",style:{fontSize:"10px"}},"Ordem manual")),e("div",{style:{display:"flex",gap:"6px",flexWrap:"wrap",minWidth:0}},Q.length===0?e("span",{style:{fontSize:"11px",color:"var(--nm-muted)"}},"Aguardando Control Plane..."):Q.slice(0,8).map((te,ue)=>{const we=!!M[te.model.toLowerCase()],ke=!!L[te.provider.toLowerCase()],Ee=we||ke?"warn":ue===0?"ok":void 0,Ke=at(te.model);return e("span",{key:`${U.alias}-${te.provider}-${te.model}-${ue}`,className:"nm-pill nm-lr-pill-model","data-tone":Ee,style:{fontSize:"10.5px",padding:j?"2px 6px":void 0},title:`${te.model} (${te.provider})${we?" \u2014 circuito modelo aberto":ke?" \u2014 circuito provedor aberto":""}`},st(t,{model:te.model,groupId:te.provider,size:12,hostUI:o.hostUI}),e("span",{className:"nm-lr-pill-text"},`#${ue+1} ${Ke}`),e("span",{style:{opacity:.72,fontSize:"9.5px",flexShrink:0}},`(${yi(te.provider)})`),j&&e("span",{style:{display:"inline-flex",alignItems:"center",gap:"2px",marginLeft:"3px",flexShrink:0}},e("button",{type:"button",disabled:ne||ue===0,onClick:()=>void $(U.groupKey,Q,ue,-1),title:"Subir coloca\xE7\xE3o",style:{background:"transparent",border:"none",color:"inherit",cursor:ue===0?"default":"pointer",opacity:ue===0?.3:.9,padding:"0 2px",fontSize:"10px"}},"\u25C0"),e("button",{type:"button",disabled:ne||ue===Q.length-1,onClick:()=>void $(U.groupKey,Q,ue,1),title:"Descer coloca\xE7\xE3o",style:{background:"transparent",border:"none",color:"inherit",cursor:ue===Q.length-1?"default":"pointer",opacity:ue===Q.length-1?.3:.9,padding:"0 2px",fontSize:"10px"}},"\u25B6"),e("button",{type:"button",disabled:ne,onClick:()=>void k(U.groupKey,Q,ue),title:"Remover deste tier",style:{background:"transparent",border:"none",color:"var(--nm-danger)",cursor:"pointer",padding:"0 2px",fontSize:"11px",fontWeight:700}},"\xD7")))}))),e("div",{style:{display:"flex",alignItems:"center",gap:"6px",flexWrap:"wrap"}},le&&e("span",{className:"nm-pill nm-num","data-tone":le.ok?"ok":"err",style:{fontSize:"10.5px"}},le.ok?`${at(le.actualModel||"OK")} (hop ${le.hop}, ${le.latencyMs}ms)`:`HTTP ${le.status||"erro"}`),se&&e("button",{type:"button",className:"nm-btn","data-variant":"ghost",disabled:ne,onClick:()=>void F(U.groupKey),style:{fontSize:"10.5px",padding:"4px 8px"}},"Voltar p/ Auto"),e("button",{type:"button",className:"nm-btn","data-variant":j?"primary":void 0,onClick:()=>y(j?null:U.groupKey),style:{fontSize:"11px",padding:"4px 10px"}},j?"Concluir":"Editar"),e("button",{type:"button",className:"nm-btn",disabled:!H||be,onClick:()=>void A(U.alias),style:{fontSize:"11px",padding:"4px 10px"}},be?"Testando...":"Testar"))),j&&e("div",{style:{display:"flex",flexWrap:"wrap",alignItems:"center",gap:"8px",paddingTop:"8px",borderTop:"1px dashed var(--border-primary, var(--nm-border))",minWidth:0}},e("select",{className:"nm-select",value:v,onChange:te=>f(String(te.target.value)),title:"API / Provedor",style:{backgroundColor:"var(--bg-panel, var(--nm-surface))",border:"1px solid var(--border-primary, var(--nm-border))",color:"var(--text-primary, var(--nm-fg))",borderRadius:"6px",padding:"5px 8px",fontSize:"11.5px",maxWidth:"100%"}},hd.map(te=>e("option",{key:te.id,value:te.id},te.label))),e("select",{className:"nm-select",value:x,onChange:te=>S(String(te.target.value)),title:"Modelo do cat\xE1logo desta API",style:{backgroundColor:"var(--bg-panel, var(--nm-surface))",border:"1px solid var(--border-primary, var(--nm-border))",color:"var(--text-primary, var(--nm-fg))",borderRadius:"6px",padding:"5px 8px",fontSize:"11.5px",flex:"1 1 180px",minWidth:0,maxWidth:"100%"}},N.map(te=>e("option",{key:te,value:te},te))),e("input",{type:"text",className:"nm-input",placeholder:"ou digite ID exato do modelo...",value:h,onChange:te=>C(String(te.target.value)),style:{backgroundColor:"var(--bg-panel, var(--nm-surface))",border:"1px solid var(--border-primary, var(--nm-border))",color:"var(--text-primary, var(--nm-fg))",borderRadius:"6px",padding:"5px 8px",fontSize:"11.5px",flex:"1 1 160px",minWidth:0,maxWidth:"100%"}}),e("select",{className:"nm-select",value:b,onChange:te=>w(String(te.target.value)),title:"Posi\xE7\xE3o na escada",style:{backgroundColor:"var(--bg-panel, var(--nm-surface))",border:"1px solid var(--border-primary, var(--nm-border))",color:"var(--text-primary, var(--nm-fg))",borderRadius:"6px",padding:"5px 8px",fontSize:"11.5px"}},[{v:"0",label:"#1 (Primeiro)"},...Array.from({length:Math.max(4,Q.length)},(te,ue)=>({v:String(ue+1),label:`#${ue+2}`})),{v:"last",label:"\xDAltimo"}].map(te=>e("option",{key:te.v,value:te.v},te.label))),e("button",{type:"button",className:"nm-btn","data-variant":"primary",disabled:ne,onClick:()=>void O(U.groupKey,Q),style:{fontSize:"11px",padding:"5px 12px"}},ne?"Salvando...":"+ Adicionar na Posi\xE7\xE3o")))}))),e("div",{className:"nm-surface",style:{padding:"12px 14px",display:"flex",flexDirection:"column",gap:"8px",minWidth:0}},e("div",{style:{display:"flex",justifyContent:"space-between",alignItems:"center",flexWrap:"wrap",gap:"6px"}},e("span",{style:{fontSize:"13px",fontWeight:600,color:"var(--nm-fg)"}},"\xDAltimas requisi\xE7\xF5es no roteador"),K.length>0&&e("span",{className:"nm-num",style:{fontSize:"11px",color:"var(--nm-muted)"}},`Erros absorvidos: ${K.slice(0,3).map(([U,J])=>`${U} (${J}\xD7)`).join(", ")}`)),oe.length===0?e("div",{style:{fontSize:"12px",color:"var(--nm-muted)",padding:"12px 0"}},"Nenhuma requisi\xE7\xE3o registrada ainda em router-telemetry.jsonl."):e(t.Fragment,null,e("div",{className:"nm-lr-table-wrap"},e("table",{className:"nm-lr-table"},e("colgroup",null,e("col",{style:{width:"11%"}}),e("col",{style:{width:"17%"}}),e("col",{style:{width:"30%"}}),e("col",{style:{width:"14%"}}),e("col",{style:{width:"10%"}}),e("col",{style:{width:"8%"}}),e("col",{style:{width:"10%"}})),e("thead",null,e("tr",null,e("th",null,"Hora"),e("th",null,"Tier"),e("th",null,"Modelo real"),e("th",null,"Provedor"),e("th",null,"Hop"),e("th",null,"Estado"),e("th",{className:"nm-lr-num"},"Lat\xEAncia"))),e("tbody",null,oe.map((U,J)=>e("tr",{key:`${U.ts}-${J}`},e("td",{className:"nm-num",style:{color:"var(--nm-muted)"}},bi(U.ts)),e("td",{className:"nm-mono",style:{color:"var(--nm-fg)"},title:U.requested_model},U.requested_model),e("td",{title:U.actual_model||"\u2014"},e("div",{style:{display:"flex",alignItems:"center",gap:"6px",minWidth:0}},U.actual_model&&st(t,{model:U.actual_model,groupId:U.provider||void 0,size:13,hostUI:o.hostUI}),e("span",{style:{overflow:"hidden",textOverflow:"ellipsis",color:"var(--nm-fg-secondary)"}},U.actual_model?at(U.actual_model):"\u2014"))),e("td",{style:{color:"var(--nm-muted)"}},yi(U.provider)),e("td",null,e("span",{className:"nm-pill nm-num","data-tone":U.hop>0?"warn":"ok",style:{fontSize:"10.5px"}},U.sticky_attempt&&U.sticky_attempt>0?`sticky #${U.sticky_attempt}`:`hop ${U.hop}`)),e("td",null,e("span",{className:"nm-pill nm-num","data-tone":U.status===200?"ok":"err",style:{fontSize:"10.5px"}},String(U.status))),e("td",{className:"nm-lr-num",style:{color:"var(--nm-muted)"}},`${U.latency_ms}ms`)))))),e("div",{className:"nm-lr-cards"},oe.map((U,J)=>e("div",{key:`card-${U.ts}-${J}`,className:"nm-lr-card"},e("div",{style:{display:"flex",justifyContent:"space-between",alignItems:"center",gap:"8px"}},e("div",{style:{display:"flex",alignItems:"center",gap:"6px",minWidth:0}},U.actual_model&&st(t,{model:U.actual_model,groupId:U.provider||void 0,size:14,hostUI:o.hostUI}),e("span",{style:{fontSize:"12px",fontWeight:600,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"},title:U.actual_model||U.requested_model},U.actual_model?at(U.actual_model):U.requested_model)),e("span",{className:"nm-pill nm-num","data-tone":U.status===200?"ok":"err",style:{fontSize:"10px"}},String(U.status))),e("div",{style:{display:"flex",justifyContent:"space-between",gap:"8px",fontSize:"11px",color:"var(--nm-muted)",flexWrap:"wrap"}},e("span",{className:"nm-mono"},U.requested_model),e("span",{className:"nm-num"},`${yi(U.provider)} / hop ${U.hop} / ${U.latency_ms}ms / ${bi(U.ts)}`))))))))}}const Qt={ok:"#22c55e",warn:"#f59e0b",error:"#ef4444"};function to(a){const t=String(a||"").toLowerCase();return t==="healthy"||t==="ok"?"ok":t==="warning"||t==="degraded"?"warn":t==="critical"||t==="error"?"error":"neutral"}function xi(a){const t=String(a||"").toLowerCase();return t==="healthy"||t==="ok"?"Saud\xE1vel":t==="warning"||t==="degraded"?"Alerta":t==="critical"||t==="error"?"Cr\xEDtico":"Sem amostra"}function Up(a){return a==="live"||a==="local_bench"?"ok":a==="stale"?"warn":a==="error"?"error":"neutral"}function Lp(a){return a==="live"?"Ao vivo":a==="local_bench"?"Benchmark local":a==="stale"?"Em cache":a==="error"?"Erro":"Sem dados"}function Uo(a){return a==="ok"?Qt.ok:a==="warn"?Qt.warn:a==="error"?Qt.error:"var(--text-secondary)"}const Lo={backgroundColor:"var(--bg-panel)",border:"1px solid var(--border-primary)",borderRadius:"16px",padding:"12px 14px",fontFamily:"inherit"},Oa={fontVariantNumeric:"tabular-nums",fontFamily:"inherit"};function bd(a,t){const e=t&&typeof t=="object"?Object.values(t).filter(Boolean):[];let o=null,n=0;for(const s of e)if(s!=null&&s.testedAt){const c=Date.parse(s.testedAt);Number.isFinite(c)&&c>n&&(n=c,o=s.testedAt)}if(!a)return e.length>0?{status:"local_bench",fetched_at:o}:{status:"empty",fetched_at:null};const r=[a.models,a.snapshot,a.matrix,a.errors],i=r.find(s=>s.status==="live");if(i)return{status:"live",fetched_at:i.fetched_at,http_status:i.http_status};const l=r.find(s=>s.status==="stale");if(l)return{status:"stale",fetched_at:l.fetched_at,error:l.error,http_status:l.http_status};const d=r.find(s=>s.status==="error");return d?{status:"error",fetched_at:d.fetched_at,error:d.error,http_status:d.http_status}:e.length>0?{status:"local_bench",fetched_at:o||a.models.fetched_at||a.snapshot.fetched_at}:{status:"empty",fetched_at:a.models.fetched_at||a.snapshot.fetched_at}}function xd(a){const t=a.react,e=t.createElement;function o(s){const c=Uo(s.tone);return e("span",{title:s.title,style:{display:"inline-flex",alignItems:"center",gap:"5px",padding:"2px 8px",borderRadius:"999px",fontSize:"11px",fontWeight:600,lineHeight:"16px",color:c,backgroundColor:"var(--affordance-subtle)",border:`1px solid ${s.tone==="neutral"?"var(--border-primary)":c}`,whiteSpace:"nowrap",...Oa}},e("span",{style:{width:"6px",height:"6px",borderRadius:"50%",backgroundColor:c,flexShrink:0}}),s.label)}function n(s){const{aggStatus:c}=s,m=Up(c.status);return e("div",{"data-quality-status-bar":"true",className:"ui-card",style:{...Lo,display:"flex",flexDirection:"column",gap:"10px"}},e("div",{style:{display:"flex",alignItems:"center",justifyContent:"space-between",flexWrap:"wrap",gap:"10px"}},e("div",{style:{display:"flex",alignItems:"center",gap:"8px",flexWrap:"wrap"}},e("span",{style:{fontSize:"14px",fontWeight:600,color:"var(--text-primary)"}},"Qualidade do gateway"),e(o,{tone:m,label:Lp(c.status),title:c.error||(c.status==="local_bench"?"Fonte: benchmark local de tool-calling (channel-monitor-v2 indispon\xEDvel via token MCP)":"Fonte: /api/v1/channel-monitor-v2")}),e("span",{"data-quality-summary-meta":"true",title:c.status==="local_bench"?"Fonte: benchmark local de tool-calling":"Fonte: /api/v1/channel-monitor-v2",style:{fontSize:"11.5px",color:"var(--text-secondary)",...Oa}},`${s.measuredCount} ${s.measuredCount===1?"modelo medido":"modelos medidos"}, \xFAltima medi\xE7\xE3o ${s.lastMeasuredIso?mn(s.lastMeasuredIso):"nunca"}, ${s.approvedCount} aprovados e ${s.rejectedCount} reprovados`)),e("div",{style:{display:"flex",alignItems:"center",gap:"6px",flexWrap:"wrap"}},e("div",{role:"group","aria-label":"Per\xEDodo",style:{display:"inline-flex",flexWrap:"nowrap",overflowX:"auto",maxWidth:"100%",backgroundColor:"var(--surface-inset)",border:"1px solid var(--border-primary)",borderRadius:"8px",padding:"2px",gap:"2px"}},sl.map(p=>{const u=s.range===p.value;return e("button",{key:p.value,type:"button","data-range":p.value,"data-active":u?"true":"false",onClick:()=>s.onChangeRange(p.value),style:{fontFamily:"inherit",fontSize:"11px",fontWeight:u?600:500,padding:"4px 8px",borderRadius:"6px",border:"none",cursor:"pointer",whiteSpace:"nowrap",backgroundColor:u?"var(--affordance-selected)":"transparent",color:u?"var(--text-primary)":"var(--text-secondary)"}},p.label)})),s.platforms.length>0&&e("select",{"aria-label":"Filtrar plataforma",value:s.platform,onChange:p=>s.onChangePlatform(String(p.target.value)),style:{fontFamily:"inherit",fontSize:"11px",padding:"5px 8px",borderRadius:"8px",backgroundColor:"var(--surface-inset)",color:"var(--text-primary)",border:"1px solid var(--border-primary)"}},e("option",{value:"all"},"Todas plataformas"),s.platforms.map(p=>e("option",{key:p.value,value:p.value},p.label||p.value))),e("button",{type:"button","data-quality-measure-now":"true",disabled:s.measuring,onClick:s.onMeasureNow,style:{fontFamily:"inherit",fontSize:"11.5px",fontWeight:600,padding:"5px 11px",borderRadius:"8px",border:"1px solid var(--affordance-accent-prominent, var(--border-primary))",backgroundColor:"var(--affordance-accent-prominent, var(--affordance-selected))",color:"var(--text-on-accent, var(--text-primary))",cursor:s.measuring?"not-allowed":"pointer",opacity:s.measuring?.65:1,whiteSpace:"nowrap"}},s.measuring?s.measureProgress||"Medindo...":"Medir agora"),e("button",{type:"button",disabled:s.loading||s.measuring,onClick:s.onRefresh,style:{fontFamily:"inherit",fontSize:"11px",fontWeight:500,padding:"5px 10px",borderRadius:"8px",border:"1px solid var(--border-primary)",backgroundColor:"var(--affordance-subtle)",color:"var(--text-primary)",cursor:s.loading||s.measuring?"not-allowed":"pointer"}},s.loading?"Atualizando...":"Atualizar"))),c.error&&e("div",{"data-quality-error-banner":"true",style:{fontSize:"11.5px",color:c.status==="stale"?Qt.warn:Qt.error,backgroundColor:"var(--surface-inset)",border:`1px solid ${c.status==="stale"?Qt.warn:Qt.error}`,borderRadius:"8px",padding:"7px 10px"}},c.status==="stale"?`Exibindo \xFAltimo snapshot em cache (${mn(c.fetched_at)}) \u2014 falha ao atualizar: ${c.error}`:`N\xE3o foi poss\xEDvel carregar channel-monitor-v2: ${c.error}`))}function r(s){var c,m,p,u,g,y,v,f,x;const S=(c=s.snapshot)==null?void 0:c.data,h=S?.metrics,C=S?.health,b=!!h&&typeof h?.success_rate=="number"&&(h.success_rate>0||typeof h.error_rate=="number"&&h.error_rate>0||h.request_count>0),w=Object.values(s.qualityBench||{}).filter(Boolean),_=!b&&w.length>0,T=w.filter(k=>k.online&&k.toolCallOk).length,z=w.length>0?T/w.length*100:null,N=w.map(k=>k.latencyMs).filter(k=>typeof k=="number"&&Number.isFinite(k)&&k>0).sort((k,O)=>k-O),E=N.length>0?N[Math.floor(N.length*.5)]:null,R=N.length>0?N[Math.min(N.length-1,Math.floor(N.length*.95))]:null,A=w.length>0?Math.round(w.reduce((k,O)=>k+(Number(O.qualityScore)||0),0)/w.length):null,I=z===null?"neutral":z>=80?"ok":z>=50?"warn":"error",$=[{label:"Disponibilidade",value:b?qr(h?.success_rate):_&&z!==null?`${z.toFixed(1)}%`:"\u2014",sub:b?`Erro: ${jr(h?.error_rate)}`:_?`${T}/${w.length} aprovados (benchmark local)`:"Sem amostras no per\xEDodo",tone:b?to(C?.error_rate):I},{label:"TTFT p50 / p95",value:h?`${yt((m=h.ttft)==null?void 0:m.p50_ms)} / ${yt((p=h.ttft)==null?void 0:p.p95_ms)}`:"\u2014",sub:((u=h?.ttft)==null?void 0:u.avg_ms)!==null&&((g=h?.ttft)==null?void 0:g.avg_ms)!==void 0?`M\xE9dia: ${yt(h.ttft.avg_ms)}`:_?"Indispon\xEDvel via token MCP":"Primeiro token",tone:to(C?.ttft)},{label:"Dura\xE7\xE3o p50 / p95",value:h?`${yt((y=h.duration)==null?void 0:y.p50_ms)} / ${yt((v=h.duration)==null?void 0:v.p95_ms)}`:_&&E!==null?`${yt(E)} / ${yt(R)}`:"\u2014",sub:((f=h?.duration)==null?void 0:f.avg_ms)!==null&&((x=h?.duration)==null?void 0:x.avg_ms)!==void 0?`M\xE9dia: ${yt(h.duration.avg_ms)}`:_?"Lat\xEAncia do benchmark local":"Resposta completa"},{label:"Sa\xFAde geral",value:typeof C?.score=="number"?`${Math.round(C.score)}/100`:_&&A!==null?`${A}/100`:xi(C?.overall),sub:S!=null&&S.coverage&&typeof S.coverage.aggregation_lag_seconds=="number"?`Atraso de agrega\xE7\xE3o: ${S.coverage.aggregation_lag_seconds}s`:_?"Score m\xE9dio (benchmark local)":"Monitor de canais",tone:b?to(C?.overall):I}];return e("div",{"data-quality-kpi-strip":"true",style:{display:"grid",gridTemplateColumns:"repeat(auto-fit, minmax(150px, 1fr))",gap:"12px"}},$.map(k=>e("div",{key:k.label,className:"ui-card",style:{...Lo,borderLeft:k.tone&&k.tone!=="neutral"?`3px solid ${Uo(k.tone)}`:"1px solid var(--border-primary)",display:"flex",flexDirection:"column",gap:"4px"}},e("span",{style:{display:"inline-flex",alignItems:"center",gap:"6px",fontSize:"11.5px",fontWeight:500,color:"var(--text-secondary)"}},k.tone&&k.tone!=="neutral"?e("span",{style:{width:"6px",height:"6px",borderRadius:"50%",backgroundColor:Uo(k.tone),flexShrink:0}}):null,k.label),e("div",{style:{fontSize:"17px",fontWeight:700,color:"var(--text-primary)",...Oa}},k.value),e("span",{style:{fontSize:"11px",color:"var(--text-secondary)",...Oa}},k.sub))))}function i(s){return e("div",{"data-quality-models-table":"true",className:"ui-card",style:{...Lo,display:"flex",flexDirection:"column",gap:"10px"}},e("div",{style:{display:"flex",alignItems:"center",justifyContent:"space-between",flexWrap:"wrap",gap:"8px"}},e("span",{style:{fontSize:"13px",fontWeight:600,color:"var(--text-primary)"}},`Modelos (${s.rows.length})`),e("span",{style:{fontSize:"11px",color:"var(--text-secondary)"}},"Disponibilidade e lat\xEAncia do gateway com benchmark local de tool-calling")),s.rows.length===0?e("div",{"data-quality-empty-state":"true",style:{display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",gap:"10px",padding:"24px 16px",borderRadius:"12px",backgroundColor:"var(--surface-inset)",border:"1px dashed var(--border-primary)",textAlign:"center"}},e("span",{style:{fontSize:"13px",fontWeight:500,color:"var(--text-primary)"}},"Nenhuma medi\xE7\xE3o ainda. Medir agora leva ~1 min."),e("button",{type:"button","data-quality-empty-measure":"true",disabled:s.measuring,onClick:s.onMeasureNow,style:{fontFamily:"inherit",fontSize:"12px",fontWeight:600,padding:"6px 14px",borderRadius:"8px",border:"1px solid var(--affordance-accent-prominent, var(--border-primary))",backgroundColor:"var(--affordance-accent-prominent, var(--affordance-selected))",color:"var(--text-on-accent, var(--text-primary))",cursor:s.measuring?"not-allowed":"pointer"}},s.measuring?s.measureProgress||"Medindo...":"Medir agora")):e("div",{style:{overflowX:"auto"}},e("table",{style:{width:"100%",borderCollapse:"collapse",fontSize:"12px",...Oa}},e("thead",null,e("tr",{style:{textAlign:"left",color:"var(--text-secondary)",borderBottom:"1px solid var(--border-primary)"}},["Modelo","Canal","Score","Disponibilidade","TTFT p50 / p95","Dura\xE7\xE3o p50 / p95","Erros","Tool-calling"].map(c=>e("th",{key:c,style:{padding:"7px 8px",fontWeight:600,fontSize:"11px",whiteSpace:"nowrap"}},c)))),e("tbody",null,s.rows.map(c=>{const m=to(c.healthBand),p=c.bench,u=p?p.toolCallOk&&p.online?"ok":p.online||p.errorKind==="auth_error"?"warn":"error":"neutral",g=p?p.errorKind==="auth_error"?"Sem chave local":p.toolCallOk?`OK (${p.qualityScore}/100)`:`Falha (${p.qualityScore}/100)`:"Sem bench",y=typeof p?.qualityScore=="number"?Math.max(0,Math.min(100,Math.round(p.qualityScore))):typeof c.healthScore=="number"?Math.max(0,Math.min(100,Math.round(c.healthScore))):typeof c.availabilityPct=="number"?Math.max(0,Math.min(100,Math.round(c.availabilityPct))):null,v=y===null?"neutral":y>=80?"ok":y>=50?"warn":"error";return e("tr",{key:c.key,style:{borderBottom:"1px solid var(--border-primary)"}},e("td",{style:{padding:"8px",fontWeight:500,color:"var(--text-primary)",whiteSpace:"nowrap"}},c.model),e("td",{style:{padding:"8px",color:"var(--text-secondary)",whiteSpace:"nowrap"}},c.platform||"\u2014"),e("td",{style:{padding:"8px",whiteSpace:"nowrap",minWidth:"116px"}},e("div",{style:{display:"flex",alignItems:"center",gap:"8px"}},e("div",{"data-quality-score-bar":"true",style:{width:"64px",height:"5px",borderRadius:"999px",backgroundColor:"var(--surface-inset)",overflow:"hidden",flexShrink:0}},y!==null&&e("div",{style:{width:`${Math.max(4,y)}%`,height:"100%",borderRadius:"999px",backgroundColor:Uo(v)}})),e("span",{style:{fontSize:"11.5px",fontWeight:600,color:"var(--text-primary)"}},y!==null?`${y}`:"\u2014"))),e("td",{style:{padding:"8px",whiteSpace:"nowrap"}},e("div",{style:{display:"inline-flex",alignItems:"center",gap:"6px"}},e("span",{style:{fontWeight:600,color:"var(--text-primary)"}},c.availabilityPct!==null?`${c.availabilityPct.toFixed(1)}%`:"\u2014"),c.hasGatewayData&&e(o,{tone:m,label:c.healthScore!==null?`${Math.round(c.healthScore)}`:xi(c.healthBand)}))),e("td",{style:{padding:"8px",color:"var(--text-primary)",whiteSpace:"nowrap"}},`${yt(c.ttftP50Ms)} / ${yt(c.ttftP95Ms)}`),e("td",{style:{padding:"8px",color:"var(--text-secondary)",whiteSpace:"nowrap"}},c.durationP50Ms!==null||c.durationP95Ms!==null?`${yt(c.durationP50Ms)} / ${yt(c.durationP95Ms)}`:typeof p?.latencyMs=="number"&&p.latencyMs>0?`${yt(p.latencyMs)} (bench)`:"\u2014"),e("td",{style:{padding:"8px",color:c.errorRatePct!==null&&c.errorRatePct>=5?Qt.error:c.errorRatePct!==null&&c.errorRatePct>0?Qt.warn:"var(--text-secondary)",whiteSpace:"nowrap"}},c.errorRatePct!==null?`${c.errorRatePct.toFixed(2)}%`:"\u2014"),e("td",{style:{padding:"8px",whiteSpace:"nowrap"}},e(o,{tone:u,label:g,title:p?`${p.errorMsg||"Tool-calling verificado"} (${mn(p.testedAt)})`:"Execute o benchmark local na aba Ranking ou Autopiloto"})))})))))}function l(s){var c;const m=gl((c=s.matrixState)==null?void 0:c.data);return e("div",{"data-quality-matrix":"true",className:"ui-card",style:{...Lo,display:"flex",flexDirection:"column",gap:"10px"}},e("div",{style:{display:"flex",alignItems:"center",justifyContent:"space-between",flexWrap:"wrap",gap:"8px"}},e("span",{style:{fontSize:"13px",fontWeight:600,color:"var(--text-primary)"}},"Matriz Canal \xD7 Modelo"),e("div",{style:{display:"inline-flex",gap:"4px"}},[{id:"platform_model",label:"Plataforma \xD7 Modelo"},{id:"platform_group_model",label:"Canal/Grupo \xD7 Modelo"}].map(p=>{const u=s.groupBy===p.id;return e("button",{key:p.id,type:"button",onClick:()=>s.onChangeGroupBy(p.id),style:{fontFamily:"inherit",fontSize:"11px",fontWeight:u?600:500,padding:"4px 8px",borderRadius:"6px",border:"1px solid var(--border-primary)",backgroundColor:u?"var(--affordance-selected)":"transparent",color:u?"var(--text-primary)":"var(--text-secondary)",cursor:"pointer"}},p.label)}))),m.channels.length===0||m.models.length===0?e("div",{style:{fontSize:"12px",color:"var(--text-secondary)",padding:"10px 0"}},"Sem combina\xE7\xF5es canal \xD7 modelo registradas neste per\xEDodo."):e("div",{style:{overflowX:"auto"}},e("table",{style:{width:"100%",borderCollapse:"separate",borderSpacing:"4px",fontSize:"11.5px",...Oa}},e("thead",null,e("tr",null,e("th",{style:{textAlign:"left",padding:"6px 8px",color:"var(--text-secondary)",fontWeight:600}},"Canal"),m.models.map(p=>e("th",{key:p,style:{textAlign:"center",padding:"6px 8px",color:"var(--text-secondary)",fontWeight:600,whiteSpace:"nowrap"}},p)))),e("tbody",null,m.channels.map(p=>e("tr",{key:p},e("td",{style:{padding:"6px 8px",fontWeight:600,color:"var(--text-primary)",whiteSpace:"nowrap"}},p),m.models.map(u=>{var g,y,v,f,x,S,h,C;const b=(g=m.cells[p])==null?void 0:g[u];if(!b)return e("td",{key:`${p}::${u}`,style:{textAlign:"center",padding:"6px 8px",borderRadius:"8px",backgroundColor:"var(--surface-inset)",color:"var(--text-secondary)"}},"\u2014");const w=to((y=b.health)==null?void 0:y.overall),_=w==="neutral"?"var(--border-primary)":Uo(w);return e("td",{key:`${p}::${u}`,title:`${p} / ${u} \u2014 Sa\xFAde: ${xi((v=b.health)==null?void 0:v.overall)}`,style:{textAlign:"center",padding:"6px 8px",borderRadius:"8px",backgroundColor:"var(--surface-inset)",border:`1px solid ${_}`,whiteSpace:"nowrap"}},e("div",{style:{fontWeight:600,color:"var(--text-primary)"}},qr((f=b.metrics)==null?void 0:f.success_rate)),e("div",{style:{fontSize:"10.5px",color:"var(--text-secondary)"}},`p50 ${yt(((S=(x=b.metrics)==null?void 0:x.ttft)==null?void 0:S.p50_ms)??((C=(h=b.metrics)==null?void 0:h.duration)==null?void 0:C.p50_ms))}`))})))))))}function d(s){var c,m;const p=((m=(c=s.errorsState)==null?void 0:c.data)==null?void 0:m.items)||[];return e("div",{"data-quality-errors":"true",className:"ui-card",style:{...Lo,display:"flex",flexDirection:"column",gap:"8px"}},e("div",{style:{display:"flex",alignItems:"center",justifyContent:"space-between",flexWrap:"wrap",gap:"6px"}},e("span",{style:{fontSize:"13px",fontWeight:600,color:"var(--text-primary)"}},`Erros recentes (${p.length})`),e("span",{style:{fontSize:"11px",color:"var(--text-secondary)"}},"Taxonomia do monitor de canais")),p.length===0?e("div",{style:{fontSize:"12px",color:"var(--text-secondary)",padding:"8px 0"}},"Nenhum erro registrado no per\xEDodo."):e("div",{style:{display:"flex",flexDirection:"column",gap:"6px"}},p.map(u=>e("div",{key:u.category,style:{display:"flex",alignItems:"center",justifyContent:"space-between",flexWrap:"wrap",gap:"8px",padding:"7px 10px",borderRadius:"8px",backgroundColor:"var(--surface-inset)",border:"1px solid var(--border-primary)",opacity:u.ignored?.65:1,...Oa}},e("div",{style:{display:"flex",alignItems:"center",gap:"8px",flexWrap:"wrap"}},e("span",{style:{fontSize:"12px",fontWeight:600,color:"var(--text-primary)"}},u.category),u.ignored&&e(o,{tone:"neutral",label:"Ignorado no score"}),u.details&&u.details.length>0&&e("span",{style:{fontSize:"11px",color:"var(--text-secondary)"}},u.details.slice(0,2).map(g=>[g.platform,g.model,g.status_code?`HTTP ${g.status_code}`:null].filter(Boolean).join(" \u2014 ")).filter(Boolean).join(", "))),e("div",{style:{display:"flex",alignItems:"center",gap:"8px"}},u.count>0&&e("span",{style:{fontSize:"11px",color:"var(--text-secondary)"}},`${u.count}\xD7`),e("span",{style:{fontSize:"12px",fontWeight:600,color:u.ignored?"var(--text-secondary)":Qt.error}},jr(u.rate)))))))}return function(s){const[c,m]=t.useState("24h"),[p,u]=t.useState("all"),[g,y]=t.useState("platform_model"),[v,f]=t.useState(!1),[x,S]=t.useState(!1),[h,C]=t.useState(null),[b,w]=t.useState(()=>s.initialBundle??null),_=t.useCallback(async()=>{if(!(s.initialBundle&&!s.token&&!s.loadToken)){f(!0);try{let A=String(s.token||"").trim();!A&&typeof s.loadToken=="function"&&(A=String(await s.loadToken()||"").trim());const I={range:c,...p!=="all"?{platforms:[p]}:{}},$=await Rr(a,A,I,g);w($)}finally{f(!1)}}},[c,p,g,s.token]),T=t.useCallback(async()=>{var A,I;if(!x){S(!0),C("Medindo...");try{typeof s.onMeasureNow=="function"?await s.onMeasureNow($=>C($)):(A=s.onNotify)==null||A.call(s,{type:"info",text:"Medi\xE7\xE3o local indispon\xEDvel neste contexto."}),await _()}catch($){(I=s.onNotify)==null||I.call(s,{type:"error",text:`Erro ao medir modelos: ${$?.message||"falha inesperada"}`})}finally{S(!1),C(null)}}},[x,s.onMeasureNow,s.onNotify,_]);t.useEffect(()=>{s.initialBundle||_()},[_,s.initialBundle]);const z=t.useMemo(()=>{var A,I,$,k;const O=((I=(A=b?.dimensions)==null?void 0:A.data)==null?void 0:I.platforms)||[];return O.length>0?O.map(F=>({value:F.value,label:F.label||F.value})):Array.from(new Set((((k=($=b?.models)==null?void 0:$.data)==null?void 0:k.items)||[]).map(F=>F.platform).filter(Boolean))).map(F=>({value:F,label:F}))},[b]),N=t.useMemo(()=>{var A,I;return pl((I=(A=b?.models)==null?void 0:A.data)==null?void 0:I.items,s.qualityBench)},[b,s.qualityBench]),E=t.useMemo(()=>bd(b,s.qualityBench),[b,s.qualityBench]),R=t.useMemo(()=>{let A=0,I=0,$=0,k=E.fetched_at||null;if(k){const O=Date.parse(k);Number.isFinite(O)&&($=O)}for(const O of N){const F=O.bench;if(F!=null&&F.testedAt){const H=Date.parse(F.testedAt);Number.isFinite(H)&&H>$&&($=H,k=F.testedAt)}if(F)F.online&&F.toolCallOk?A+=1:I+=1;else{const H=to(O.healthBand);H==="ok"?A+=1:H==="error"&&(I+=1)}}return{measuredCount:N.length,approvedCount:A,rejectedCount:I,lastMeasuredIso:k}},[N,E.fetched_at]);return e("div",{"data-quality-tab":"true",style:{display:"flex",flexDirection:"column",gap:"12px",fontFamily:"inherit"}},e(n,{range:c,onChangeRange:m,platform:p,platforms:z,onChangePlatform:u,loading:v,measuring:x,measureProgress:h,onMeasureNow:()=>void T(),onRefresh:()=>void _(),aggStatus:E,measuredCount:R.measuredCount,approvedCount:R.approvedCount,rejectedCount:R.rejectedCount,lastMeasuredIso:R.lastMeasuredIso}),e(r,{snapshot:b?.snapshot??null,qualityBench:s.qualityBench}),e(i,{rows:N,modelsState:b?.models??null,measuring:x,measureProgress:h,onMeasureNow:()=>void T()}),e(l,{matrixState:b?.matrix??null,groupBy:g,onChangeGroupBy:y}),e(d,{errorsState:b?.errors??null}))}}const An=[{id:"ranking",label:"Ranking",title:"Ranking de modelos",description:"Compara disponibilidade, lat\xEAncia, custo e qualidade dos modelos dispon\xEDveis para escolha autom\xE1tica."},{id:"router",label:"Roteador local",title:"Roteador local",description:"Gerencia os tiers locais, cobertura das APIs, circuit breakers e registros recentes de failover."},{id:"autopilot",label:"Autopiloto e VIP",title:"Autopiloto e VIP",description:"Controla a troca autom\xE1tica em caso de falha, prote\xE7\xE3o priorit\xE1ria dos agentes VIP e quarentenas ativas."}];function kd(a,t){var e;const o=a.createElement,n=(e=t.hostUI)==null?void 0:e.Tabs,r=Number(t.quarantinesCount),i=Number.isFinite(r)&&r>0?Math.trunc(r):0,l=An.map(s=>({value:s.id,label:s.id==="autopilot"&&i>0?`${s.label} (${i})`:s.label})),d={display:"flex",alignItems:"center",flexWrap:"nowrap",overflowX:"auto",maxWidth:"100%"};return typeof n=="function"?o("div",{className:"nm-routing-subnav","data-testid":"routing-subnav","data-host-ui-segmented":"true",style:d},o(n,{value:t.active,items:l,label:"Subse\xE7\xF5es de Roteamento",onValueChange:t.onChange,variant:"segmented"})):o("div",{className:"nm-routing-subnav","data-testid":"routing-subnav","data-host-ui-segmented":"false",style:d},o("div",{className:"nm-segmented",role:"tablist","aria-label":"Subse\xE7\xF5es de Roteamento",style:{display:"inline-flex",flexWrap:"nowrap",whiteSpace:"nowrap",flexShrink:0}},l.map(s=>{const c=t.active===s.value;return o("button",{key:s.value,type:"button",role:"tab",className:"nm-seg-btn","aria-selected":c?"true":"false","data-active":c?"true":"false",onClick:()=>t.onChange(s.value),style:{display:"inline-flex",alignItems:"center",height:"28px",fontFamily:"inherit",fontSize:"12px",lineHeight:1.2,whiteSpace:"nowrap",flexShrink:0}},s.label)})))}function wd(a){const t=a.react,e=t.createElement;return function(o){const[n,r]=t.useState(o.initialSubsection??"ranking"),i=An.find(d=>d.id===n)??An[0],l=n==="router"?o.routerElement:n==="autopilot"?o.autopilotElement:o.rankingElement;return e("section",{className:"nm-routing-tab","data-testid":"routing-tab","data-active-subsection":n,style:{display:"flex",flexDirection:"column",gap:"14px",minWidth:0,maxWidth:"100%"}},kd(t,{active:n,onChange:r,quarantinesCount:o.quarantinesCount,hostUI:o.hostUI}),e("header",{className:"nm-routing-sub-header","data-testid":"routing-subsection-header",style:{display:"flex",flexDirection:"column",gap:"2px"}},e("h3",{"data-testid":"routing-subsection-title",style:{margin:0,fontSize:"15px",fontWeight:600,lineHeight:"20px",color:"var(--text-primary, var(--nm-fg))"}},i.title),e("p",{"data-testid":"routing-subsection-description",style:{margin:0,fontSize:"12.5px",lineHeight:"18px",color:"var(--text-secondary, var(--nm-muted))"}},i.description)),l)}}const Xt=Object.freeze({dark:{ok:"#4cc38a",warn:"#e0a43a",err:"#e5484d"},light:{ok:"#1f9d63",warn:"#b7791f",err:"#d13438"}}),_d=`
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
`;function Rp(a,t,e,o){const n=a.createElement,r=$o(e),i=t?.RelativeTime;return typeof i=="function"&&r!==null?n(i,{timestamp:r}):yn(e,o)}function Sd(a,t){return t==="tokens"?a.tokens:t==="requests"?a.requests:a.cost}function Nd(a,t){return t==="tokens"?gn(a):t==="requests"?aa(a):Ta(a)}function qp(a,t){var e;const o=(e=a?.trend.data)==null?void 0:e.average7d;return o?t==="tokens"?o.avgDailyTokens:t==="requests"?o.avgDailyRequests:o.avgDailyCost:null}function Cd(a){const t=a.react,e=t.createElement,o=bn(a);function n(l){var d,s,c,m;const p=((d=l.block)==null?void 0:d.status)??"empty",u=((s=l.block)==null?void 0:s.source)==="cache"&&(p==="live"||p==="empty")?"stale":p,g=u==="live"?"ok":u==="stale"?"warn":u==="error"?"err":"neutral",y=u==="live"?"Ao vivo":u==="stale"?"Em cache":u==="error"?"Erro":"Sem leitura";return e("span",{className:"ov-meta-line","data-block-status":u,"data-block-source":((c=l.block)==null?void 0:c.source)??"none",title:l.sourceLabel},e("span",{className:"ov-meta-status"},e("span",{className:"ov-dot","data-tone":g,"aria-hidden":"true"}),e("span",null,y)),((m=l.block)==null?void 0:m.fetched_at)&&e("span",{className:"ov-num"},Rp(t,o,l.block.fetched_at,l.nowMs)))}const r=fi(t);function i(l){const d=t.useMemo(()=>l.points.length<=l.range?l.points:l.points.slice(-l.range),[l.points,l.range]).map(c=>({id:c.date,label:c.labelShort,value:Sd(c,l.metric),isPartialToday:c.isPartialToday,tooltipTitle:c.isPartialToday?`${c.labelShort} (hoje, parcial)`:c.labelShort,tooltipValue:Nd(Sd(c,l.metric),l.metric),tooltipSub:`${gn(c.tokens)} tokens, ${aa(c.requests)} requisi\xE7\xF5es`})),s=l.avgValue!==null&&Number.isFinite(l.avgValue)&&l.avgValue>0?`m\xE9dia 7d ${Nd(l.avgValue,l.metric)}`:void 0;return e(r,{points:d,width:680,height:160,accentColor:"var(--ov-accent)",panelBgColor:"var(--ov-bg-panel)",gridColor:"var(--ov-border)",mutedColor:"var(--ov-fg-ter)",borderStrongColor:"var(--ov-border-strong)",surfaceInsetColor:"var(--ov-surface-inset)",avgValue:l.avgValue,avgLabel:s,ariaLabel:`Curva de ${l.metric} dos \xFAltimos ${l.range} dias`,emptyLabel:"Sem pontos de uso registrados neste per\xEDodo.",wrapperAttr:{"data-overview-chart":"true"}})}return function(l){var d,s,c,m,p,u,g,y;const[v,f]=t.useState(()=>l.initialSnapshot??null),[x,S]=t.useState(()=>l.initialLoading??(!l.initialSnapshot&&!!(l.token||l.loadToken))),[h,C]=t.useState("cost"),[b,w]=t.useState(30),[_,T]=t.useState("group"),z=l.nowMs??Date.now(),N=t.useCallback(async()=>{if(!(l.initialSnapshot&&!l.token&&!l.loadToken)){S(!0);try{let j=String(l.token||"").trim();!j&&typeof l.loadToken=="function"&&(j=String(await l.loadToken()||"").trim());const se=await xl(a,{token:j,nowMs:l.nowMs,catalogSnapshot:l.catalogSnapshot});f(se),typeof l.onRefresh=="function"&&l.onRefresh()}finally{S(!1)}}},[l.token,l.loadToken,l.initialSnapshot,l.nowMs,l.catalogSnapshot]);t.useEffect(()=>{if(l.initialSnapshot){f(l.initialSnapshot),S(!!l.initialLoading);return}!l.token&&!l.loadToken||N()},[l.initialSnapshot,l.initialLoading,l.token,N]);const E=x&&!v,R=v?.balance??null,A=v?.trend??null,I=qp(v,h),$=((d=A?.data)==null?void 0:d.runway.sentence)||"Ainda sem hist\xF3rico para estimar a dura\xE7\xE3o do saldo",k=e("section",{className:"ov-card","data-overview-block":"autonomy"},E?e(t.Fragment,null,e("span",{className:"ov-skel",style:{width:"120px",height:"14px"}}),e("span",{className:"ov-skel",style:{width:"210px",height:"36px"}}),e("span",{className:"ov-skel",style:{width:"68%",height:"16px"}}),e("span",{className:"ov-skel",style:{width:"100%",height:"148px"}})):e(t.Fragment,null,e("div",{className:"ov-hero-top"},e("div",{className:"ov-hero-balance-wrap"},e("span",{className:"ov-hero-kicker"},"Saldo dispon\xEDvel"),R?.status==="error"?e("div",{className:"ov-block-error","data-block-error":"balance"},Ia("o saldo",R.error)):e("div",{className:"ov-hero-balance","data-overview-balance":"true"},Ta(((s=R?.data)==null?void 0:s.balanceUsd)??null)),e("p",{className:"ov-hero-sentence","data-overview-runway":"true"},$)),e("div",{className:"ov-controls-row"},e("div",{className:"ov-seg",role:"group","aria-label":"M\xE9trica da curva"},[{id:"cost",label:"Custo"},{id:"tokens",label:"Tokens"},{id:"requests",label:"Requisi\xE7\xF5es"}].map(j=>e("button",{key:j.id,type:"button",className:"ov-seg-btn","data-metric":j.id,"data-active":h===j.id?"true":"false",onClick:()=>C(j.id)},j.label))),e("div",{className:"ov-seg",role:"group","aria-label":"Janela da curva"},[{id:7,label:"7 dias"},{id:30,label:"30 dias"}].map(j=>e("button",{key:j.id,type:"button",className:"ov-seg-btn","data-range":String(j.id),"data-active":b===j.id?"true":"false",onClick:()=>w(j.id)},j.label))),e("button",{type:"button",className:"ov-refresh-btn",disabled:x,onClick:()=>void N()},x?"Atualizando...":"Atualizar"))),A?.status==="error"?e("div",{className:"ov-block-error","data-block-error":"trend"},Ia("a curva de gasto",A.error)):e(i,{points:((c=A?.data)==null?void 0:c.points)||[],metric:h,range:b,avgValue:I}),e("div",{className:"ov-hero-foot"},e(n,{block:A??R,sourceLabel:"NexusMind API",nowMs:z}),((p=(m=A?.data)==null?void 0:m.average7d)==null?void 0:p.hasHistory)&&e("span",{className:"ov-hint"},"M\xE9dia de 7 dias completos (exclui hoje parcial)"),(R?.status==="stale"||A?.status==="stale")&&e("span",{className:"ov-stale-note"},"Exibindo \xFAltimo snapshot em cache enquanto o gateway responde.")))),O=v?.today??null,F=O?.data??null,H=e("section",{className:"ov-today-wrap","data-overview-block":"today"},e("div",{className:"ov-today-head"},e("div",{style:{display:"flex",alignItems:"baseline",gap:"8px",flexWrap:"wrap"}},e("h2",{className:"ov-section-title"},"Hoje"),e("span",{className:"ov-hint"},"Total real do servidor (hoje, parcial)")),e(n,{block:O,sourceLabel:"dashboard/stats",nowMs:z})),E?e("div",{style:{padding:"14px 18px",display:"grid",gridTemplateColumns:"repeat(4, 1fr)",gap:"12px"}},[0,1,2,3].map(j=>e("span",{key:j,className:"ov-skel",style:{height:"54px"}}))):O?.status==="error"?e("div",{style:{padding:"14px 18px"}},e("div",{className:"ov-block-error","data-block-error":"today"},Ia("os dados de hoje",O.error))):e("div",{className:"ov-today"},e("div",{className:"ov-today-cell"},e("span",{className:"ov-today-label"},"Gasto at\xE9 agora"),e("span",{className:"ov-today-val"},Ta(F?.costUsd??null)),F!=null&&F.costDelta.label?e("span",{className:"ov-today-delta","data-tone":F.costDelta.tone},F.costDelta.label):null),e("div",{className:"ov-today-cell"},e("span",{className:"ov-today-label"},"Tokens"),e("span",{className:"ov-today-val"},gn(F?.tokens??null)),F!=null&&F.tokensDelta.label?e("span",{className:"ov-today-delta","data-tone":F.tokensDelta.tone},F.tokensDelta.label):null),e("div",{className:"ov-today-cell"},e("span",{className:"ov-today-label"},"Requisi\xE7\xF5es"),e("span",{className:"ov-today-val"},aa(F?.requests??null)),F!=null&&F.requestsDelta.label?e("span",{className:"ov-today-delta","data-tone":F.requestsDelta.tone},F.requestsDelta.label):null),e("div",{className:"ov-today-cell"},e("span",{className:"ov-today-label"},"At\xE9 o primeiro token"),e("span",{className:"ov-today-val"},fn(F?.ttftMs??null)),e("span",{className:"ov-today-delta","data-tone":"neutral"},"mediana p50")))),M=v?.money??null,L=_==="group"?((u=M?.data)==null?void 0:u.groups)||[]:((g=M?.data)==null?void 0:g.models)||[],V=L.reduce((j,se)=>Math.max(j,se.costUsd),0),re=e("section",{className:"ov-card","data-overview-block":"money"},e("div",{className:"ov-section-head"},e("div",{style:{display:"flex",flexDirection:"column",gap:"2px"}},e("h2",{className:"ov-section-title"},"Para onde vai o dinheiro"),e("span",{className:"ov-hint"},(y=M?.data)!=null&&y.sampleNotice?`\xDAltimos 30 dias (${M.data.sampleNotice})`:"\xDAltimos 30 dias")),e("div",{className:"ov-seg",role:"group","aria-label":"Agrupar gasto"},[{id:"group",label:"Grupo"},{id:"model",label:"Modelo"}].map(j=>e("button",{key:j.id,type:"button",className:"ov-seg-btn","data-money-mode":j.id,"data-active":_===j.id?"true":"false",onClick:()=>T(j.id)},j.label)))),E?e("div",{style:{display:"flex",flexDirection:"column",gap:"12px"}},[0,1,2,3].map(j=>e("span",{key:j,className:"ov-skel",style:{height:"28px"}}))):M?.status==="error"?e("div",{className:"ov-block-error","data-block-error":"money"},Ia("a distribui\xE7\xE3o de gasto",M.error)):L.length===0?e("div",{style:{fontSize:"12.5px",color:"var(--ov-fg-ter)",padding:"8px 0"}},"Nenhum gasto registrado nos \xFAltimos 30 dias."):e("div",{className:"ov-bars"},L.slice(0,8).map(j=>{const se=V>0&&j.costUsd>0?Math.max(3,Math.min(100,j.costUsd/V*100)):0;return e("div",{key:j.id,className:"ov-bar-row","data-money-item":j.name},e("div",{className:"ov-bar-head"},e("span",{className:"ov-bar-name","data-unused":j.unused?"true":"false"},j.name),e("span",{className:"ov-bar-right"},!j.unused&&e("span",{className:"ov-bar-cost"},Ta(j.costUsd)),e("span",{className:"ov-bar-sub"},j.subtitle))),e("div",{className:"ov-bar-track"},e("div",{className:"ov-bar-fill",style:{width:`${se.toFixed(1)}%`}})))}))),K=v?.health??null,q=K?.data||[],oe=e("section",{className:"ov-card","data-overview-block":"health"},e("div",{className:"ov-section-head"},e("div",{style:{display:"flex",flexDirection:"column",gap:"2px"}},e("h2",{className:"ov-section-title"},"Sa\xFAde dos grupos"),e("span",{className:"ov-hint"},"\xDAltimas 24 horas")),e(n,{block:K,sourceLabel:"channel-monitor-v2",nowMs:z})),E?e("div",{style:{display:"flex",flexDirection:"column",gap:"12px"}},[0,1,2,3].map(j=>e("span",{key:j,className:"ov-skel",style:{height:"30px"}}))):K?.status==="error"?e("div",{className:"ov-block-error","data-block-error":"health"},Ia("a sa\xFAde dos grupos",K.error)):q.length===0?e("div",{style:{fontSize:"12.5px",color:"var(--ov-fg-ter)",padding:"8px 0"}},"Sem medi\xE7\xE3o de sa\xFAde ainda"):e("div",{className:"ov-health-list"},q.map(j=>e("div",{key:j.id,className:"ov-health-row","data-health-group":j.name},e("div",{className:"ov-health-main"},e("span",{className:"ov-health-name-wrap"},e("span",{className:"ov-dot","data-tone":j.tone,"aria-hidden":"true"}),e("span",{className:"ov-health-name"},j.name)),e("span",{className:"ov-health-metrics"},e("span",null,zo(j.availabilityPct,1)),e("span",{style:{color:"var(--ov-fg-ter)"}},fn(j.ttftP50Ms)))),j.cause&&e("div",{className:"ov-health-cause","data-tone":j.tone},j.cause))))),U=v?.agents??null,J=U?.data??null,Q=(J?.report.agents||[]).filter(j=>j.agent!==ua),le=Q.reduce((j,se)=>Math.max(j,se.actual_cost),0),be=e("section",{className:"ov-card","data-overview-block":"agents"},e("div",{className:"ov-section-head"},e("div",{style:{display:"flex",flexDirection:"column",gap:"2px"}},e("h2",{className:"ov-section-title"},"Gasto por agente"),e("span",{className:"ov-hint"},J!=null&&J.sampleNotice?`Quem do Buzz est\xE1 consumindo o saldo (${J.sampleNotice})`:"Quem do Buzz est\xE1 consumindo o saldo")),e(n,{block:U,sourceLabel:"usage",nowMs:z})),E?e("span",{className:"ov-skel",style:{height:"72px"}}):U?.status==="error"?e("div",{className:"ov-block-error","data-block-error":"agents"},Ia("o gasto por agente",U.error)):!(J!=null&&J.hasAttributedAgents)||Q.length===0?e("div",{className:"ov-empty-agents","data-agents-empty-state":"true"},e("p",null,e("strong",null,"Os agentes ainda n\xE3o se identificam ao roteador. "),"Ative a identifica\xE7\xE3o para ver o gasto de cada agente aqui e nos KPIs do OrgFy. A sincroniza\xE7\xE3o grava uma chave local por agente; nada muda na sua conta do NexusMind."),e("div",{className:"ov-empty-agents-cta"},e("button",{type:"button",className:"ov-btn-disabled",disabled:!0,"aria-disabled":"true"},"Ativar identifica\xE7\xE3o"),e("span",{className:"ov-hint"},"Aguardando libera\xE7\xE3o"))):e("div",{className:"ov-bars"},Q.map(j=>{const se=le>0&&j.actual_cost>0?Math.max(3,Math.min(100,j.actual_cost/le*100)):0;return e("div",{key:j.agent,className:"ov-bar-row","data-agent-row":j.agent},e("div",{className:"ov-bar-head"},e("span",{className:"ov-bar-name"},j.agent),e("span",{className:"ov-bar-right"},e("span",{className:"ov-bar-cost"},Ta(j.actual_cost)),e("span",{className:"ov-bar-sub"},`${aa(j.requests)} ${j.requests===1?"requisi\xE7\xE3o":"requisi\xE7\xF5es"}`))),e("div",{className:"ov-bar-track"},e("div",{className:"ov-bar-fill",style:{width:`${se.toFixed(1)}%`}})))})));return e("div",{className:"ov-root","data-overview-tab":"true"},e("style",{"data-overview-tab-css":"true"},_d),k,H,e("div",{className:"ov-grid2"},re,oe),be)}}const Md="nexusmind.models.filters.v1",Ad=5*60*1e3,Tn=Object.freeze({search:"",providers:[],group:"all",state:"active",designation:"all",quality:"all",cost:"all",sort:"most_used_30d",pageSize:vi}),jp=new Set(["active","disabled","all"]),Bp=new Set(["all","auto","vip","blocked"]),Kp=new Set(["all","approved","rejected","unmeasured"]),Wp=new Set(["all","free","up_to_1","up_to_5","above_5"]),Gp=new Set(["most_used_30d","name","cost","latency","score"]),Vp=new Set([25,50,100]);function Td(a,t={...Tn,providers:[]}){const e=Array.isArray(a.providers)?Array.from(new Set(a.providers.map(c=>String(c||"").trim().toLowerCase()).filter(c=>!!c&&c in Vt))):[...t.providers],o=jp.has(a.state)?a.state:t.state,n=Bp.has(a.designation)?a.designation:t.designation,r=Kp.has(a.quality)?a.quality:t.quality,i=Wp.has(a.cost)?a.cost:t.cost,l=Gp.has(a.sort)?a.sort:t.sort,d=Number(a.pageSize),s=Vp.has(d)?d:t.pageSize;return{search:typeof a.search=="string"?a.search:t.search,providers:e,group:typeof a.group=="string"&&a.group.trim()?a.group.trim():t.group,state:o,designation:n,quality:r,cost:i,sort:l,pageSize:s}}function Id(a){return a.search.trim()!==""||a.providers.length>0||a.group!=="all"||a.state!=="active"||a.designation!=="all"||a.quality!=="all"||a.cost!=="all"||a.sort!=="most_used_30d"}function ki(a){let t=0;return a.group!=="all"&&(t+=1),a.state!=="active"&&(t+=1),a.designation!=="all"&&(t+=1),a.quality!=="all"&&(t+=1),a.cost!=="all"&&(t+=1),t}const In=new Map;function zd(a){const t=a.trim();return t?`${t.slice(0,12)}:${t.length}`:""}function wi(a,t=Date.now()){const e=zd(a);if(!e)return null;const o=In.get(e);return o?t-o.fetchedAt>Ad?(In.delete(e),null):o:null}function $d(a,t,e=Date.now()){const o=zd(a);o&&In.set(o,{...t,fetchedAt:e})}function Hp(){In.clear()}const _i=Object.freeze([{id:"enable_filtered",label:"Ativar filtrados",destructive:!1},{id:"disable_filtered",label:"Desativar filtrados",destructive:!0,confirmTitle:"Desativar modelos filtrados?",confirmDescription:"Os modelos ativos no filtro atual ser\xE3o ocultados do cat\xE1logo e removidos na pr\xF3xima sincroniza\xE7\xE3o."},{id:"disable_free",label:"Desativar modelos :free",destructive:!0,confirmTitle:"Desativar modelos :free?",confirmDescription:"Todos os modelos gratuitos (:free) do cat\xE1logo ser\xE3o desativados para evitar limites de taxa."},{id:"test_visible",label:"Testar vis\xEDveis",destructive:!1},{id:"qualify_visible",label:"Qualificar vis\xEDveis",destructive:!1},{id:"protect_vips",label:"Proteger VIPs",destructive:!1},{id:"disable_unavailable",label:"Desativar com erro",destructive:!0,confirmTitle:"Desativar modelos com falha no teste?",confirmDescription:"Modelos que falharam nos testes recentes ser\xE3o desativados do cat\xE1logo local."},{id:"refresh_catalog",label:"Atualizar cat\xE1logo",destructive:!1}]),Pd=Object.freeze([{value:"most_used_30d",label:"Mais usado (30 d)"},{value:"name",label:"Nome"},{value:"cost",label:"Custo"},{value:"latency",label:"Lat\xEAncia"},{value:"score",label:"Nota"}]);function Ed(a){const t=Number.isFinite(a)?Math.max(0,Math.floor(a)):0;return t===0?"Ainda n\xE3o usado":t===1?"Usado por 1 agente":`Usado por ${t} agentes`}function Fd(a){return typeof a!="number"||!Number.isFinite(a)||a<=0?"\u2014":pi(a)}function Od(a){return typeof a!="number"||!Number.isFinite(a)||a<0?"\u2014":a===0?"Gr\xE1tis":`${pi(a)}/M`}function Dd(a){return typeof a!="number"||!Number.isFinite(a)||a<=0?"\u2014":a<1e3?`${Math.round(a)} ms`:`${(a/1e3).toLocaleString("pt-BR",{minimumFractionDigits:1,maximumFractionDigits:1})} s`}function Ud(a,t){const e=Math.max(0,Math.floor(a));return t?{text:e===1?"1 modelo desativado exibido ao final da lista.":`${e} modelos desativados exibidos ao final da lista.`,actionLabel:"Ocultar desativados"}:{text:e===1?"1 modelo desativado est\xE1 oculto.":`${e} modelos desativados est\xE3o ocultos.`,actionLabel:"Mostrar desativados"}}function zn(a){var t,e;const o={};try{const n=((e=(t=a?.agents)==null?void 0:t.snapshot)==null?void 0:e.call(t))||{},r=new Set;for(const i of[n.agents,n.running])if(Array.isArray(i))for(const l of i){const d=String(l?.key||"");if(!d||r.has(d))continue;r.add(d);const s=l!=null&&l.config&&typeof l.config=="object"?l.config:{},c=String(s?.model||"").trim();c&&(o[c]=(o[c]??0)+1)}}catch{}return o}function Ld(a,t,e,o){var n;const r=String(a?.id||"").trim().toLowerCase();if(r.includes(":free")||r.endsWith("-free")||r.endsWith("/free"))return 0;if(e){const l=Ur(a.id,o||a.primaryGroup,e);if(l)return l.source==="none"||l.input_per_mtok===null?null:l.output_per_mtok!==null?l.input_per_mtok*.7+l.output_per_mtok*.3:l.input_per_mtok}const i=[a.costPerMillion,a.price_per_m,(n=a.pricing)==null?void 0:n.per_million];for(const l of i){const d=typeof l=="string"?Number(l):l;if(typeof d=="number"&&Number.isFinite(d)&&d>=0)return d}if(a.pricing&&(a.pricing.prompt!==void 0||a.pricing.completion!==void 0)){const l=Number(a.pricing.prompt??0),d=Number(a.pricing.completion??0);if(Number.isFinite(l)&&Number.isFinite(d)&&l>=0&&d>=0){if(l===0&&d===0)return 0;const s=d>0?l*.7+d*.3:l;return s<.01?s*1e6:s}}if(t&&typeof t=="object"){const l=Number(t.costPerMillion??t.cost_per_m);if(Number.isFinite(l)&&l>=0)return l;const d=Number(t.actual_cost??t.cost),s=Number(t.total_tokens??t.tokens);if(Number.isFinite(d)&&Number.isFinite(s)&&s>0&&d>=0)return d/s*1e6}return null}function Rd(a){return a===null||!Number.isFinite(a)?"unknown":a<=0?"free":a<=1?"up_to_1":a<=5?"up_to_5":"above_5"}function qd(a,t){const e=typeof a?.score=="number"&&Number.isFinite(a.score)?a.score:typeof t?.qualityScore=="number"&&Number.isFinite(t.qualityScore)?t.qualityScore:null;return a?.status==="approved"||t?.toolCallOk===!0?{bucket:"approved",score:e}:a?.status==="rejected"||t?.toolCallOk===!1||t&&t.online===!1?{bucket:"rejected",score:e}:{bucket:"unmeasured",score:e}}function jd(a){var t,e,o,n,r,i,l,d,s;if(a.isDisabled)return{state:"disabled",label:"Desativado",tone:"disabled"};if(((t=a.testRes)==null?void 0:t.status)==="testing"||((e=a.qualRes)==null?void 0:e.status)==="testing")return{state:"testing",label:"Testando...",tone:"info"};if(((o=a.testRes)==null?void 0:o.status)==="error")return{state:"error",label:"Falha no teste",tone:"danger",detail:a.testRes.errorMsg||"Falha no teste de conectividade"};if(((n=a.qualRes)==null?void 0:n.status)==="rejected")return{state:"error",label:"Falha no teste",tone:"danger",detail:a.qualRes.error||"Reprovado na qualifica\xE7\xE3o de Tier"};const c=String(((r=a.monitor)==null?void 0:r.health)||"").trim().toLowerCase(),m=typeof((i=a.monitor)==null?void 0:i.errorRate)=="number"?a.monitor.errorRate:0,p=(l=a.quarantine)!=null&&l.expiresAt?Date.parse(a.quarantine.expiresAt):NaN,u=!!(a.quarantine&&(!Number.isFinite(p)||p>Date.now())),g=!!(a.qualityBench&&(!a.qualityBench.online||a.qualityBench.toolCallOk===!1));return u||c==="degraded"||c==="warning"||c==="critical"||m>=.05||g?{state:"unstable",label:"Inst\xE1vel",tone:"warn",detail:u?((d=a.quarantine)==null?void 0:d.reason)||"Modelo em quarentena tempor\xE1ria":m>=.05?`Taxa de erro de ${Math.round(m*100)}% nas \xFAltimas 24 h`:g?((s=a.qualityBench)==null?void 0:s.errorMsg)||"Instabilidade detectada no benchmark":"Canal degradado nas \xFAltimas 24 h"}:{state:"active",label:"Ativo",tone:"ok"}}function $n(a,t){const e=t[a],o=String(e?.groupName||e?.platformLabel||a.replace(/^nexusmind_/,"")||"Geral").trim();return o.replace(/^saldo\s+/i,"").replace(/[-\s]+saldo$/i,"").trim()||e?.platformLabel||o||"Geral"}function Bd(a,t,e){switch(e){case"name":return a.id.localeCompare(t.id);case"cost":{const o=a.costPerMillionUsd===null?Number.POSITIVE_INFINITY:a.costPerMillionUsd,n=t.costPerMillionUsd===null?Number.POSITIVE_INFINITY:t.costPerMillionUsd;return o!==n?o-n:a.id.localeCompare(t.id)}case"latency":{const o=a.latencyP50Ms===null?Number.POSITIVE_INFINITY:a.latencyP50Ms,n=t.latencyP50Ms===null?Number.POSITIVE_INFINITY:t.latencyP50Ms;return o!==n?o-n:a.id.localeCompare(t.id)}case"score":{const o=a.qualityScore===null?Number.NEGATIVE_INFINITY:a.qualityScore,n=t.qualityScore===null?Number.NEGATIVE_INFINITY:t.qualityScore;return n!==o?n-o:a.id.localeCompare(t.id)}case"most_used_30d":default:{const o=a.spend30dUsd??0,n=t.spend30dUsd??0;return n!==o?n-o:t.agentCount!==a.agentCount?t.agentCount-a.agentCount:a.id.localeCompare(t.id)}}}function Kd(a,t,e){const o=new Set(t||[]),n=e?ta(e):[],r=new Set;if(n.length>0&&e)for(const l of n)for(const d of Ja(l.provider_id,e)){const s=String(d?.id||"").trim();s&&r.add(s)}else for(const l of a||[]){const d=String(l?.id||"").trim();d&&r.add(d)}let i=0;for(const l of r)o.has(l)||(i+=1);return i}function Wd(a){const t=new Set(a.disabledModels||[]),e=a.spendByModel||{},o=a.monitorByModel||{},n=a.agentCountsByModel||{},r=a.usageByModelCache||{},i=a.modelTests||{},l=a.modelQualifications||{},d=a.qualityBench||{},s=a.quarantines||{},c=String(a.searchQuery||"").trim().toLowerCase(),m=Array.isArray(a.selectedProviders)?a.selectedProviders:[],p=new Set(m),u=a.stateFilter??(a.showDisabled?"all":"active"),g=a.designationFilter??"all",y=a.qualityFilter??"all",v=a.costFilter??"all",f=a.sortBy??"most_used_30d",x=a.catalogSnapshot?ta(a.catalogSnapshot):[],S=x.length>0,h=S?To(x):a.activeGroups,C=S?Object.fromEntries(h.map(M=>[M.id,M])):a.activeGroupsMap;let b=a.models||[];if(S&&a.catalogSnapshot){const M=new Map;for(const L of x)for(const V of Ja(L.provider_id,a.catalogSnapshot)){const re=M.get(V.id);if(re){const K=Array.isArray(re.groups)?[...re.groups]:[];K.includes(L.provider_id)||K.push(L.provider_id),re.groups=K}else M.set(V.id,{id:V.id,name:V.name,primaryGroup:L.provider_id,groups:[L.provider_id]})}b=Array.from(M.values())}const w=[],_={};for(const M of b){const L=String(M?.id||"").trim();if(!L)continue;const V=S&&Array.isArray(M.groups)&&M.groups.length>0?M.groups:a.getModelGroups(M,C),re=t.has(L),K=(a.selectedGroup!=="all"&&V.includes(a.selectedGroup)?a.selectedGroup:null)||(M.primaryGroup&&C[M.primaryGroup]?M.primaryGroup:null)||V[0]||"nexusmind_openai",q=$n(K,C),oe=C[K],U=Pa({model:L,platform:oe?.platformKey,groupId:K,groupLabel:q});_[U]=(_[U]??0)+1;const J=Number(n[L]??0),Q=r[L],le=typeof e[L]=="number"?e[L]:typeof Q?.actual_cost=="number"?Q.actual_cost:typeof Q?.cost=="number"?Q.cost:null,be=typeof le=="number"&&Number.isFinite(le)&&le>0?le:null,j=Ld(M,Q,a.catalogSnapshot,K),se=Rd(j),ne=i[L],te=l[L],ue=o[L],we=d[L],ke=typeof ue?.p50Ms=="number"&&ue.p50Ms>0?ue.p50Ms:typeof ne?.latency=="number"&&ne.latency>0?ne.latency:typeof we?.latencyMs=="number"&&we.latencyMs>0?we.latencyMs:typeof Q?.avgLatencyMs=="number"&&Q.avgLatencyMs>0?Q.avgLatencyMs:null,Ee=qd(te,we),Ke=jd({isDisabled:re,testRes:ne,qualRes:te,monitor:ue,qualityBench:we,quarantine:s[L]}),Oe=a.vipPolicy?qa(L,K,a.vipPolicy,a.disabledModels):re?"blocked":"auto";w.push({id:L,item:M,brand:U,isDisabled:re,groupId:K,groups:V,groupLabel:q,agentCount:J,usageSubtext:Ed(J),spend30dUsd:be,costPerMillionUsd:j,costBucket:se,latencyP50Ms:ke,qualityBucket:Ee.bucket,qualityScore:Ee.score,status:Ke,accessMode:Oe,testRes:ne,qualRes:te})}const T=M=>!c||M.id.toLowerCase().includes(c)||M.groupLabel.toLowerCase().includes(c)||(Vt[M.brand]||"").toLowerCase().includes(c),z=M=>p.size===0||p.has(M.brand),N=M=>a.selectedGroup==="all"||M.groups.includes(a.selectedGroup),E=M=>u==="all"||(u==="active"?!M.isDisabled:M.isDisabled),R=M=>g==="all"||M.accessMode===g,A=M=>y==="all"||M.qualityBucket===y,I=M=>v==="all"||M.costBucket===v,$={providers:{},groups:{all:0},state:{active:0,disabled:0,all:0},designation:{all:0,auto:0,vip:0,blocked:0},quality:{all:0,approved:0,rejected:0,unmeasured:0},cost:{all:0,free:0,up_to_1:0,up_to_5:0,above_5:0}};for(const M of h)$.groups[M.id]=0;const k=[],O=[];for(const M of w){const L=T(M),V=z(M),re=N(M),K=E(M),q=R(M),oe=A(M),U=I(M);if(L&&re&&K&&q&&oe&&U&&($.providers[M.brand]=($.providers[M.brand]??0)+1),L&&V&&K&&q&&oe&&U){$.groups.all+=1;for(const J of M.groups)$.groups[J]=($.groups[J]??0)+1}L&&V&&re&&q&&oe&&U&&($.state.all+=1,M.isDisabled?$.state.disabled+=1:$.state.active+=1),L&&V&&re&&K&&oe&&U&&($.designation.all+=1,$.designation[M.accessMode]+=1),L&&V&&re&&K&&q&&U&&($.quality.all+=1,$.quality[M.qualityBucket]+=1),L&&V&&re&&K&&q&&oe&&($.cost.all+=1,M.costBucket!=="unknown"&&($.cost[M.costBucket]+=1)),L&&V&&re&&q&&oe&&U&&(M.isDisabled?O.push(M):k.push(M))}k.sort((M,L)=>Bd(M,L,f)),O.sort((M,L)=>f==="most_used_30d"?M.id.localeCompare(L.id):Bd(M,L,f));let F;u==="disabled"?F=[...O]:u==="all"?F=[...k,...O]:F=[...k];const H=Object.keys(_).sort((M,L)=>{const V=$.providers[M]??0,re=$.providers[L]??0;if(re!==V)return re-V;const K=_[M]??0,q=_[L]??0;return q!==K?q-K:(Vt[M]||M).localeCompare(Vt[L]||L)});return{visibleRows:F,activeRows:k,disabledRows:O,activeCount:k.length,disabledCount:O.length,totalInScope:k.length+O.length,totalCatalogCount:w.length,groupCounts:$.groups,facetCounts:$,availableProviders:H}}function Jp(a=new Date){const t=new Date(a.getTime()),e=new Date(a.getTime());e.setDate(e.getDate()-29);const o=n=>`${n.getFullYear()}-${String(n.getMonth()+1).padStart(2,"0")}-${String(n.getDate()).padStart(2,"0")}`;return{start_date:o(e),end_date:o(t)}}const Gd=`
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
`+pd+hn;function Qp(a,t){if(a.confirmAction!==t.confirmAction||a.hostUI!==t.hostUI||a.hostIcons!==t.hostIcons)return!1;const e=a.row,o=t.row;return e.id===o.id&&e.brand===o.brand&&e.isDisabled===o.isDisabled&&e.groupLabel===o.groupLabel&&e.agentCount===o.agentCount&&e.spend30dUsd===o.spend30dUsd&&e.costPerMillionUsd===o.costPerMillionUsd&&e.latencyP50Ms===o.latencyP50Ms&&e.status.state===o.status.state&&e.status.label===o.status.label&&e.status.tone===o.status.tone&&e.status.detail===o.status.detail&&e.accessMode===o.accessMode&&e.testRes===o.testRes&&e.qualRes===o.qualRes}function Vd(a){const t=a.react,e=t.createElement;function o(i){var l,d,s,c,m,p,u,g,y,v;const{row:f,confirmAction:x,hostIcons:S,hostUI:h}=i,C=Fd(f.spend30dUsd),b=Dd(f.latencyP50Ms),w=f.status.tone==="ok"?"ok":f.status.tone==="warn"?"warn":f.status.tone==="danger"?"danger":void 0;return e("div",{key:f.id,className:`nm-models-row nm-num${f.isDisabled?" is-disabled":""}`,"data-model-row":f.id,"data-model-disabled":f.isDisabled?"true":"false","data-model-state":f.status.state,"data-model-brand":f.brand,"data-model-price":Od(f.costPerMillionUsd)},e("div",{className:"nm-models-name-wrap"},st(t,{brand:f.brand,model:f.id,platform:f.groupLabel,hostIcons:S,size:18}),e("div",{className:"nm-models-name-col"},e("div",{className:"nm-models-name-line"},e("span",{className:"nm-models-name",title:f.id},f.id),f.accessMode==="vip"&&!f.isDisabled&&e("span",{className:"nm-pill","data-tone":"warn"},"VIP")),e("span",{className:"nm-models-sub"},f.usageSubtext))),e("span",{className:"nm-models-col-group nm-models-cell-muted",title:f.groupLabel},f.groupLabel),e("span",{className:"nm-models-col-spend"},C),e("span",{className:"nm-models-col-latency nm-models-cell-muted"},b),e("span",{className:"nm-models-col-status nm-models-status",title:f.status.detail||f.status.label},e("i",{className:"nm-led","data-tone":w,"aria-hidden":"true"}),e("span",null,f.status.label)),e("div",{className:"nm-models-row-actions"},x?e("div",{className:"nm-models-row-confirm","data-row-confirm":f.id},e("span",null,x==="block"?"Bloquear?":"Desativar?"),e("button",{type:"button",className:"nm-btn","data-row-confirm-cancel":"true",onClick:i.onCancelConfirm},"Cancelar"),e("button",{type:"button",className:"nm-btn","data-variant":"danger","data-row-confirm-accept":x,onClick:()=>i.onAcceptConfirm(f.id,x)},"Confirmar")):e(t.Fragment,null,pt(t,{kind:"test","aria-label":((l=f.testRes)==null?void 0:l.status)==="testing"?"Testando modelo":"Testar modelo",title:((d=f.testRes)==null?void 0:d.status)==="ok"&&typeof f.testRes.latency=="number"?`Testado (${f.testRes.latency} ms)`:((s=f.testRes)==null?void 0:s.status)==="error"?f.testRes.errorMsg||"Falha no teste":"Testar modelo",active:((c=f.testRes)==null?void 0:c.status)==="ok",busy:((m=f.testRes)==null?void 0:m.status)==="testing",hostUI:h,dataAttrs:{"data-row-action":"test","data-model-id":f.id},onClick:()=>i.onTest(f.id)}),pt(t,{kind:"qualify","aria-label":((p=f.qualRes)==null?void 0:p.status)==="testing"?"Qualificando modelo":"Qualificar modelo",title:((u=f.qualRes)==null?void 0:u.status)==="approved"?`Qualificado (${f.qualRes.score??100} pts)`:((g=f.qualRes)==null?void 0:g.status)==="rejected"?f.qualRes.error||"N\xE3o qualificado":"Qualificar para Tiers",active:((y=f.qualRes)==null?void 0:y.status)==="approved",busy:((v=f.qualRes)==null?void 0:v.status)==="testing",hostUI:h,dataAttrs:{"data-row-action":"qualify","data-model-id":f.id},onClick:()=>i.onQualify(f.id)}),ti(t,`Modo de acesso de ${f.id}`,[pt(t,{kind:"auto","aria-label":"Modo Autom\xE1tico",title:"Modo Autom\xE1tico",active:f.accessMode==="auto",hostUI:h,dataAttrs:{"data-row-mode":"auto","data-model-id":f.id},onClick:()=>i.onSetAccessMode(f.id,"auto")}),pt(t,{kind:"vip","aria-label":"Modo VIP",title:"Modo VIP",active:f.accessMode==="vip",hostUI:h,dataAttrs:{"data-row-mode":"vip","data-model-id":f.id},onClick:()=>i.onSetAccessMode(f.id,"vip")}),pt(t,{kind:"block","aria-label":"Bloquear modelo",title:"Bloquear modelo",active:f.accessMode==="blocked",destructive:!0,hostUI:h,dataAttrs:{"data-row-mode":"blocked","data-model-id":f.id},onClick:()=>{f.accessMode!=="blocked"&&i.onRequestConfirm(f.id,"block")}})]),pt(t,{kind:"power","aria-label":f.isDisabled?"Ativar modelo":"Desativar modelo",title:f.isDisabled?"Ativar modelo":"Desativar modelo",active:!f.isDisabled,destructive:!f.isDisabled,hostUI:h,dataAttrs:{"data-row-action":"toggle","data-model-id":f.id},onClick:()=>{f.isDisabled?i.onToggleEnable(f.id):i.onRequestConfirm(f.id,"toggle")}}))),e("div",{className:"nm-models-mobile-meta"},e("span",null,f.groupLabel),e("span",null,C),e("span",null,b),e("span",{className:"nm-models-status"},e("i",{className:"nm-led","data-tone":w,"aria-hidden":"true"}),e("span",null,f.status.label))))}const n=typeof t.memo=="function",r=n?t.memo(o,Qp):o;return function(i){const l=i.storageKey||Md,d=i.persistFilters!==!1,[s,c]=t.useState(()=>{const G={...Tn,providers:[],state:i.initialShowDisabled?"all":"active"},fe=d?ud(l,G,Td):G;return typeof i.initialShowDisabled=="boolean"&&(fe.state=i.initialShowDisabled?"all":"active"),fe}),[m,p]=t.useState(s.search),[u,g]=t.useState(1),[y,v]=t.useState(()=>typeof i.initialFiltersOpen=="boolean"?i.initialFiltersOpen:ki(s)>0),[f,x]=t.useState(!!i.initialBulkMenuOpen),[S,h]=t.useState(null),[C,b]=t.useState(i.initialPendingConfirmAction??null),w=t.useMemo(()=>Ya(a),[]);t.useEffect(()=>{if(m===s.search)return;const G=setTimeout(()=>{c(fe=>fe.search===m?fe:{...fe,search:m}),g(1)},id);return()=>clearTimeout(G)},[m,s.search]),t.useEffect(()=>{d&&cd(l,s)},[d,l,s]);const _=!i.initialSpendByModel&&i.token?wi(i.token):null,[T,z]=t.useState(()=>i.initialSpendByModel||_?.spendByModel||{}),[N,E]=t.useState(()=>i.initialMonitorByModel||_?.monitorByModel||{}),[R,A]=t.useState(()=>_?.telemetryNote??null),[I,$]=t.useState(()=>i.initialAgentCountsByModel||zn(a));t.useEffect(()=>{if(i.initialAgentCountsByModel)return;$(zn(a));const G=a?.agents;if(typeof G?.subscribe=="function")try{const fe=G.subscribe(()=>{$(zn(a))});return()=>{typeof fe=="function"&&fe()}}catch{}},[i.initialAgentCountsByModel]),t.useEffect(()=>{if(i.initialSpendByModel&&i.initialMonitorByModel)return;let G=!1;return(async()=>{var fe,Pe,Xe,De,D,ge;let ve=String(i.token||"").trim();if(!ve&&typeof i.loadToken=="function")try{ve=String(await i.loadToken()||"").trim()}catch{}if(!ve||G)return;const he=wi(ve);if(he){z(he.spendByModel),E(he.monitorByModel),A(he.telemetryNote);return}const{start_date:We,end_date:xe}=Jp();let Fe={},Ye={},Je=null;if($t(ve)){const X=Pt(a,{getToken:()=>ve}),[B,ce]=await Promise.all([X.fetchPaginatedUsageLogs({start_date:We,end_date:xe,pageSize:100,maxPages:5}).catch(()=>null),vo(a).catch(()=>null)]);if(G)return;if(B!=null&&B.data&&Array.isArray(B.data.byModel)){for(const me of B.data.byModel){if(!(me!=null&&me.model))continue;const Ie=typeof me.actual_cost=="number"?me.actual_cost:me.cost;typeof Ie=="number"&&Number.isFinite(Ie)&&(Fe[me.model]=Ie)}B.data.notice?Je=`Gasto de 30 dias (${B.data.notice})`:B.status==="stale"&&(Je="Gasto de 30 dias em cache local")}const _e=ce?.by_model;if(_e&&typeof _e=="object")for(const[me,Ie]of Object.entries(_e)){const ot=typeof Ie?.p50_latency_ms=="number"?Ie.p50_latency_ms:null,je=typeof Ie?.total=="number"?Ie.total:0,Me=typeof Ie?.ok=="number"?Ie.ok:je,mt=je>0?Math.max(0,(je-Me)/je):null;Ye[me]={p50Ms:ot,health:mt!==null&&mt>=.05?"degraded":"healthy",errorRate:mt}}}else{const X=da(a,{getToken:()=>ve}),B=Jr(a),[ce,_e]=await Promise.all([X.getDashboardModels({start_date:We,end_date:xe}).catch(()=>null),Lr(B,ve,{range:"24h"}).catch(()=>null)]);if(G)return;if(ce!=null&&ce.data&&Array.isArray(ce.data.models)){for(const me of ce.data.models){if(!(me!=null&&me.model))continue;const Ie=typeof me.actual_cost=="number"?me.actual_cost:me.cost;typeof Ie=="number"&&Number.isFinite(Ie)&&(Fe[me.model]=Ie)}ce.status==="stale"&&(Je="Gasto de 30 dias em cache (API indispon\xEDvel no momento)")}if(_e!=null&&_e.data&&Array.isArray(_e.data.items))for(const me of _e.data.items){const Ie=String(me?.model||"").trim();if(!Ie)continue;const ot=typeof((Pe=(fe=me?.metrics)==null?void 0:fe.ttft)==null?void 0:Pe.p50_ms)=="number"?me.metrics.ttft.p50_ms:typeof((De=(Xe=me?.metrics)==null?void 0:Xe.duration)==null?void 0:De.p50_ms)=="number"?me.metrics.duration.p50_ms:null;Ye[Ie]={p50Ms:ot,health:((D=me?.health)==null?void 0:D.overall)??null,errorRate:typeof((ge=me?.metrics)==null?void 0:ge.error_rate)=="number"?me.metrics.error_rate:null}}}$d(ve,{spendByModel:Fe,monitorByModel:Ye,telemetryNote:Je}),z(Fe),E(Ye),A(Je)})(),()=>{G=!0}},[i.token]);const[k,O]=t.useState({}),F=t.useMemo(()=>i.catalogSnapshot?ta(i.catalogSnapshot):[],[i.catalogSnapshot]),H=t.useMemo(()=>F.filter(G=>G.needs_key_paste),[F]),M=t.useMemo(()=>F.filter(G=>!G.has_key),[F]),L=t.useMemo(()=>new Set(H.map(G=>G.provider_id)),[H]),V=t.useMemo(()=>F.length>0?To(F):i.activeGroups,[F,i.activeGroups]),re=t.useMemo(()=>{if(F.length===0)return i.activeGroupsMap;const G={};for(const fe of V)G[fe.id]=fe;return G},[F.length,V,i.activeGroupsMap]),K=t.useMemo(()=>Wd({models:i.models,disabledModels:i.disabledModels,activeGroups:V,activeGroupsMap:re,getModelGroups:i.getModelGroups,selectedGroup:s.group,searchQuery:s.search,showDisabled:s.state==="all",selectedProviders:s.providers,stateFilter:s.state,designationFilter:s.designation,qualityFilter:s.quality,costFilter:s.cost,sortBy:s.sort,spendByModel:T,monitorByModel:N,agentCountsByModel:I,usageByModelCache:i.usageByModelCache,modelTests:i.modelTests,modelQualifications:i.modelQualifications,qualityBench:i.qualityBench,quarantines:i.quarantines,vipPolicy:i.vipPolicy,catalogSnapshot:i.catalogSnapshot}),[i.models,i.disabledModels,V,re,i.getModelGroups,s,T,N,I,i.usageByModelCache,i.modelTests,i.modelQualifications,i.qualityBench,i.quarantines,i.vipPolicy,i.catalogSnapshot]),q=t.useMemo(()=>ld(K.visibleRows.length,u,s.pageSize),[K.visibleRows.length,u,s.pageSize]),oe=t.useMemo(()=>K.visibleRows.slice(q.startIndex,q.endIndex),[K.visibleRows,q.startIndex,q.endIndex]),U=t.useRef(i);U.current=i;const J=t.useMemo(()=>({onTest:G=>void U.current.onTestSingleModel(G),onQualify:G=>void U.current.onQualifySingleModel(G),onSetAccessMode:(G,fe)=>{h(null),U.current.onSetModelAccessMode(G,fe)},onRequestConfirm:(G,fe)=>{x(!1),h({modelId:G,action:fe})},onCancelConfirm:()=>h(null),onAcceptConfirm:(G,fe)=>{h(null),fe==="block"?U.current.onSetModelAccessMode(G,"blocked"):U.current.onToggleModel(G)},onToggleEnable:G=>{x(!1),U.current.onToggleModel(G)}}),[]),Q=(G,fe)=>{c(Pe=>({...Pe,[G]:fe})),g(1)},le=G=>{const fe=G;c(Pe=>{const Xe=Pe.providers.includes(fe)?Pe.providers.filter(De=>De!==fe):[...Pe.providers,fe];return{...Pe,providers:Xe}}),g(1)},be=()=>{p(""),c(G=>({...Tn,providers:[],pageSize:G.pageSize})),g(1)},j=G=>{const fe=[...K.activeRows,...K.disabledRows].map(Xe=>Xe.id),Pe=K.activeRows.map(Xe=>Xe.id);switch(x(!1),b(null),G){case"enable_filtered":i.onEnableFilteredBulk(fe);break;case"disable_filtered":i.onDisableFilteredBulk(Pe.length>0?Pe:fe);break;case"disable_free":i.onDisableFreeBulk();break;case"test_visible":i.onBatchTestVisible(Pe);break;case"qualify_visible":i.onBatchQualifyVisible(Pe);break;case"protect_vips":i.onQuickProtectVips();break;case"disable_unavailable":i.onBatchDisableUnavailable();break;case"refresh_catalog":i.onPullModels&&i.onPullModels();break}},se=G=>{if(x(!1),G.destructive){b(G.id);return}j(G.id)},ne=K.availableProviders.map(G=>({value:G,label:Vt[G]||G,brand:G,count:K.facetCounts.providers[G]??0})),te=[{value:"all",label:"Todos",count:K.facetCounts.groups.all??0},...V.map(G=>{const fe=L.has(G.id);return{value:G.id,label:$n(G.id,re),brand:Pa({platform:G.platformKey,groupId:G.id,groupLabel:G.groupName}),count:K.facetCounts.groups[G.id]??0,disabled:!G.enabled&&!fe,title:!G.enabled&&G.disabledReason?G.disabledReason:$n(G.id,re)}})],ue=[{id:"state",label:"Estado",value:s.state,defaultValue:"active",onChange:G=>Q("state",G),options:[{value:"active",label:"Ativos",count:K.facetCounts.state.active},{value:"disabled",label:"Desativados",count:K.facetCounts.state.disabled},{value:"all",label:"Todos",count:K.facetCounts.state.all}]},{id:"designation",label:"Designa\xE7\xE3o",value:s.designation,defaultValue:"all",onChange:G=>Q("designation",G),options:[{value:"all",label:"Todas",count:K.facetCounts.designation.all},{value:"auto",label:"Auto",count:K.facetCounts.designation.auto},{value:"vip",label:"VIP",count:K.facetCounts.designation.vip},{value:"blocked",label:"Bloqueado",count:K.facetCounts.designation.blocked}]},{id:"quality",label:"Qualidade",value:s.quality,defaultValue:"all",onChange:G=>Q("quality",G),options:[{value:"all",label:"Todas",count:K.facetCounts.quality.all},{value:"approved",label:"Aprovado tool-calling",count:K.facetCounts.quality.approved},{value:"rejected",label:"Reprovado",count:K.facetCounts.quality.rejected},{value:"unmeasured",label:"Sem medi\xE7\xE3o",count:K.facetCounts.quality.unmeasured}]},{id:"cost",label:"Custo",value:s.cost,defaultValue:"all",onChange:G=>Q("cost",G),options:[{value:"all",label:"Todos",count:K.facetCounts.cost.all},{value:"free",label:"Gr\xE1tis",count:K.facetCounts.cost.free},{value:"up_to_1",label:"At\xE9 US$ 1/M",count:K.facetCounts.cost.up_to_1},{value:"up_to_5",label:"At\xE9 US$ 5/M",count:K.facetCounts.cost.up_to_5},{value:"above_5",label:"Acima de US$ 5/M",count:K.facetCounts.cost.above_5}]}],we=m.trim()!==""||Id(s),ke=e(t.Fragment,null,i.isOfflineGroups&&e("span",{className:"nm-pill","data-tone":"warn",title:"Usando lista m\xEDnima offline porque a API da conta est\xE1 indispon\xEDvel"},"Sem conex\xE3o"),e("div",{className:"nm-models-actions-anchor"},e("button",{type:"button",className:"nm-models-menu-trigger","aria-haspopup":"menu","aria-expanded":f?"true":"false","data-models-bulk-trigger":"true",onClick:()=>{h(null),x(G=>!G)}},"A\xE7\xF5es \u25BE"),f&&e("div",{className:"nm-models-popover",role:"menu","aria-label":"A\xE7\xF5es em massa","data-models-bulk-menu":"true"},_i.map((G,fe)=>e(t.Fragment,{key:G.id},fe===3||fe===6?e("div",{className:"nm-models-menu-sep"}):null,e("button",{type:"button",role:"menuitem",className:"nm-models-menu-item","data-action-id":G.id,"data-destructive":G.destructive?"true":void 0,onClick:()=>se(G)},G.label)))))),Ee=C&&_i.find(G=>G.id===C)||null,Ke=K.disabledCount>0&&s.state!=="disabled",Oe=Ud(K.disabledCount,s.state==="all");return e("div",{className:"nm-models-wrap","data-models-tab-v3":"true"},e("style",{"data-models-tab-css":"true"},Gd),md(t,{dataFilterBarId:"models",searchValue:m,onSearchChange:G=>p(G),searchPlaceholder:"Buscar modelo ou ID",searchAriaLabel:"Buscar modelo",providerChips:ne,selectedProviders:s.providers,onToggleProvider:le,groupTabs:te,selectedGroup:s.group,onSelectGroup:G=>Q("group",G),facets:ue,filtersOpen:y,onToggleFiltersOpen:()=>v(G=>!G),activeFacetCount:ki(s),sortValue:s.sort,sortOptions:Pd,onSortChange:G=>Q("sort",G),matchedCount:K.visibleRows.length,totalCount:K.totalCatalogCount,itemNoun:"modelos",hasActiveFilters:we,onClearFilters:be,trailingActions:ke,hostIcons:w}),i.isConnected&&M.length>0&&e("div",{className:"nm-keyless-groups-list","data-keyless-groups-panel":"true",style:{display:"flex",flexDirection:"column",gap:"8px",marginBottom:"10px"}},...M.map(G=>{const fe=i.creatingKeyGroup===G.provider_id;return e("div",{key:`keyless-${G.provider_id}`,className:"nm-status-banner","data-tone":"info","data-keyless-group":G.provider_id,style:{display:"flex",flexWrap:"wrap",alignItems:"center",justifyContent:"space-between",gap:"10px",padding:"10px 12px",borderRadius:"var(--radius-md, 8px)",border:"1px solid var(--nm-border, currentColor)",background:"var(--nm-surface, transparent)"}},e("div",{style:{display:"flex",flexDirection:"column",gap:"2px",minWidth:"220px",flex:"1 1 240px"}},e("strong",{style:{fontSize:"13px"}},G.name),e("span",{style:{fontSize:"12px",color:"var(--nm-fg-secondary)"}},"Este grupo ainda n\xE3o tem uma chave ativa na sua conta.")),e("button",{type:"button",className:"nm-btn","data-variant":"primary","data-create-key-btn":G.provider_id,disabled:fe,onClick:()=>{i.onCreateGroupKey&&i.onCreateGroupKey(G)}},fe?"Criando chave...":`Criar chave para ${G.name}`))})),!i.isConnected&&H.length>0&&e("div",{className:"nm-missing-secrets-list","data-missing-secrets-panel":"true",style:{display:"flex",flexDirection:"column",gap:"8px",marginBottom:"10px"}},...H.map(G=>{const fe=k[G.provider_id]||"",Pe=i.savingLocalSecretGroup===G.provider_id;return e("div",{key:G.provider_id,className:"nm-status-banner","data-tone":"warn","data-missing-secret-group":G.provider_id,style:{display:"flex",flexWrap:"wrap",alignItems:"center",justifyContent:"space-between",gap:"10px",padding:"10px 12px",borderRadius:"var(--radius-md, 8px)",border:"1px solid var(--nm-border, currentColor)",background:"var(--nm-surface, transparent)"}},e("div",{style:{display:"flex",flexDirection:"column",gap:"2px",minWidth:"220px",flex:"1 1 240px"}},e("strong",{style:{fontSize:"13px"}},G.name),e("span",{style:{fontSize:"12px",opacity:.9}},`${G.warning||Aa} \xB7 ${G.models.length} modelos no cat\xE1logo`)),e("details",{"data-manual-key-fallback":G.provider_id},e("summary",{style:{cursor:"pointer",fontSize:"12.5px",fontWeight:500,color:"var(--nm-fg)",userSelect:"none"}},"Usar outra chave"),e("div",{style:{display:"flex",alignItems:"center",gap:"8px",flexWrap:"wrap",marginTop:"8px"}},e("input",{type:"password",className:"nm-input","data-paste-secret-input":G.provider_id,"aria-label":`Colar chave do grupo ${G.name}`,placeholder:"Chave de API",value:fe,onChange:Xe=>O(De=>{var D;return{...De,[G.provider_id]:String(((D=Xe?.target)==null?void 0:D.value)??"")}}),style:{minWidth:"180px",padding:"6px 10px",fontSize:"12px"}}),e("button",{type:"button",className:"nm-btn","data-variant":"primary","data-save-secret-btn":G.provider_id,disabled:Pe||!fe.trim(),onClick:()=>{i.onSaveGroupLocalSecret&&fe.trim()&&i.onSaveGroupLocalSecret(G.provider_id,fe.trim())}},Pe?"Salvando...":"Salvar chave"))))})),Ee&&e("div",{className:"nm-models-confirm",role:"alertdialog","aria-label":Ee.confirmTitle||Ee.label,"data-models-confirm-dialog":Ee.id},e("div",{className:"nm-models-confirm-text"},e("span",{className:"nm-models-confirm-title"},Ee.confirmTitle||Ee.label),e("span",{className:"nm-models-confirm-desc"},Ee.confirmDescription||"Confirme para aplicar esta a\xE7\xE3o em massa.")),e("div",{className:"nm-models-confirm-btns"},e("button",{type:"button",className:"nm-btn","data-confirm-cancel":"true",onClick:()=>b(null)},"Cancelar"),e("button",{type:"button",className:"nm-btn","data-variant":"danger","data-confirm-accept":Ee.id,onClick:()=>j(Ee.id)},"Confirmar"))),e("section",{className:"nm-models-panel","aria-label":"Lista de modelos"},e("div",{className:"nm-models-row is-head",role:"row","data-models-table-head":"true"},e("span",null,"Modelo"),e("span",null,"Grupo"),e("span",null,"Gasto 30 d"),e("span",null,"Lat\xEAncia"),e("span",null,"Estado"),e("span",{className:"nm-models-head-actions"},"A\xE7\xF5es")),i.loadingCatalog&&K.totalCatalogCount===0?[0,1,2,3,4].map(G=>e("div",{key:`skel-${G}`,className:"nm-models-skel-row"},e("span",{className:"nm-skeleton",style:{height:"16px",width:"70%"}}),e("span",{className:"nm-skeleton",style:{height:"14px",width:"80%"}}),e("span",{className:"nm-skeleton",style:{height:"14px",width:"75%"}}),e("span",{className:"nm-skeleton",style:{height:"14px",width:"65%"}}),e("span",{className:"nm-skeleton",style:{height:"14px",width:"70%"}}),e("span",{className:"nm-skeleton",style:{height:"20px",width:"20px"}}))):oe.length===0?e("div",{className:"nm-models-empty","data-models-empty":"true"},e("span",{className:"nm-models-empty-title"},K.totalCatalogCount===0?"Nenhum modelo carregado ainda.":"Nenhum modelo com esses filtros"),e("div",{style:{display:"flex",gap:"8px",flexWrap:"wrap",justifyContent:"center"}},we&&e("button",{type:"button",className:"nm-btn","data-empty-clear-filters":"true",onClick:be},"Limpar filtros"),K.disabledCount>0&&s.state==="active"&&e("button",{type:"button",className:"nm-btn","data-empty-show-disabled":"true",onClick:()=>Q("state","all")},"Mostrar desativados"),K.totalCatalogCount===0&&i.onPullModels&&e("button",{type:"button",className:"nm-btn","data-variant":"primary",onClick:()=>{var G;return void((G=i.onPullModels)==null?void 0:G.call(i))}},"Atualizar cat\xE1logo"))):oe.map(G=>{const fe={row:G,confirmAction:S&&S.modelId===G.id?S.action:null,hostIcons:w,hostUI:i.hostUI,onTest:J.onTest,onQualify:J.onQualify,onSetAccessMode:J.onSetAccessMode,onRequestConfirm:J.onRequestConfirm,onCancelConfirm:J.onCancelConfirm,onAcceptConfirm:J.onAcceptConfirm,onToggleEnable:J.onToggleEnable};return n?e(r,{key:G.id,...fe}):o(fe)}),gd(t,{pagination:q,onPageChange:G=>g(G),onPageSizeChange:G=>Q("pageSize",G)}),Ke&&e("div",{className:"nm-models-footer","data-models-disabled-footer":"true"},e("span",{className:"nm-num"},Oe.text),e("button",{type:"button",className:"nm-models-linkbtn","data-models-toggle-disabled":"true",onClick:()=>Q("state",s.state==="all"?"active":"all")},Oe.actionLabel))),R&&e("div",{className:"nm-models-source-note"},R))}}const Xp=`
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
`,ao=["actual_cost","requests","total_tokens"],Si=[{id:"today",label:"Hoje"},{id:"7d",label:"7 d"},{id:"30d",label:"30 d"}];function Ni(a,t,e){if(t==="all")return[...ao];if(!(e!=null&&e.multi))return[t];const o=new Set(a.length>0?a:ao);if(o.has(t)){if(o.size===1)return[t];o.delete(t)}else o.add(t);return ao.filter(n=>o.has(n))}function Pn(a){return a<10?`0${a}`:String(a)}function Hd(a){return`${a.getFullYear()}-${Pn(a.getMonth()+1)}-${Pn(a.getDate())}`}function Jd(){try{const a=Intl.DateTimeFormat().resolvedOptions().timeZone;if(a&&typeof a=="string")return a}catch{}return"UTC"}function oo(a,t=new Date,e=Jd()){const o=new Date(t.getTime()),n=new Date(t.getTime());let r="day";return a==="today"?r="hour":a==="7d"?(n.setDate(n.getDate()-6),r="day"):(n.setDate(n.getDate()-29),r="day"),{period:a,start_date:Hd(n),end_date:Hd(o),granularity:r,timezone:e}}function Ci(a){const t=Fn(a.start_date),e=Fn(a.end_date);if(!t||!e)return{...a};const o=Date.UTC(t.year,t.month-1,t.day),n=Date.UTC(e.year,e.month-1,e.day),r=Math.max(1,Math.round((n-o)/864e5)+1),i=o-864e5,l=i-(r-1)*864e5,d=s=>{const c=new Date(s);return`${c.getUTCFullYear()}-${Pn(c.getUTCMonth()+1)}-${Pn(c.getUTCDate())}`};return{period:a.period,start_date:d(l),end_date:d(i),granularity:a.granularity,timezone:a.timezone}}function En(a,t,e=!0){if(typeof a!="number"||!Number.isFinite(a)||typeof t!="number"||!Number.isFinite(t)||t<=0)return{pct:null,label:null,tone:"neutral"};const o=Math.round((a-t)/t*100),n=`${o>0?"+":o<0?"\u2212":""}${Math.abs(o)}% vs per\xEDodo anterior`,r=o===0?"neutral":e?o<0?"ok":"warn":o>0?"ok":"warn";return{pct:o,label:n,tone:r}}const Yp=new Intl.PluralRules("pt-BR");function Yt(a){return typeof a!="number"||!Number.isFinite(a)?"\u2014":Math.round(a).toLocaleString("pt-BR")}function no(a,t,e){const o=typeof a=="number"&&Number.isFinite(a)?Math.abs(Math.round(a)):0;return Yp.select(o)==="one"&&o===1?t:e}function ro(a,t,e){return`${Yt(a)} ${no(a,t,e)}`}function Ft(a){if(typeof a!="number"||!Number.isFinite(a))return"\u2014";const t=Math.abs(a),e=a<0?"-":"";return t>=1e9?`${e}${new Intl.NumberFormat("pt-BR",{minimumFractionDigits:2,maximumFractionDigits:2}).format(t/1e9)}B`:t>=1e6?`${e}${new Intl.NumberFormat("pt-BR",{minimumFractionDigits:2,maximumFractionDigits:2}).format(t/1e6)}M`:t>=1e3?`${e}${new Intl.NumberFormat("pt-BR",{minimumFractionDigits:1,maximumFractionDigits:1}).format(t/1e3)}k`:Yt(a)}function wt(a){if(typeof a!="number"||!Number.isFinite(a))return"\u2014";const t=Math.abs(a),e=t>0&&t<.01?4:2,o=new Intl.NumberFormat("pt-BR",{minimumFractionDigits:e,maximumFractionDigits:e}).format(t);return a<0?`-US$ ${o}`:`US$ ${o}`}function Mi(a){return typeof a!="number"||!Number.isFinite(a)||a<0?"\u2014":a>=1e3?`${new Intl.NumberFormat("pt-BR",{minimumFractionDigits:2,maximumFractionDigits:2}).format(a/1e3)} s`:`${Math.round(a)} ms`}function Qd(a){if(!a)return"\u2014";const t=Date.parse(a);if(!Number.isFinite(t))return"\u2014";try{return new Date(t).toLocaleString("pt-BR",{day:"2-digit",month:"2-digit",hour:"2-digit",minute:"2-digit"})}catch{return a.slice(0,16).replace("T"," ")}}const Xd=["jan.","fev.","mar.","abr.","mai.","jun.","jul.","ago.","set.","out.","nov.","dez."];function Fn(a){const t=/^(\d{4})-(\d{2})-(\d{2})$/.exec(String(a||"").trim());return t?{year:Number(t[1]),month:Number(t[2]),day:Number(t[3])}:null}function Ro(a,t){const e=Fn(a),o=Fn(t);if(!e||!o)return a&&t&&a===t?a:`${a} a ${t}`;const n=Xd[e.month-1]||String(e.month),r=Xd[o.month-1]||String(o.month);return e.year===o.year&&e.month===o.month&&e.day===o.day?`${e.day} de ${n}`:e.year===o.year&&e.month===o.month?`${e.day} a ${o.day} de ${r}`:e.year===o.year?`${e.day} de ${n} a ${o.day} de ${r}`:`${e.day} de ${n} de ${e.year} a ${o.day} de ${r} de ${o.year}`}function _t(a){var t,e,o,n;return!a||a.status!=="error"?null:Ma((t=a.error)==null?void 0:t.http_status,(e=a.error)==null?void 0:e.message)?Mt:(o=a.error)!=null&&o.http_status?`erro: ${a.error.http_status}`:`erro: ${((n=a.error)==null?void 0:n.message)||"indispon\xEDvel"}`}function io(a){return a?a.status==="error"?"error":a.status==="stale"||a.source==="cache"?"stale":a.status==="live"||a.status==="empty"?"live":"error":"stale"}function Ai(a,t,e){return t>0?Number.isFinite(a)&&a>0?a:0:Number.isFinite(e)&&e>0?e:0}function Yd(a){if(!Array.isArray(a)||a.length===0)return[];const t=new Map;for(const e of a){const o=typeof e?.status_code=="number"&&Number.isFinite(e.status_code)?e.status_code:0;let n=t.get(o);n||(n={status_code:o,count:0,categories:{},latest_at:null,sample_message:null},t.set(o,n)),n.count+=1;const r=(e?.category||e?.error_type||e?.error_phase||"outro").trim()||"outro";n.categories[r]=(n.categories[r]||0)+1,e!=null&&e.created_at&&(!n.latest_at||e.created_at>n.latest_at)&&(n.latest_at=e.created_at),!n.sample_message&&e!=null&&e.message&&e.message.trim()&&(n.sample_message=e.message.trim())}return Array.from(t.values()).sort((e,o)=>o.count-e.count||o.status_code-e.status_code)}function Zd(a,t){if(!Array.isArray(a)||a.length===0)return[];const e=t&&typeof t=="object"?t:null;return a.map(o=>{var n;const r=e?e[String(o.id)]:void 0,i=typeof o.usage_1d=="number"&&Number.isFinite(o.usage_1d)?Number(o.usage_1d):null,l=typeof o.quota=="number"&&Number.isFinite(o.quota)?o.quota:null,d=typeof o.quota_used=="number"&&Number.isFinite(o.quota_used)?o.quota_used:null,s=r&&typeof r.today_actual_cost=="number"&&Number.isFinite(r.today_actual_cost)?r.today_actual_cost:i,c=r&&typeof r.total_actual_cost=="number"&&Number.isFinite(r.total_actual_cost)?r.total_actual_cost:d!==null&&d>0?d:null;return{id:o.id,name:o.name||`Chave #${o.id}`,status:o.status||"unknown",group_name:((n=o.group)==null?void 0:n.name)||null,today_cost:s,total_cost:c,quota:l,quota_used:d,last_used_at:o.last_used_at||null}}).sort((o,n)=>{const r=o.total_cost??-1,i=n.total_cost??-1;if(i!==r)return i-r;const l=o.today_cost??-1,d=n.today_cost??-1;return d!==l?d-l:o.name.localeCompare(n.name)})}function eu(a){var t,e,o;if(!a)return[];const n=(t=a.snapshot.data)==null?void 0:t.trend;if(Array.isArray(n)&&n.length>0)return n;const r=(o=(e=a.trendFallback)==null?void 0:e.data)==null?void 0:o.trend;return Array.isArray(r)&&r.length>0?r:[]}function tu(a){var t;const e=(t=a?.snapshot.data)==null?void 0:t.models;return!Array.isArray(e)||e.length===0?[]:[...e].sort((o,n)=>(n.actual_cost||0)-(o.actual_cost||0)||(n.requests||0)-(o.requests||0))}function au(a,t){if(!a)return"";if(t==="hour"){const o=a.match(/(\d{2}:\d{2})/);return o?o[1]:a.slice(-5)}const e=a.match(/(\d{4})-(\d{2})-(\d{2})/);return e?`${e[3]}/${e[2]}`:a}function ou(a){return a>=500?"danger":a===429||a>=400?"warn":"info"}function Zp(a){const t=a.toLowerCase();return t==="active"?"ok":t==="inactive"||t==="disabled"?"warn":t==="revoked"||t==="expired"?"danger":"neutral"}function qo(a,t){var e;const o=t.state==="live"?"ok":t.state==="stale"?"warn":"danger",n=t.label||(t.state==="live"?"Ao vivo":t.state==="stale"?t.revalidating?"Em cache (atualizando\u2026)":"Em cache":"Erro"),r=$o(t.updatedAt),i=(e=t.hostUI)==null?void 0:e.RelativeTime,l=t.updatedAt&&typeof i=="function"&&r!==null?a.createElement(i,{timestamp:r}):t.updatedAt?`atualizado ${yn(t.updatedAt)}`:null;return a.createElement("span",{className:"ut-meta","data-state":t.state,title:t.source},a.createElement("span",{className:"ut-meta-status"},a.createElement("span",{className:"ut-dot","data-tone":o,"aria-hidden":"true"}),a.createElement("span",null,n)),l?a.createElement("span",{className:"nm-num"},l):null)}function Ti(a,t,e){return`usage_above_fold_v1:${a}:${t}:${e}`}function xa(a,t){return{status:"empty",data:t,fetched_at:null,source:"none",route:a}}function em(a){let t=0,e=0,o=0,n=0,r=0,i=0,l=0,d=0,s=0;for(const c of a){const m=Number(c.cache_creation_tokens||0),p=Number(c.cache_read_tokens||0);t+=Number(c.requests||0),e+=Number(c.input_tokens||0),o+=Number(c.output_tokens||0),n+=m,r+=p,i+=m+p,l+=Number(c.total_tokens||0),d+=Number(c.cost||0),s+=Number(c.actual_cost??c.cost??0)}return{total_requests:t,total_input_tokens:e,total_output_tokens:o,total_cache_creation_tokens:n,total_cache_read_tokens:r,total_cache_tokens:i,total_tokens:l,total_cost:d,total_actual_cost:s,average_duration_ms:0}}function Ii(a,t,e){var o,n,r;const i=e?.now||new Date,l=oo(t,i,e?.timezone),d=e?.granularity||l.granularity,s=Ps(a,{start_date:l.start_date,end_date:l.end_date,timezone:l.timezone}),c=Es(a,Ti(t,l.start_date,l.end_date));if(!s&&!(c!=null&&c.data))return null;const m=s?.points||[],p=s?.fetched_at||c?.fetched_at||i.toISOString(),u=((o=c?.data)==null?void 0:o.stats)??(m.length>0?em(m):null),g=((n=c?.data)==null?void 0:n.previousStats)??null,y=Array.isArray((r=c?.data)==null?void 0:r.models)?c.data.models:[];return{period:t,granularity:d,range:l,stats:{status:u?"stale":"empty",data:u,fetched_at:p,source:"cache",route:"cache:shared"},previousStats:g?{status:"stale",data:g,fetched_at:p,source:"cache",route:"cache:shared"}:null,snapshot:{status:m.length>0||y.length>0?"stale":"empty",data:{generated_at:p,start_date:l.start_date,end_date:l.end_date,granularity:d,trend:m,models:y},fetched_at:p,source:"cache",route:"cache:shared_daily_curve"},trendFallback:null,apiKeys:xa("lazy:api_keys",{items:[],total:0,page:1,page_size:100,pages:0}),apiKeysUsage:xa("lazy:api_keys_usage",{stats:{}}),errors:xa("lazy:errors",{items:[],total:0,page:1,page_size:100,pages:0}),logs:xa("lazy:logs",{items:[],total:0,page:1,page_size:100,pages:0}),logsNotice:null,belowFoldLoaded:!1}}async function zi(a,t,e){var o;const n=e?.now||new Date,r=oo(t,n,e?.timezone),i=Ci(r),l=e?.granularity||r.granularity,d=e?.mcpClient||Pt(a,{getToken:e?.getToken||(()=>null),storage:e?.storage,now:()=>n.getTime()}),s={start_date:r.start_date,end_date:r.end_date,timezone:r.timezone},c=Gt(n.getTime()),[m,p,u]=await Promise.all([d.getUsageStats({...s,todayDateKey:c}),d.fetchDailyUsageCurve({start_date:r.start_date,end_date:r.end_date,timezone:r.timezone,concurrency:e?.maxConcurrency??6,todayDateKey:c}),d.getUsageStats({start_date:i.start_date,end_date:i.end_date,timezone:i.timezone,todayDateKey:c})]),g=((o=p.data)==null?void 0:o.trend)||[],y=p.status==="error"?"error":p.status==="stale"?"stale":g.length>0?"live":"empty",v={status:y,data:y==="error"?null:{generated_at:p.fetched_at||n.toISOString(),start_date:r.start_date,end_date:r.end_date,granularity:l,trend:g,models:[]},fetched_at:p.fetched_at||m.fetched_at,source:p.source,route:"mcp:user_get_usage_stats(above_fold)",error:y==="error"?p.error:void 0};return(m.data||u.data)&&kr(e?.storage,Ti(t,r.start_date,r.end_date),{stats:m.data,previousStats:u.data},m.fetched_at||p.fetched_at||n.toISOString(),"mcp:above_fold"),{period:t,granularity:l,range:r,stats:m,previousStats:u,snapshot:v,trendFallback:null}}async function $i(a,t,e){var o,n,r,i,l,d,s,c;const m=e?.now||new Date,p=e?.mcpClient||Pt(a,{getToken:e?.getToken||(()=>null),storage:e?.storage,now:()=>m.getTime()}),u={start_date:t.start_date,end_date:t.end_date,timezone:t.timezone},[g,y]=await Promise.all([p.fetchPaginatedUsageLogs({...u,pageSize:100,maxPages:e?.maxLogPages??5}),p.listApiKeys({page:1,page_size:100})]),v=((o=g.data)==null?void 0:o.byModel)||[],f=Gt(m.getTime()),x={},S=((n=g.data)==null?void 0:n.byApiKey)||{},h=Array.isArray((r=y.data)==null?void 0:r.items)?y.data.items:[],C=E=>{if(!E)return!1;const R=Date.parse(E);return Number.isFinite(R)?Gt(R)===f:String(E).slice(0,10)===f},b=h.filter(E=>typeof E.usage_1d=="number"&&Number.isFinite(E.usage_1d)?!1:C(E.last_used_at)||!!S[E.id]).slice(0,12),w=new Map;b.length>0&&typeof p.getUsageStats=="function"&&await cn(b,4,async E=>{try{const R=await p.getUsageStats({api_key_id:E.id,start_date:f,end_date:f,timezone:t.timezone,todayDateKey:f});R.status!=="error"&&R.data&&typeof R.data.total_actual_cost=="number"&&Number.isFinite(R.data.total_actual_cost)&&w.set(E.id,R.data.total_actual_cost)}catch{}});const _=new Set;for(const E of h){_.add(E.id);const R=S[E.id],A=typeof E.usage_1d=="number"&&Number.isFinite(E.usage_1d)?Number(E.usage_1d):null,I=w.has(E.id)?w.get(E.id):null,$=R&&typeof R.today_actual_cost=="number"&&(R.today_requests>0||t.start_date===f)?R.today_actual_cost:null,k=C(E.last_used_at),O=A??I??$??(E.last_used_at&&!k?0:null),F=typeof E.quota_used=="number"&&Number.isFinite(E.quota_used)?E.quota_used:null,H=R&&Number.isFinite(R.actual_cost)?R.actual_cost:null;let M=null;F!==null&&F>0?M=Math.max(F,O??0):H!==null?M=Math.max(H,O??0):O!==null&&(M=O),(O!==null||M!==null)&&(x[String(E.id)]={api_key_id:E.id,today_actual_cost:O??null,total_actual_cost:M??null})}for(const[E,R]of Object.entries(S)){const A=Number(E);_.has(A)||(x[E]={api_key_id:A,today_actual_cost:R.today_requests>0||t.start_date===f?R.today_actual_cost:0,total_actual_cost:R.actual_cost})}const T={status:y.status==="error"?"error":Object.keys(x).length>0?g.status==="stale"?"stale":"live":"empty",data:y.status==="error"?null:{stats:x},fetched_at:g.fetched_at||y.fetched_at,source:g.source,route:"mcp:user_list_usage",error:y.status==="error"?y.error:void 0},z={status:"empty",data:{items:[],total:0,page:1,page_size:100,pages:0},fetched_at:g.fetched_at||y.fetched_at,source:g.source,route:"mcp:unavailable"},N=g.status==="error"?{status:"error",data:null,fetched_at:g.fetched_at,source:g.source,route:g.route,error:g.error}:{status:g.status,data:{items:((i=g.data)==null?void 0:i.items)||[],total:((l=g.data)==null?void 0:l.total)||0,page:1,page_size:((d=g.data)==null?void 0:d.pageSize)||100,pages:((s=g.data)==null?void 0:s.pagesFetched)||1},fetched_at:g.fetched_at,source:g.source,route:g.route,error:g.error};return{models:v,apiKeys:y,apiKeysUsage:T,errors:z,logs:N,logsNotice:((c=g.data)==null?void 0:c.notice)??null,fetchedAt:g.fetched_at||y.fetched_at||m.toISOString()}}async function Pi(a,t,e){var o,n,r,i,l;const d=e?.now||new Date,s=oo(t,d,e?.timezone),c=Ci(s),m=e?.granularity||s.granularity,p={start_date:s.start_date,end_date:s.end_date,timezone:s.timezone},[u,g,y]=await Promise.all([a.getUsageStats(p),a.getDashboardSnapshotV2({...p,granularity:m,include_trend:!0,include_model_stats:!0,include_group_stats:!1}),a.getUsageStats({start_date:c.start_date,end_date:c.end_date,timezone:c.timezone})]);let v=null;g.status!=="error"&&(!Array.isArray((o=g.data)==null?void 0:o.trend)||g.data.trend.length===0)&&(v=await a.getDashboardTrend({...p,granularity:m}));const f=(r=(n=g.data)==null?void 0:n.trend)!=null&&r.length?g.data.trend:(i=v?.data)==null?void 0:i.trend;return m==="day"&&Array.isArray(f)&&f.length>0&&xr(e?.storage,f,{timezone:s.timezone},g.fetched_at||v?.fetched_at||d.toISOString(),g.route),(u.data||y.data)&&kr(e?.storage,Ti(t,s.start_date,s.end_date),{stats:u.data,previousStats:y.data,models:((l=g.data)==null?void 0:l.models)||[]},u.fetched_at||g.fetched_at||d.toISOString(),"rest:above_fold"),{period:t,granularity:m,range:s,stats:u,previousStats:y,snapshot:g,trendFallback:v}}async function Ei(a,t){var e;const o={start_date:t.start_date,end_date:t.end_date,timezone:t.timezone},[n,r,i]=await Promise.all([a.listApiKeys({page:1,page_size:100}),a.listUsageErrors({...o,page:1,page_size:100}),a.listUsage({...o,page:1,page_size:100})]);let l;const d=Array.isArray((e=n.data)==null?void 0:e.items)?n.data.items.map(s=>s.id).filter(s=>typeof s=="number"&&Number.isFinite(s)):[];return d.length>0?l=await a.getApiKeysUsage(d):l={status:n.status==="error"?"error":"empty",data:n.status==="error"?null:{stats:{}},fetched_at:n.fetched_at,source:n.source,route:"/usage/dashboard/api-keys-usage",error:n.error},{models:[],apiKeys:n,apiKeysUsage:l,errors:r,logs:i,logsNotice:null,fetchedAt:l.fetched_at||i.fetched_at||r.fetched_at}}async function tm(a,t,e){const o=oo(t,e?.now,e?.timezone),[n,r]=await Promise.all([Pi(a,t,e),Ei(a,o)]);return{period:n.period,granularity:n.granularity,range:n.range,stats:n.stats,previousStats:n.previousStats,snapshot:n.snapshot,trendFallback:n.trendFallback,apiKeys:r.apiKeys,apiKeysUsage:r.apiKeysUsage,errors:r.errors,logs:r.logs,logsNotice:r.logsNotice,belowFoldLoaded:!0}}async function am(a,t,e){var o;const n=e?.now||new Date,r=oo(t,n,e?.timezone),i=e?.mcpClient||Pt(a,{getToken:e?.getToken||(()=>null),storage:e?.storage,now:()=>n.getTime()}),[l,d]=await Promise.all([zi(a,t,{granularity:e?.granularity,now:n,timezone:e?.timezone,mcpClient:i,storage:e?.storage,maxConcurrency:e?.maxConcurrency}),$i(a,r,{now:n,mcpClient:i,storage:e?.storage,maxLogPages:e?.maxLogPages})]),s=((o=l.snapshot.data)==null?void 0:o.trend)||[],c=d.models,m=l.snapshot.status==="error"&&d.logs.status==="error"?"error":l.snapshot.status==="stale"||d.logs.status==="stale"?"stale":s.length>0||c.length>0?"live":"empty",p={status:m,data:m==="error"?null:{generated_at:l.snapshot.fetched_at||d.fetchedAt||n.toISOString(),start_date:l.range.start_date,end_date:l.range.end_date,granularity:l.granularity,trend:s,models:c},fetched_at:l.snapshot.fetched_at||d.fetchedAt||l.stats.fetched_at,source:l.snapshot.source!=="none"?l.snapshot.source:d.logs.source,route:"mcp:user_get_usage_stats+user_list_usage",error:m==="error"?l.snapshot.error||d.logs.error:void 0};return{period:l.period,granularity:l.granularity,range:l.range,stats:l.stats,previousStats:l.previousStats,snapshot:p,trendFallback:null,apiKeys:d.apiKeys,apiKeysUsage:d.apiKeysUsage,errors:d.errors,logs:d.logs,logsNotice:d.logsNotice,belowFoldLoaded:!0}}function nu(a){const t=a?.react,e=fi(t),o=od(t);return function(n){var r,i,l,d,s,c,m,p,u,g,y,v,f,x;const{token:S,loadToken:h,hostUI:C=null,apiClient:b,mcpClient:w,storage:_,now:T}=n,z=T||(()=>new Date),[N,E]=t.useState("7d"),[R,A]=t.useState(null),[I,$]=t.useState(()=>[...ao]),[k,O]=t.useState(()=>Ii(_,"7d",{now:z()})),[F,H]=t.useState(!1),[M,L]=t.useState(!1),[V,re]=t.useState(()=>typeof IntersectionObserver>"u"),K=t.useRef(null),q=t.useRef(0),oe=R||(N==="today"?"hour":"day"),U=t.useCallback(async()=>S&&S.trim()?S.trim():h?h():null,[S,h]),J=t.useRef(null);J.current?b&&J.current!==b&&(J.current=b):J.current=b||da(a,{getToken:U,storage:_}),t.useEffect(()=>{if(V)return;if(typeof IntersectionObserver>"u"){re(!0);return}const Y=K.current;if(!Y)return;const Ae=new IntersectionObserver(qe=>{qe.some(Ge=>Ge.isIntersecting)&&(re(!0),Ae.disconnect())},{rootMargin:"120px 0px"});return Ae.observe(Y),()=>Ae.disconnect()},[V]);const Q=t.useCallback(async(Y,Ae)=>{L(!0);try{let qe;if(!b&&(w||$t(await U()))){const Ge=w?null:await U();qe=await $i(a,Y,{now:z(),getToken:()=>Ge,mcpClient:w,storage:_})}else if(J.current)qe=await Ei(J.current,Y);else return;if(q.current!==Ae)return;O(Ge=>{var P;if(!Ge)return Ge;const ae=((P=Ge.snapshot.data)==null?void 0:P.models)||[],ee=qe.models.length>0?qe.models:ae,ye=Ge.snapshot.data?{...Ge.snapshot.data,models:ee}:ee.length>0?{generated_at:qe.fetchedAt||z().toISOString(),start_date:Ge.range.start_date,end_date:Ge.range.end_date,granularity:Ge.granularity,trend:[],models:ee}:null;return{...Ge,snapshot:{...Ge.snapshot,data:ye},apiKeys:qe.apiKeys,apiKeysUsage:qe.apiKeysUsage,errors:qe.errors,logs:qe.logs,logsNotice:qe.logsNotice,belowFoldLoaded:!0}})}finally{q.current===Ae&&L(!1)}},[b,w,U,_]),le=t.useCallback(async(Y,Ae)=>{const qe=++q.current,Ge=z(),P=Ii(_,Y,{granularity:Ae,now:Ge});P&&O(P),H(!0);try{let ae;if(!b&&(w||$t(await U()))){const ee=w?null:await U();ae=await zi(a,Y,{granularity:Ae,now:Ge,getToken:()=>ee,mcpClient:w,storage:_})}else if(J.current)ae=await Pi(J.current,Y,{granularity:Ae,now:Ge,storage:_});else return;if(q.current!==qe)return;O(ee=>({period:ae.period,granularity:ae.granularity,range:ae.range,stats:ae.stats,previousStats:ae.previousStats,snapshot:ae.snapshot,trendFallback:ae.trendFallback,apiKeys:ee!=null&&ee.belowFoldLoaded&&ee.period===ae.period?ee.apiKeys:xa("lazy:api_keys",{items:[],total:0,page:1,page_size:100,pages:0}),apiKeysUsage:ee!=null&&ee.belowFoldLoaded&&ee.period===ae.period?ee.apiKeysUsage:xa("lazy:api_keys_usage",{stats:{}}),errors:ee!=null&&ee.belowFoldLoaded&&ee.period===ae.period?ee.errors:xa("lazy:errors",{items:[],total:0,page:1,page_size:100,pages:0}),logs:ee!=null&&ee.belowFoldLoaded&&ee.period===ae.period?ee.logs:xa("lazy:logs",{items:[],total:0,page:1,page_size:100,pages:0}),logsNotice:ee!=null&&ee.belowFoldLoaded&&ee.period===ae.period?ee.logsNotice:null,belowFoldLoaded:!1})),V&&Q(ae.range,qe)}finally{q.current===qe&&H(!1)}},[b,w,U,_,V,Q]);t.useEffect(()=>{le(N,oe)},[N,oe,le]),t.useEffect(()=>{!V||!k||k.belowFoldLoaded||M||Q(k.range,q.current)},[V,k?.range.start_date,k?.range.end_date,k?.belowFoldLoaded,M,Q]);const be=Y=>{E(Y==="today"||Y==="30d"?Y:"7d"),A(null)},j=k?.stats||null,se=((r=k?.previousStats)==null?void 0:r.data)||null,ne=k?.snapshot||null,te=j?.data||null,ue=eu(k),we=tu(k),ke=Zd((i=k?.apiKeys.data)==null?void 0:i.items,(l=k?.apiKeysUsage.data)==null?void 0:l.stats),Ee=Yd((d=k?.errors.data)==null?void 0:d.items),Ke=t.useMemo(()=>{var Y;return xo(((Y=k?.logs.data)==null?void 0:Y.items)||[])},[(s=k?.logs.data)==null?void 0:s.items]),Oe=_t(j)||_t(ne),G=Oe?"error":io(j||ne),fe=j?.fetched_at||ne?.fetched_at||null,Pe=Gt(z().getTime()),Xe=C!=null&&C.Tabs?t.createElement(C.Tabs,{items:Si.map(Y=>({id:Y.id,label:Y.label})),value:N,onChange:be,variant:"segmented"}):t.createElement("div",{className:"nm-segmented",role:"tablist","aria-label":"Per\xEDodo de uso"},...Si.map(Y=>t.createElement("button",{key:Y.id,type:"button",role:"tab","aria-selected":N===Y.id,className:"nm-seg-btn","data-active":N===Y.id?"true":"false",onClick:()=>be(Y.id)},Y.label))),De=t.createElement("div",{className:"nm-shell-header-row",style:{display:"flex",alignItems:"center",justifyContent:"space-between",flexWrap:"wrap",gap:"12px"}},t.createElement("div",{style:{display:"flex",flexDirection:"column",gap:"4px",minWidth:0}},t.createElement("div",{style:{display:"flex",alignItems:"center",gap:"8px",flexWrap:"wrap"}},t.createElement("h3",{className:"nm-shell-title"},"Uso"),Oe?t.createElement("span",{className:"nm-pill","data-tone":"danger"},Oe):null),qo(t,{source:"Sub2API",updatedAt:fe,state:G,label:Oe||void 0,revalidating:F&&G==="stale",hostUI:C})),t.createElement("div",{style:{display:"flex",alignItems:"center",gap:"8px",flexWrap:"wrap"}},Xe,t.createElement("button",{type:"button",className:"nm-btn",disabled:F,onClick:()=>void le(N,oe)},F?"Atualizando\u2026":"Atualizar"))),D=te&&typeof te.total_cache_tokens=="number"?te.total_cache_tokens:te&&(typeof te.total_cache_creation_tokens=="number"||typeof te.total_cache_read_tokens=="number")?(te.total_cache_creation_tokens||0)+(te.total_cache_read_tokens||0):null,ge=F&&!k?ya(t,{count:4,height:76}):t.createElement("section",{className:"ut-summary","data-section":"usage-kpis"},t.createElement("div",{className:"ut-summary-hero"},t.createElement("div",null,t.createElement("div",{className:"ut-summary-kicker"},"Custo cobrado no per\xEDodo"),t.createElement("div",{className:"ut-summary-cost"},wt(te?.total_actual_cost)),t.createElement("div",{className:"ut-summary-sub"},te&&typeof te.total_cost=="number"?`Pre\xE7o de tabela: ${wt(te.total_cost)} (total real do servidor)`:k?`Janela ${Ro(k.range.start_date,k.range.end_date)} (total real do servidor)`:"Sem leitura no per\xEDodo")),k?t.createElement("span",{className:"ut-strip-sub"},k.period==="7d"&&k.range.end_date===Pe?`${Ro(k.range.start_date,k.range.end_date)} (6 dias completos + hoje parcial)`:k.period==="today"?`${Ro(k.range.start_date,k.range.end_date)} (hoje, parcial)`:Ro(k.range.start_date,k.range.end_date)):null),t.createElement("div",{className:"ut-summary-strip"},t.createElement("div",{className:"ut-strip-cell"},t.createElement("span",{className:"ut-strip-label"},"Requisi\xE7\xF5es"),t.createElement("span",{className:"ut-strip-val"},Yt(te?.total_requests)),t.createElement("span",{className:"ut-strip-sub"},j?.status==="stale"?"Cache local":"Chamadas contabilizadas")),t.createElement("div",{className:"ut-strip-cell"},t.createElement("span",{className:"ut-strip-label"},"Tokens"),t.createElement("span",{className:"ut-strip-val"},Ft(te?.total_tokens)),t.createElement("span",{className:"ut-strip-sub"},te?`Entrada ${Ft(te.total_input_tokens)}, sa\xEDda ${Ft(te.total_output_tokens)}, cache ${Ft(D)}`:"Entrada, sa\xEDda e cache")),t.createElement("div",{className:"ut-strip-cell"},t.createElement("span",{className:"ut-strip-label"},"Dura\xE7\xE3o m\xE9dia"),t.createElement("span",{className:"ut-strip-val"},Mi(te?.average_duration_ms)),t.createElement("span",{className:"ut-strip-sub"},j?.status==="stale"?"Cache local":"Tempo m\xE9dio por resposta")))),ve=_t(ne)||_t(k?.trendFallback),he=I.length===ao.length,We=I.length===1,xe=I[0]||"actual_cost",Fe=te&&typeof te.total_actual_cost=="number"?te.total_actual_cost:ue.reduce((Y,Ae)=>Y+Number(Ae.actual_cost||0),0),Ye=te&&typeof te.total_requests=="number"?te.total_requests:ue.reduce((Y,Ae)=>Y+Number(Ae.requests||0),0),Je=te&&typeof te.total_tokens=="number"?te.total_tokens:ue.reduce((Y,Ae)=>Y+Number(Ae.total_tokens||0),0),X=En(Fe,se?.total_actual_cost,!0),B=En(Ye,se?.total_requests,!1),ce=En(Je,se?.total_tokens,!1),_e={actual_cost:{id:"actual_cost",label:"Custo",totalLabel:wt(Fe),deltaLabel:X.label,deltaTone:X.tone,tone:"accent",accentColor:"var(--affordance-accent-prominent, var(--nm-primary, AccentColor))",formatValue:wt},requests:{id:"requests",label:"Requisi\xE7\xF5es",totalLabel:Yt(Ye),deltaLabel:B.label,deltaTone:B.tone,tone:"info",formatValue:Yt},total_tokens:{id:"total_tokens",label:"Tokens",totalLabel:Ft(Je),deltaLabel:ce.label,deltaTone:ce.tone,tone:"ok",formatValue:Ft}},me=I.map(Y=>_e[Y]),Ie=ue.map(Y=>{const Ae=au(Y.date,oe),qe=oe==="day"&&String(Y.date||"").slice(0,10)===Pe;return{id:Y.date,label:Ae,tooltipTitle:qe?`${Ae} (hoje, parcial)`:Ae,isPartialToday:qe,values:{actual_cost:Number(Y.actual_cost||0),requests:Number(Y.requests||0),total_tokens:Number(Y.total_tokens||0)},formattedValues:{actual_cost:wt(Y.actual_cost),requests:Yt(Y.requests),total_tokens:Ft(Y.total_tokens)}}}),ot=Y=>xe==="requests"?Yt(Y):xe==="total_tokens"?Ft(Y):wt(Y),je=ue.map(Y=>{const Ae=au(Y.date,oe),qe=oe==="day"&&String(Y.date||"").slice(0,10)===Pe,Ge=xe==="requests"?Y.requests:xe==="total_tokens"?Y.total_tokens:Y.actual_cost;return{id:Y.date,label:Ae,value:Ge,isPartialToday:qe,tooltipTitle:qe?`${Ae} (hoje, parcial)`:Ae,tooltipValue:ot(Ge),tooltipSub:`${Ft(Y.total_tokens)} ${no(Y.total_tokens,"token","tokens")}, ${ro(Y.requests,"requisi\xE7\xE3o","requisi\xE7\xF5es")}`}}),Me=t.createElement("section",{className:"ui-card-pad","data-section":"usage-trend","data-trend-mode":We?"single":"multiples","data-selected-metrics":I.join(",")},t.createElement("div",{className:"ut-section-head"},t.createElement("div",{style:{display:"flex",alignItems:"center",gap:"8px",flexWrap:"wrap"}},t.createElement("h4",{className:"ut-section-title"},"Tend\xEAncia"),t.createElement("span",{className:"nm-pill"},oe==="hour"?"por hora":"por dia"),ve?t.createElement("span",{className:"nm-pill","data-tone":"danger"},ve):null),t.createElement("div",{style:{display:"flex",alignItems:"center",gap:"6px",flexWrap:"wrap"}},t.createElement("div",{className:"nm-segmented ut-metric-chips",role:"group","aria-label":"M\xE9tricas da tend\xEAncia"},t.createElement("button",{key:"all",type:"button",className:"nm-seg-btn","data-metric-chip":"all","data-active":he?"true":"false","aria-pressed":he,onClick:()=>$(Y=>Ni(Y,"all"))},"Todas"),...[{id:"actual_cost",label:"Custo"},{id:"requests",label:"Requisi\xE7\xF5es"},{id:"total_tokens",label:"Tokens"}].map(Y=>{const Ae=!he&&I.includes(Y.id);return t.createElement("button",{key:Y.id,type:"button",className:"nm-seg-btn","data-metric-chip":Y.id,"data-active":Ae?"true":"false","aria-pressed":Ae,title:`Mostrar s\xF3 ${Y.label} (\u2318 ou Ctrl+clique para combinar)`,onClick:qe=>$(Ge=>Ni(Ge,Y.id,{multi:!!(qe!=null&&qe.metaKey||qe!=null&&qe.ctrlKey)}))},Y.label)})),t.createElement("div",{className:"nm-segmented",role:"group","aria-label":"Granularidade da tend\xEAncia"},...[{id:"hour",label:"Hora"},{id:"day",label:"Dia"}].map(Y=>t.createElement("button",{key:Y.id,type:"button",className:"nm-seg-btn","data-granularity-btn":Y.id,"data-active":oe===Y.id?"true":"false",onClick:()=>A(Y.id)},Y.label))))),ve?Et(t,{title:`Falha ao carregar tend\xEAncia (${ve})`,description:((c=ne?.error)==null?void 0:c.message)||"A API n\xE3o respondeu para o per\xEDodo selecionado.",hostUI:C}):F&&ue.length===0?ya(t,{count:3,height:68}):ue.length>0?We?t.createElement(e,{points:je,width:680,height:160,tone:xe==="actual_cost"?"accent":xe==="requests"?"info":"ok",accentColor:xe==="actual_cost"?"var(--affordance-accent-prominent, var(--nm-primary, AccentColor))":void 0,panelBgColor:"var(--nm-card-bg, var(--bg-panel, Canvas))",gridColor:"var(--nm-border, var(--border-primary))",mutedColor:"var(--nm-muted, var(--text-tertiary))",borderStrongColor:"var(--nm-border-strong, var(--border-prominent))",surfaceInsetColor:"var(--nm-surface-inset, var(--surface-inset, Canvas))",fixedReadout:!0,readoutMetricId:xe,readoutMetricLabel:_e[xe].label,ariaLabel:`Gr\xE1fico de tend\xEAncia de ${_e[xe].label}`}):t.createElement(o,{series:me,points:Ie,width:680,rowHeight:74,ariaLabel:"Tend\xEAncia em pequenos m\xFAltiplos sincronizados"}):Et(t,{title:"Sem s\xE9rie temporal no per\xEDodo",description:"Nenhum ponto de consumo retornado pelo gateway para esta janela.",hostUI:C})),mt=!V||M&&!(k!=null&&k.belowFoldLoaded),Qe=we.slice(0,12),jt=Qe.reduce((Y,Ae)=>Math.max(Y,Number(Ae.actual_cost||0)),0),Bt=((m=k?.logs.data)==null?void 0:m.total)??0,_a=((u=(p=k?.logs.data)==null?void 0:p.items)==null?void 0:u.length)??0,Ot=k!=null&&k.logsNotice?Bt>_a?`${k.logsNotice} de ${Yt(Bt)}`:k.logsNotice:null,na=Qe.reduce((Y,Ae)=>Y+Number(Ae.actual_cost||0),0),ra=t.createElement("section",{className:"ui-card-pad","data-section":"usage-models"},t.createElement("div",{className:"ut-section-head"},t.createElement("div",{style:{display:"flex",alignItems:"center",gap:"8px",flexWrap:"wrap"}},t.createElement("h4",{className:"ut-section-title"},"Ranking de modelos"),Ot?t.createElement("span",{className:"nm-pill"},Ot):null),qo(t,{source:k!=null&&k.logsNotice?"mcp:user_list_usage":"snapshot-v2",updatedAt:k?.logs.fetched_at||ne?.fetched_at||null,state:io(k!=null&&k.logsNotice?k?.logs:ne),label:_t(ne)||void 0,hostUI:C})),Ot&&Qe.length>0?t.createElement("div",{className:"ut-strip-sub",style:{marginBottom:"8px"}},`Subtotal na amostra: ${wt(na)} (n\xE3o inclui requisi\xE7\xF5es mais antigas fora da amostra)`):null,mt&&we.length===0?ya(t,{count:4,height:32}):_t(ne)?Et(t,{title:`Ranking indispon\xEDvel (${_t(ne)})`,description:(g=ne?.error)==null?void 0:g.message,hostUI:C}):we.length===0?Et(t,{title:"Sem consumo por modelo",description:"Nenhuma requisi\xE7\xE3o registrada no per\xEDodo selecionado.",hostUI:C}):Nn(t,{items:Qe.map(Y=>({id:Y.model,label:Y.model,leading:st(t,{model:Y.model,size:16,hostUI:C}),value:Ai(Y.actual_cost,jt,Y.requests),valueLabel:`${wt(Y.actual_cost)} (${ro(Y.requests,"requisi\xE7\xE3o","requisi\xE7\xF5es")})`,secondaryLabel:`${Ft(Y.total_tokens)} ${no(Y.total_tokens,"token","tokens")}`,tone:"accent"})),ariaLabel:jt>0?"Ranking de modelos por custo cobrado":"Ranking de modelos por requisi\xE7\xF5es"})),dt=_t(k?.apiKeys)||_t(k?.apiKeysUsage),et=t.createElement("section",{className:"ui-card","data-section":"usage-api-keys"},t.createElement("div",{style:{display:"flex",alignItems:"center",justifyContent:"space-between",flexWrap:"wrap",gap:"8px",padding:"14px 16px 10px"}},t.createElement("div",{style:{display:"flex",alignItems:"center",gap:"8px",flexWrap:"wrap"}},t.createElement("h4",{className:"ut-section-title"},"Chaves de API"),dt?t.createElement("span",{className:"nm-pill","data-tone":"danger"},dt):null),qo(t,{source:"api-keys-usage",updatedAt:k?.apiKeysUsage.fetched_at||k?.apiKeys.fetched_at||null,state:dt?"error":io(k?.apiKeys),label:dt||void 0,hostUI:C})),mt&&ke.length===0?t.createElement("div",{style:{padding:"0 16px 16px"}},ya(t,{count:3,height:34})):_t(k?.apiKeys)?t.createElement("div",{style:{padding:"0 16px 16px"}},Et(t,{title:`Chaves indispon\xEDveis (${_t(k?.apiKeys)})`,description:(y=k?.apiKeys.error)==null?void 0:y.message,hostUI:C})):ke.length===0?t.createElement("div",{style:{padding:"0 16px 16px"}},Et(t,{title:"Nenhuma chave de API encontrada",description:"Crie ou vincule uma chave na conta NexusMind para acompanhar o consumo por chave.",hostUI:C})):t.createElement("div",{style:{width:"100%",overflowX:"auto"}},t.createElement("table",{className:"nm-table"},t.createElement("thead",null,t.createElement("tr",null,t.createElement("th",null,"Chave"),t.createElement("th",null,"Status"),t.createElement("th",null,"Hoje"),t.createElement("th",null,"Acumulado"),t.createElement("th",null,"Cota"),t.createElement("th",null,"\xDAltimo uso"))),t.createElement("tbody",null,...ke.map(Y=>{const Ae=Y.quota!==null&&Y.quota>0?`${wt(Y.quota_used)} / ${wt(Y.quota)}`:Y.quota===0?"ilimitada":"\u2014";return t.createElement("tr",{key:Y.id},t.createElement("td",null,t.createElement("div",{style:{fontWeight:600}},Y.name),Y.group_name?t.createElement("div",{style:{fontSize:"11.5px",color:"var(--nm-muted)"}},Y.group_name):null),t.createElement("td",null,t.createElement("span",{className:"nm-pill","data-tone":Zp(Y.status)},Y.status)),t.createElement("td",{className:"nm-num"},wt(Y.today_cost)),t.createElement("td",{className:"nm-num"},wt(Y.total_cost)),t.createElement("td",{className:"nm-num"},Ae),t.createElement("td",{className:"nm-num"},Qd(Y.last_used_at)))}))))),gt=_t(k?.errors),Da=t.createElement("section",{className:"ui-card-pad","data-section":"usage-errors"},t.createElement("div",{className:"ut-section-head"},t.createElement("div",{style:{display:"flex",alignItems:"center",gap:"8px",flexWrap:"wrap"}},t.createElement("h4",{className:"ut-section-title"},"Erros por status HTTP"),gt?t.createElement("span",{className:"nm-pill","data-tone":"danger"},gt):null),qo(t,{source:"/usage/errors",updatedAt:k?.errors.fetched_at||null,state:io(k?.errors),label:gt||void 0,hostUI:C})),mt&&Ee.length===0?ya(t,{count:3,height:32}):gt?Et(t,{title:`Falha ao consultar erros (${gt})`,description:((v=k?.errors.error)==null?void 0:v.http_status)===403?"Visualiza\xE7\xE3o de erros por usu\xE1rio desabilitada no servidor ou sem permiss\xE3o.":(f=k?.errors.error)==null?void 0:f.message,hostUI:C}):Ee.length===0?Et(t,{title:"Nenhum erro no per\xEDodo",description:"Nenhuma requisi\xE7\xE3o com falha retornada por /usage/errors nesta janela.",hostUI:C}):t.createElement("div",{style:{display:"flex",flexDirection:"column",gap:"8px"}},...Ee.map(Y=>{const Ae=Object.entries(Y.categories).sort((qe,Ge)=>Ge[1]-qe[1]).map(([qe,Ge])=>`${qe} (${Ge})`).join(", ");return t.createElement("div",{key:Y.status_code,className:"nm-list-row",style:{padding:"8px 0"}},t.createElement("div",{style:{display:"flex",flexDirection:"column",gap:"2px",minWidth:0}},t.createElement("div",{style:{display:"flex",alignItems:"center",gap:"8px",flexWrap:"wrap"}},t.createElement("span",{className:"nm-pill","data-tone":ou(Y.status_code)},`HTTP ${Y.status_code}`),t.createElement("span",{style:{fontSize:"12px",color:"var(--nm-fg-secondary)"}},Ae)),Y.sample_message?t.createElement("span",{style:{fontSize:"11.5px",color:"var(--nm-muted)",overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}},Y.sample_message):null),Za(t,{kind:"custom",label:no(Y.count,"ocorr\xEAncia","ocorr\xEAncias"),value:Yt(Y.count),tone:ou(Y.status_code)}))}))),zt=_t(k?.logs),Ua=Ke.totals.attributed_requests>0,Sa=Ke.agents.reduce((Y,Ae)=>Math.max(Y,Number(Ae.actual_cost||0)),0),Na=t.createElement("section",{className:"ui-card-pad","data-section":"usage-by-agent"},t.createElement("div",{className:"ut-section-head"},t.createElement("div",{style:{display:"flex",alignItems:"center",gap:"8px",flexWrap:"wrap"}},t.createElement("h4",{className:"ut-section-title"},"Por agente"),t.createElement("span",{className:"nm-pill nm-mono"},`${ja}<slug>`),Ot?t.createElement("span",{className:"nm-pill"},Ot):null,zt?t.createElement("span",{className:"nm-pill","data-tone":"danger"},zt):null),qo(t,{source:"/usage",updatedAt:k?.logs.fetched_at||null,state:io(k?.logs),label:zt||void 0,hostUI:C})),mt&&!Ua?ya(t,{count:3,height:32}):zt?Et(t,{title:`Logs de uso indispon\xEDveis (${zt})`,description:(x=k?.logs.error)==null?void 0:x.message,hostUI:C}):Ua?t.createElement("div",{style:{display:"flex",flexDirection:"column",gap:"12px"}},Ke.totals.unattributed_requests>0?t.createElement("div",{className:"ut-strip-sub"},`${ro(Ke.totals.unattributed_requests,"requisi\xE7\xE3o","requisi\xE7\xF5es")} sem session_id (chamadas diretas ao gateway fora do Roteador Local).`):null,Nn(t,{items:Ke.agents.map(Y=>{const Ae=Y.agent!==ua;return{id:Y.agent,label:Y.agent,value:Ai(Y.actual_cost,Sa,Y.requests),valueLabel:`${wt(Y.actual_cost)} (${ro(Y.requests,"requisi\xE7\xE3o","requisi\xE7\xF5es")})`,secondaryLabel:`${Ft(Y.tokens.total)} ${no(Y.tokens.total,"token","tokens")}, p50 ${Mi(Y.duration_ms.p50)}`,tone:Ae?"accent":"info"}}),ariaLabel:Sa>0?"Consumo agrupado por agente":"Requisi\xE7\xF5es agrupadas por agente"})):Et(t,{title:"Agentes ainda n\xE3o se identificam nas requisi\xE7\xF5es",description:Ke.totals.unattributed_requests>0?`${ro(Ke.totals.unattributed_requests,"requisi\xE7\xE3o","requisi\xE7\xF5es")} no per\xEDodo ${Ke.totals.unattributed_requests===1?"chegou":"chegaram"} sem session_id "${ja}<slug>". Assim que os agentes enviarem o cabe\xE7alho de sess\xE3o, o custo por agente aparece aqui.`:`Nenhuma requisi\xE7\xE3o identificada com session_id "${ja}<slug>" neste per\xEDodo.`,hostUI:C}));return t.createElement("div",{className:"nm-shell-body","data-usage-tab":"true","data-usage-period":N},t.createElement("style",{"data-usage-tab-css":"true"},Xp),De,ge,Me,t.createElement("div",{ref:K,className:"ut-below-fold","data-below-fold":"true","data-below-fold-visible":V?"true":"false","data-below-fold-loaded":k!=null&&k.belowFoldLoaded?"true":"false"},t.createElement("div",{className:"ut-grid2"},ra,Da),et,Na))}}const jo=Object.freeze({ok:"#3dd68c",warn:"#fbbf24",danger:"#f87171",info:"#60a5fa"}),Fi=`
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
  --nm-ok: var(--green-11, ${jo.ok});
  --nm-ok-soft: var(--green-3, color-mix(in srgb, var(--nm-ok) 14%, transparent));
  --nm-ok-border: var(--green-7, color-mix(in srgb, var(--nm-ok) 38%, transparent));
  --nm-warn: var(--amber-11, ${jo.warn});
  --nm-warn-soft: var(--amber-3, color-mix(in srgb, var(--nm-warn) 14%, transparent));
  --nm-warn-border: var(--amber-7, color-mix(in srgb, var(--nm-warn) 38%, transparent));
  --nm-danger: var(--red-11, ${jo.danger});
  --nm-danger-soft: var(--red-3, color-mix(in srgb, var(--nm-danger) 14%, transparent));
  --nm-danger-border: var(--red-7, color-mix(in srgb, var(--nm-danger) 42%, transparent));
  --nm-info: var(--blue-11, ${jo.info});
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
`,ru="1.1",On="nexusmind_router",Oi=`${rr.replace(/\/+$/,"")}/v1`,om=new Set(["chat","image","video","audio","embedding","classifier"]),nm=["minimal","low","medium","high"],rm=["xhigh","max"],iu=new Set(["off","minimal","low","medium","high","xhigh","max"]),im=/(?:^|[/_-])(veo|sora|kling|runway|video)(?:[/_.\d-]|$)/i,sm=/(?:^|[/_-])(imagen|dall-?e|gpt-image|flux|stable-diffusion|midjourney|nano-banana|grok-imagine|image)(?:[/_.\d-]|$)/i,lm=/(?:^|[/_-])(tts|whisper|transcribe|transcription|speech|audio|lyria|music|chirp|voice)(?:[/_.\d-]|$)/i,dm=/(?:^|[/_-])(embed|embedding|embeddings|bge|e5)(?:[/_.\d-]|$)/i,um=/(?:^|[/_-])(safety-guard|guard|moderation|moderator|classifier|shieldgemma|llama-guard)(?:[/_.\d-]|$)/i,su=Object.freeze([{id:"tier/vip-iris",tier:"vip-iris",controlPlaneGroup:"group/vip-iris",contextWindow:131072,maxTokens:8192},{id:"tier/diretoria",tier:"diretoria",controlPlaneGroup:"group/vip-leadership",contextWindow:2e5,maxTokens:8192},{id:"tier/frontier",tier:"frontier",controlPlaneGroup:"group/frontier",contextWindow:1048576,maxTokens:65536},{id:"tier/reasoning",tier:"reasoning",controlPlaneGroup:"group/reasoning",contextWindow:1048576,maxTokens:65536},{id:"tier/code",tier:"code",controlPlaneGroup:"group/code",contextWindow:1048576,maxTokens:65536},{id:"tier/fast",tier:"fast",controlPlaneGroup:"group/fast",contextWindow:1048576,maxTokens:65536}]);function lu(a){const t=typeof a=="string"?{id:a}:a;if(typeof t?.type=="string"){const o=t.type.trim().toLowerCase();if(om.has(o))return o}const e=String(t?.id||"").trim().toLowerCase();return e?im.test(e)?"video":sm.test(e)?"image":lm.test(e)?"audio":dm.test(e)?"embedding":um.test(e)?"classifier":"chat":"chat"}function Dn(a){return a?!a.type||a.type==="chat":!1}function Di(a,t){const e=String(a||t||"").trim().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/^nexusmind[\s_-]*/i,"").replace(/[^a-zA-Z0-9]+/g,"_").replace(/^_+|_+$/g,"").toUpperCase();if(!e)return["NEXUSMIND_API_KEY"];const o=`NEXUSMIND_${e}_API_KEY`;return o==="NEXUSMIND_API_KEY"?[o]:[o,"NEXUSMIND_API_KEY"]}function du(a,t,e=vt){const o=String(t||"").trim().toLowerCase();let n=String(e||vt).replace(/\/+$/,"");if(n.endsWith("/v1")&&(n=n.slice(0,-3)),o===On)return{api:"openai-completions",baseUrl:Oi};if(o==="nexusmind_responses"||String(a||"").trim().toLowerCase()==="responses")return{api:"openai-responses",baseUrl:`${n}/v1`};const r=Rt(a,o);return r==="gemini"?{api:"google-generative-ai",baseUrl:`${n}/v1beta`}:r==="antigravity"?{api:"google-generative-ai",baseUrl:`${n}/antigravity/v1beta`}:r==="anthropic"?{api:"anthropic-messages",baseUrl:n}:r==="openai"?{api:"openai-responses",baseUrl:`${n}/v1`}:r==="grok"?{api:"openai-completions",baseUrl:`${n}/v1`}:{api:"openai-completions",baseUrl:`${n}/v1`}}function uu(a,t,e,o=vt){if(Rt(t,e)!=="antigravity")return null;let n=String(o||vt).replace(/\/+$/,"");return n.endsWith("/v1")&&(n=n.slice(0,-3)),String(a||"").trim().toLowerCase().includes("claude")?{api:"anthropic-messages",baseUrl:`${n}/antigravity`}:null}function cu(a){if(a.thinkingLevelMap&&typeof a.thinkingLevelMap=="object"&&!Array.isArray(a.thinkingLevelMap)){const n={};for(const[r,i]of Object.entries(a.thinkingLevelMap)){const l=String(r||"").trim().toLowerCase();iu.has(l)&&(i===null||typeof i=="string")&&(n[l]=i)}return Object.keys(n).length>0?n:void 0}const t=Array.isArray(a.reasoningEfforts)?a.reasoningEfforts:Array.isArray(a.thinkingLevels)?a.thinkingLevels:null;if(!t||t.length===0)return;const e=new Set(t.map(n=>String(n||"").trim().toLowerCase()).filter(n=>iu.has(n)));if(e.size===0)return;const o={};for(const n of nm)o[n]=e.has(n)?n:null;for(const n of rm)e.has(n)&&(o[n]=n);return Object.keys(o).length>0?o:void 0}function pu(a){return Number(a.toFixed(6))}function Un(a,t){if(typeof a!="number"||!Number.isFinite(a)||a<0)return;const e=typeof t=="number"&&Number.isFinite(t)&&t>0?t:1,o=a>0&&a<.01?a*1e6:a;return pu(o*e)}function mu(a,t){const e=Rt(a,t),o=wr[e];return o?{ctx:o.defaultCtx,out:o.defaultOut}:{ctx:131072,out:8192}}function gu(a,t){const e=typeof a=="string"?{id:a}:a,o=String(e?.id||"").trim();if(!o)return null;const n=String(e.display_name||e.name||o).trim()||o,r=lu(e),i={id:o,name:n,type:r};if(e.api&&e.baseUrl)i.api=e.api,i.baseUrl=e.baseUrl;else if(t!=null&&t.platform||t!=null&&t.providerId){const p=uu(o,t.platform,t.providerId,t.gatewayOrigin);p&&(i.api=p.api,i.baseUrl=p.baseUrl)}const l=typeof e.contextWindow=="number"?e.contextWindow:e.context_window,d=typeof e.maxTokens=="number"?e.maxTokens:e.max_tokens,s=t?.ensureChatLimits!==!1;if(typeof l=="number"&&Number.isFinite(l)&&l>0)i.contextWindow=Math.floor(l);else if(r==="chat"&&s){const p=mu(t?.platform,t?.providerId),u=typeof t?.defaultCtx=="number"&&t.defaultCtx>0?t.defaultCtx:p.ctx;i.contextWindow=Math.floor(u)}if(typeof d=="number"&&Number.isFinite(d)&&d>0)i.maxTokens=Math.floor(d);else if(r==="chat"&&s){const p=mu(t?.platform,t?.providerId),u=typeof t?.defaultOut=="number"&&t.defaultOut>0?t.defaultOut:p.out;i.maxTokens=Math.floor(u)}typeof e.reasoning=="boolean"?i.reasoning=e.reasoning:typeof e.supportsReasoningEffort=="boolean"&&(i.reasoning=e.supportsReasoningEffort);const c=cu(e);if(c&&(i.thinkingLevelMap=c,i.reasoning===void 0&&(i.reasoning=!0)),Array.isArray(e.input)){const p=e.input.filter(u=>u==="text"||u==="image");p.length>0&&(i.input=Array.from(new Set(p)))}if(e.cost&&typeof e.cost=="object"){const p={};for(const u of["input","output","cacheRead","cacheWrite"]){const g=e.cost[u];typeof g=="number"&&Number.isFinite(g)&&g>=0&&(p[u]=pu(g))}Object.keys(p).length>0&&(i.cost=p)}else if(t!=null&&t.pricing&&typeof t.pricing=="object"){const p=t.pricing,u=t?.rateMultiplier??1,g={},y=Un(p.input_price,u),v=Un(p.output_price,u),f=Un(p.cache_read_price,u),x=Un(p.cache_write_price,u);y!==void 0&&(g.input=y),v!==void 0&&(g.output=v),f!==void 0&&(g.cacheRead=f),x!==void 0&&(g.cacheWrite=x),Object.keys(g).length>0&&(i.cost=g),typeof p.image_input_price=="number"&&Number.isFinite(p.image_input_price)&&!i.input&&(i.input=["text","image"])}const m=t?.tier||e.tier;return m&&String(m).trim()&&(i.tier=String(m).trim()),i}function fu(a,t){const e=t&&typeof t.manualTierLadders=="object"&&t.manualTierLadders?t.manualTierLadders:{},o=a&&typeof a.tierFallbackGroups=="object"&&a.tierFallbackGroups?a.tierFallbackGroups:{};return su.map(n=>{const r=Array.isArray(e[n.controlPlaneGroup])?e[n.controlPlaneGroup]:null,i=Array.isArray(o[n.controlPlaneGroup])?o[n.controlPlaneGroup]:null,l=(r&&r.length>0?r:i||[]).find(d=>d&&typeof d.model=="string"&&d.model.trim());return{id:n.id,tier:n.tier,controlPlaneGroup:n.controlPlaneGroup,underlyingModel:l?String(l.model).trim():null,underlyingProvider:l&&l.provider?String(l.provider).trim():null,contextWindow:n.contextWindow,maxTokens:n.maxTokens}})}function vu(a,t=Oi){return{id:On,name:"NexusMind Local Router",api:"openai-completions",baseUrl:t,authEnvVars:["NEXUSMIND_ROUTER_API_KEY","NEXUSMIND_API_KEY"],models:a.map(e=>({id:e.id,name:e.underlyingModel?`${e.id} (${e.underlyingModel})`:e.id,type:"chat",contextWindow:e.contextWindow,maxTokens:e.maxTokens,tier:e.tier}))}}function hu(a){const t=[];for(const e of a.groups)!e.providerId||e.models.length===0||!e.models.some(o=>Dn(o))||t.push({id:e.providerId,name:e.displayName||e.groupName||e.providerId,api:e.api,baseUrl:e.baseUrl,authEnvVars:Array.isArray(e.authEnvVars)&&e.authEnvVars.length>0?[...e.authEnvVars]:Di(e.groupName,e.providerId),models:e.models.map(o=>({...o}))});return a.includeRouter&&Array.isArray(a.tiers)&&a.tiers.length>0&&t.push(vu(a.tiers,a.routerBaseUrl)),{version:ru,generatedAt:a.generatedAt||new Date().toISOString(),source:`nexusmind-buzz-plugin@${a.sourceVersion||"dev"}`,providers:t}}function cm(a,t={}){const e={};for(const o of a.providers||[]){if(!(o!=null&&o.id)||!Array.isArray(o.models)||o.models.length===0)continue;const n=o.models.filter(s=>Dn(s));if(n.length===0)continue;const r=t[o.id]||{},i=r.engine==="anthropic"||o.api==="anthropic-messages"?"anthropic":"openai",l=r.api_key_env||(o.id===On?"OPENAI_API_KEY":i==="anthropic"?"ANTHROPIC_API_KEY":"OPENAI_API_KEY"),d=r.base_url||(o.api==="google-generative-ai"?lt:o.baseUrl);e[o.id]={name:o.id,engine:i,display_name:r.display_name||o.name||o.id,description:r.description||`Provedor ${o.name||o.id} via NexusMind`,base_url:d,api_key_env:l,models:n.map(s=>{const c={name:s.id};return typeof s.contextWindow=="number"&&s.contextWindow>0&&(c.context_limit=s.contextWindow),typeof s.maxTokens=="number"&&s.maxTokens>0&&(c.max_tokens=s.maxTokens),c})}}return e}async function Ui(a,t){const e=(t.now?t.now():new Date).toISOString(),o=String(t.gatewayOrigin||vt).replace(/\/+$/,""),n=`${String(t.gatewayOpenAiBaseUrl||`${o}/v1`).replace(/\/+$/,"")}/models`,r=t.localKeys||{},i=t.pricingByModel||{},l=new Set((t.disabledModels||[]).map(v=>String(v||"").trim())),d=t.timeoutMs??14e3,s=[],c={},m=new Map,p=await Promise.all((t.groups||[]).map(async v=>{var f;const{api:x,baseUrl:S}=du(v.platformKey,v.id,o),h=Di(v.groupName,v.id),C=(ea(v.defaultKey)?v.defaultKey.trim():"")||(ea(r[v.id])?r[v.id].trim():"");if(!C){const b=!!v.hasActiveKey,w=b?{code:"missing_local_secret",providerId:v.id,groupName:v.groupName,message:`chave ${v.groupName} sem segredo neste computador`}:{code:"missing_group_key",providerId:v.id,groupName:v.groupName,message:`grupo ${v.groupName} sem chave`};return s.push(w),c[v.id]=[],{providerId:v.id,groupId:v.groupId,groupName:v.groupName,displayName:v.displayName,platform:v.platformKey,api:x,baseUrl:S,authEnvVars:h,rateMultiplier:v.rateMultiplier,status:b?"missing_secret":"missing_key",warning:w,error:null,models:[],rawModelIds:[]}}if(typeof((f=a?.host)==null?void 0:f.request)!="function"){const b={code:"fetch_error",providerId:v.id,groupName:v.groupName,message:`host.request indispon\xEDvel ao consultar ${v.groupName}`};return s.push(b),c[v.id]=[],{providerId:v.id,groupId:v.groupId,groupName:v.groupName,displayName:v.displayName,platform:v.platformKey,api:x,baseUrl:S,authEnvVars:h,rateMultiplier:v.rateMultiplier,status:"error",warning:b,error:b.message,models:[],rawModelIds:[]}}try{const b=await a.host.request({url:n,method:"GET",headers:{Authorization:`Bearer ${C}`,Accept:"application/json","User-Agent":"BuzzDesktop/NexusMindCatalog"},timeoutMs:d});if(b.status<200||b.status>=300){const E={code:"fetch_error",providerId:v.id,groupName:v.groupName,message:`falha HTTP ${b.status} ao consultar modelos de ${v.groupName}`};return s.push(E),c[v.id]=[],{providerId:v.id,groupId:v.groupId,groupName:v.groupName,displayName:v.displayName,platform:v.platformKey,api:x,baseUrl:S,authEnvVars:h,rateMultiplier:v.rateMultiplier,status:"error",warning:E,error:E.message,models:[],rawModelIds:[]}}const w=b.body?JSON.parse(b.body):{},_=Array.isArray(w?.data)?w.data:[],T=new Set,z=[],N=[];for(const E of _){const R=String(E?.id||"").trim();if(!R||T.has(R)||(T.add(R),N.push(R),l.has(R)))continue;const A=i[R]||i[R.toLowerCase()]||null,I=gu(E,{pricing:A,rateMultiplier:v.rateMultiplier,platform:v.platformKey,providerId:v.id,gatewayOrigin:o,defaultCtx:v.defaultCtx,defaultOut:v.defaultOut});I&&z.push(I);const $=m.get(R);$?$.groups.includes(v.id)||$.groups.push(v.id):m.set(R,{...E,id:R,type:I?.type||"chat",groups:[v.id],primaryGroup:v.id})}return c[v.id]=z.filter(E=>Dn(E)).map(E=>E.id),{providerId:v.id,groupId:v.groupId,groupName:v.groupName,displayName:v.displayName,platform:v.platformKey,api:x,baseUrl:S,authEnvVars:h,rateMultiplier:v.rateMultiplier,status:"ok",warning:null,error:null,models:z,rawModelIds:N}}catch(b){const w=b!=null&&b.message?String(b.message):"erro de rede",_={code:"fetch_error",providerId:v.id,groupName:v.groupName,message:`erro ao consultar ${v.groupName}: ${w}`};return s.push(_),c[v.id]=[],{providerId:v.id,groupId:v.groupId,groupName:v.groupName,displayName:v.displayName,platform:v.platformKey,api:x,baseUrl:S,authEnvVars:h,rateMultiplier:v.rateMultiplier,status:"error",warning:_,error:w,models:[],rawModelIds:[]}}})),u=fu(t.controlPlane,t.routingPolicy),g=hu({groups:p,tiers:u,includeRouter:t.includeRouter!==!1,sourceVersion:t.sourceVersion,generatedAt:e}),y=Array.from(m.values()).sort((v,f)=>String(v.id||"").localeCompare(String(f.id||"")));return{generatedAt:e,groups:p,catalog:g,warnings:s,modelsByProvider:c,flatModels:y,tiers:u}}const Li=null;function yu(a){var t;const e=a.limit!==void 0?a.limit:Li,o=typeof e=="number"&&e>0?Math.max(1,e):null,n=a.usageByModel||{},r=a.liveProbes||{},i=$a(),l=a.groups&&Object.keys(a.groups).length>0?a.groups:It(),d={};for(const[u,g]of Object.entries(r))(g?.status==="ok"||g?.status==="error")&&(d[u]={status:g.status,latency:g.latency,errorMsg:g.errorMsg});const s=ha({catalogModels:a.catalogModels||[],groups:l,usageByModel:n,usageSampleSize:a.usageSampleSize||0,liveProbes:d,tier:"geral",avoidFree:!i.forceFree,policy:i}),c=new Map,m=new Map;for(const u of s.models||[])u!=null&&u.model&&(c.set(u.model,typeof u.score=="number"?u.score:0),m.set(u.model,typeof u.calls=="number"?u.calls:0));const p={};for(const[u,g]of Object.entries(a.groupModelsMap)){const y=Array.from(new Set((g||[]).filter(Boolean))),v=(t=l[u])==null?void 0:t.defaultModel,f=y.map(x=>{var S;const h=x.toLowerCase(),C=d[x],b=m.get(x)??Number(((S=n[x])==null?void 0:S.calls)||0),w=Yo(x,"tier2_balanced"),_=c.get(x)??w.capability+w.tierMatch,T=h.includes(":free")||h.includes("-free")||h.endsWith("free");let z=_;return v&&x===v&&(z+=80),C?.status==="ok"?z+=200:C?.status==="error"&&(z-=150),b>0&&(z+=Math.min(60,Math.log10(b+1)*20)),T&&!i.forceFree&&(z-=40),{mid:x,priority:z,calls:b}});f.sort((x,S)=>S.priority!==x.priority?S.priority-x.priority:S.calls!==x.calls?S.calls-x.calls:x.mid.localeCompare(S.mid)),p[u]=(o?f.slice(0,o):f).map(x=>x.mid)}return p}const pm=`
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
`,so={openai:(a={})=>a.h("svg",{viewBox:"0 0 24 24",fill:"currentColor",width:18,height:18,...a},a.h("path",{d:"M22.28 12.06a5.53 5.53 0 0 0-.47-2.92 5.58 5.58 0 0 0-3.32-2.88 5.6 5.6 0 0 0-1.63-.24 5.57 5.57 0 0 0-4.04 1.76l-.42.48-1.78-1.03a5.57 5.57 0 0 0-5.74.52 5.57 5.57 0 0 0-2.3 4.88 5.54 5.54 0 0 0 .46 2.92 5.57 5.57 0 0 0 3.32 2.88c.52.16 1.07.24 1.63.24a5.58 5.58 0 0 0 4.04-1.76l.42-.48 1.78 1.03a5.57 5.57 0 0 0 5.74-.52 5.58 5.58 0 0 0 2.3-4.89zM12 13.5a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3z"})),claude:(a={})=>a.h("svg",{viewBox:"0 0 24 24",fill:"currentColor",width:18,height:18,...a},a.h("path",{d:"M13.5 2h-3l-.8 7.2L3.5 6 2 8.6l6.6 3.4L2 15.4 3.5 18l6.2-3.2.8 7.2h3l.8-7.2 6.2 3.2 1.5-2.6-6.6-3.4 6.6-3.4-1.5-2.6-6.2 3.2-.8-7.2z"})),gemini:(a={})=>a.h("svg",{viewBox:"0 0 24 24",fill:"currentColor",width:18,height:18,...a},a.h("path",{d:"M12 2C12 7.52 7.52 12 2 12c5.48 0 10 4.48 10 10 0-5.52 4.48-10 10-10-5.52 0-10-4.48-10-10z"})),grok:(a={})=>a.h("svg",{viewBox:"0 0 24 24",fill:"currentColor",width:18,height:18,...a},a.h("path",{d:"M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"})),generic:(a={})=>a.h("svg",{viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:1.75,strokeLinecap:"round",strokeLinejoin:"round",width:18,height:18,...a},a.h("polygon",{points:"12 2 2 7 12 12 22 7 12 2"}),a.h("polyline",{points:"2 17 12 22 22 17"}),a.h("polyline",{points:"2 12 12 17 22 12"})),dashboard:(a={})=>a.h("svg",{viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:1.75,strokeLinecap:"round",strokeLinejoin:"round",width:16,height:16,...a},a.h("rect",{x:3,y:3,width:7,height:7,rx:1}),a.h("rect",{x:14,y:3,width:7,height:7,rx:1}),a.h("rect",{x:14,y:14,width:7,height:7,rx:1}),a.h("rect",{x:3,y:14,width:7,height:7,rx:1})),sync:(a={})=>a.h("svg",{viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:1.75,strokeLinecap:"round",strokeLinejoin:"round",width:16,height:16,...a},a.h("path",{d:"M21.5 2v6h-6M21.34 15.57a10 10 0 1 1-.57-8.38l5.67-5.67"})),pull:(a={})=>a.h("svg",{viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:1.75,strokeLinecap:"round",strokeLinejoin:"round",width:16,height:16,...a},a.h("path",{d:"M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"}),a.h("polyline",{points:"7 10 12 15 17 10"}),a.h("line",{x1:12,y1:15,x2:12,y2:3})),search:(a={})=>a.h("svg",{viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:1.75,strokeLinecap:"round",strokeLinejoin:"round",width:16,height:16,...a},a.h("circle",{cx:11,cy:11,r:8}),a.h("line",{x1:21,y1:21,x2:16.65,y2:16.65})),check:(a={})=>a.h("svg",{viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:2,strokeLinecap:"round",strokeLinejoin:"round",width:14,height:14,...a},a.h("polyline",{points:"20 6 9 17 4 12"})),cross:(a={})=>a.h("svg",{viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:2,strokeLinecap:"round",strokeLinejoin:"round",width:14,height:14,...a},a.h("line",{x1:18,y1:6,x2:6,y2:18}),a.h("line",{x1:6,y1:6,x2:18,y2:18})),chevronLeft:(a={})=>a.h("svg",{viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:2,strokeLinecap:"round",strokeLinejoin:"round",width:16,height:16,...a},a.h("polyline",{points:"15 18 9 12 15 6"})),chevronRight:(a={})=>a.h("svg",{viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:2,strokeLinecap:"round",strokeLinejoin:"round",width:16,height:16,...a},a.h("polyline",{points:"9 18 15 12 9 6"})),external:(a={})=>a.h("svg",{viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:1.75,strokeLinecap:"round",strokeLinejoin:"round",width:14,height:14,...a},a.h("path",{d:"M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"}),a.h("polyline",{points:"15 3 21 3 21 9"}),a.h("line",{x1:10,y1:14,x2:21,y2:3})),copy:(a={})=>a.h("svg",{viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:1.75,strokeLinecap:"round",strokeLinejoin:"round",width:14,height:14,...a},a.h("rect",{x:9,y:9,width:13,height:13,rx:2,ry:2}),a.h("path",{d:"M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"})),plug:(a={})=>a.h("svg",{viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:1.75,strokeLinecap:"round",strokeLinejoin:"round",width:16,height:16,...a},a.h("path",{d:"M12 2v6m0 8v6M5 9h14M7 9v4a5 5 0 0 0 10 0V9"})),shield:(a={})=>a.h("svg",{viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:1.75,strokeLinecap:"round",strokeLinejoin:"round",width:16,height:16,...a},a.h("path",{d:"M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"})),pulse:(a={})=>a.h("svg",{viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:1.75,strokeLinecap:"round",strokeLinejoin:"round",width:16,height:16,...a},a.h("polyline",{points:"22 12 18 12 15 21 9 3 6 12 2 12"})),wallet:(a={})=>a.h("svg",{viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:1.75,strokeLinecap:"round",strokeLinejoin:"round",width:16,height:16,...a},a.h("rect",{x:2,y:4,width:20,height:16,rx:2}),a.h("line",{x1:2,y1:10,x2:22,y2:10})),sparkles:(a={})=>a.h("svg",{viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:1.75,strokeLinecap:"round",strokeLinejoin:"round",width:14,height:14,...a},a.h("path",{d:"m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275L12 3Z"})),user:(a={})=>a.h("svg",{viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:1.75,strokeLinecap:"round",strokeLinejoin:"round",width:15,height:15,...a},a.h("path",{d:"M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"}),a.h("circle",{cx:12,cy:7,r:4})),filter:(a={})=>a.h("svg",{viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:1.75,strokeLinecap:"round",strokeLinejoin:"round",width:14,height:14,...a},a.h("polygon",{points:"22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"})),power:(a={})=>a.h("svg",{viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:1.75,strokeLinecap:"round",strokeLinejoin:"round",width:14,height:14,...a},a.h("path",{d:"M18.36 6.64a9 9 0 1 1-12.73 0"}),a.h("line",{x1:12,y1:2,x2:12,y2:12}))},mm=["react","pages","settingsCards","host","agents","decisions","navigation","notifications","shortcuts","relay"],gm="data:image/svg+xml;base64,"+btoa('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="M5 18V6l14 12V6"/><circle cx="5" cy="6" r="1.5" fill="currentColor" stroke="none"/><circle cx="19" cy="18" r="1.5" fill="currentColor" stroke="none"/></svg>'),Bo={nexusmind_openai:{id:"nexusmind_openai",platformKey:"openai",groupName:"Saldo OpenAI",displayName:"NexusMind OpenAI",defaultKey:"",defaultModel:"gpt-6.1-terra",defaultCtx:131072,defaultOut:8192,accentColor:"#10a37f",logoKey:"openai"},nexusmind_anthropic:{id:"nexusmind_anthropic",platformKey:"anthropic",groupName:"Saldo Claude",displayName:"NexusMind Anthropic",defaultKey:"",defaultModel:"claude-sonnet-4-6",defaultCtx:2e5,defaultOut:8192,accentColor:"#d97706",logoKey:"claude"},nexusmind_antigravity:{id:"nexusmind_antigravity",platformKey:"antigravity",groupName:"Antigravity-Saldo",displayName:"NexusMind Anti-Gravity",defaultKey:"",defaultModel:"gemini-2.5-flash",defaultCtx:1048576,defaultOut:65536,accentColor:"#0284c7",logoKey:"gemini"},nexusmind_grok:{id:"nexusmind_grok",platformKey:"grok",groupName:"Grok",displayName:"NexusMind Grok",defaultKey:"",defaultModel:"grok-4.5",defaultCtx:131072,defaultOut:8192,accentColor:"#a855f7",logoKey:"grok"}},Ri=["~/.pi/agent/auth.json","/Users/heltonfraga/.pi/agent/auth.json","/Users/heltonfraga/.buzz/.pi/auth.json","~/.buzz/.pi/auth.json","/Users/heltonfraga/.buzz/.pi/agent/auth.json","~/.buzz/.pi/agent/auth.json"];let qt=null;async function ka(a,t){var e,o,n;if(!t)return"";if(typeof((e=a?.host)==null?void 0:e.readFile)=="function")for(const r of Ri)try{const i=await a.host.readFile(r);if(!i)continue;const l=typeof i=="string"?i:new TextDecoder().decode(i),d=JSON.parse(l),s=d?.[t],c=s&&typeof s.key=="string"?s.key:"";if(c)return c}catch{}if(typeof((o=a?.host)==null?void 0:o.spawn)=="function")try{const r=Date.now();if(!qt||r-qt.ts>6e4){const d=["import os, json","for p in [os.path.join(os.environ.get('PI_CODING_AGENT_DIR', os.path.expanduser('~/.pi/agent')), 'auth.json'), os.path.expanduser('~/.buzz/.pi/auth.json'), os.path.expanduser('~/.buzz/.pi/agent/auth.json')]:","  if os.path.exists(p):","    try:","      print(open(p, 'r', encoding='utf-8').read())","      break","    except Exception: pass"].join(`
`);let s="";await(await a.host.spawn("python",{args:[d],onStdout:m=>{s+=m}})).exited;const c=s.trim()?JSON.parse(s.trim()):null;c&&typeof c=="object"&&(qt={ts:r,data:c})}const i=(n=qt?.data)==null?void 0:n[t],l=i&&typeof i.key=="string"?i.key:"";if(l)return l}catch{}return""}let Ko=Sr();function bu(){return Ko}function It(){return Nr(Ko)}function qi(a){if(!(!Array.isArray(a)||a.length===0)){Ko=a;for(const t of a){const e=Bo[t.id];e&&t.defaultKey&&(e.defaultKey=t.defaultKey)}}}async function wa(a){var t,e;const o={};if(typeof((t=a?.host)==null?void 0:t.readFile)=="function")for(const n of Ri)try{const r=await a.host.readFile(n);if(!r)continue;const i=typeof r=="string"?r:new TextDecoder().decode(r),l=JSON.parse(i);if(l&&typeof l=="object")for(const[d,s]of Object.entries(l)){const c=s&&typeof s.key=="string"?s.key:"";c&&!o[d]&&(o[d]=c)}}catch{}if(Object.keys(o).length===0&&typeof((e=a?.host)==null?void 0:e.spawn)=="function")try{if(await ka(a,"nexusmind_openai"),qt!=null&&qt.data)for(const[n,r]of Object.entries(qt.data)){const i=r&&typeof r.key=="string"?r.key:"";i&&!o[n]&&(o[n]=i)}}catch{}return o}async function ji(a){const t=await wa(a).catch(()=>({}));for(const e of Object.values(Bo))try{e.defaultKey=t[e.id]||await ka(a,e.id)}catch{}Ko=Ko.map(e=>{const o=t[e.id]||e.defaultKey;return o&&o!==e.defaultKey?{...e,defaultKey:o,hasActiveKey:!0,enabled:!0,disabledReason:null}:e})}const xu=new Set(["claude-fable-5-2","claude-haiku-4-5-20251001","claude-haiku-5-5","claude-mythos-5-2","claude-opus-4-5-20251101","claude-opus-5","claude-sonnet-4-5-20250929","claude-sonnet-5"]),ku=new Set(["claude-opus-4-5-thinking","claude-opus-4-6-thinking","claude-opus-5-5-high","claude-opus-5-5-low","claude-opus-5-5-medium","claude-sonnet-4-5-thinking","claude-sonnet-5-5-high","claude-sonnet-5-5-low","claude-sonnet-5-5-medium"]);function oa(a,t){if(!a)return[];if(Array.isArray(a.groups)&&a.groups.length>0)return a.groups;const e=typeof a=="string"?a:a.id||"",o=e.toLowerCase();if(!o)return[];const n=t||It(),r=[];if(o.includes("grok")&&r.push("nexusmind_grok"),o.includes("gemini")){const i=Object.values(n).find(l=>l?.platformKey==="gemini"||l?.id==="nexusmind_gemini");i&&!r.includes(i.id)&&r.push(i.id),r.includes("nexusmind_antigravity")||r.push("nexusmind_antigravity")}return(o.includes("antigravity")||o.includes("tab_flash")||o.includes("gpt-oss")||o.includes("imagen"))&&(r.includes("nexusmind_antigravity")||r.push("nexusmind_antigravity")),o.includes("claude")&&(ku.has(e)||o.includes("thinking")||o.includes("-high")||o.includes("-low")||o.includes("-medium")?r.includes("nexusmind_antigravity")||r.push("nexusmind_antigravity"):xu.has(e)||o.includes("2025")||o.includes("mythos")?r.includes("nexusmind_anthropic")||r.push("nexusmind_anthropic"):(r.includes("nexusmind_anthropic")||r.push("nexusmind_anthropic"),r.includes("nexusmind_antigravity")||r.push("nexusmind_antigravity"))),(o.includes("mistral")||o.includes("stepfun")||o.includes("nvidia")||o.includes("gemma")||o.includes("nemotron")||o.includes("glimmer")||o.includes("poolside")||o.includes("luna")||o.includes("gpt-6")||o.includes("ising")||o.includes("riva")||o.includes("muse")||o.includes("laguna"))&&(r.includes("nexusmind_openai")||r.push("nexusmind_openai")),r.length===0&&r.push("nexusmind_openai"),r}const fm=[{id:"default",label:"Endpoints da API",tag:"Padr\xE3o",tagColor:"#10b981",url:"https://api.nexusmind.digital",desc:"Host raiz do gateway e healthcheck"},{id:"anthropic",label:"Anthropic API",tag:"Messages",tagColor:"#d97706",url:"https://api.nexusmind.digital",desc:"Endpoint nativo Anthropic Claude (/v1/messages)"},{id:"openai",label:"OpenAI-compatible API",tag:"v1",tagColor:"#3b82f6",url:"https://api.nexusmind.digital/v1",desc:"OpenAI, Codex, Grok, NIM (/v1/chat/completions)"},{id:"responses",label:"Responses API",tag:"Streaming",tagColor:"#8b5cf6",url:"https://api.nexusmind.digital/responses",desc:"OpenAI Responses API e WebSockets"},{id:"gemini",label:"Gemini Native API",tag:"v1beta",tagColor:"var(--accent-9)",url:Wa,desc:"Google GenAI SDK nativo (/v1beta/models)"},{id:"antigravity",label:"Antigravity Bridge",tag:"Conting\xEAncia",tagColor:"#f59e0b",url:"https://api.nexusmind.digital/antigravity",desc:"Bridge Vertex AI de alta performance para Claude e Gemini"}];function vm(a){var t,e,o;const n=a.react,r=n.createElement;ji(a);function i({isSettingsCard:y=!1}){const[v,f]=n.useState(()=>{try{return localStorage.removeItem("nexusmind_mcp_token"),localStorage.getItem("nexusmind_connected")==="false"?"":"connected"}catch{return"connected"}}),[x,S]=n.useState(()=>{try{return localStorage.getItem("nexusmind_connected")!=="false"}catch{return!0}}),[h,C]=n.useState(()=>ar("/user/profile","user_profile")),[b,w]=n.useState(()=>ar("/usage/dashboard/stats","dashboard_stats")),[_,T]=n.useState(null),z=h.data;b.data;const[N,E]=n.useState(!1),[R,A]=n.useState(""),[I,$]=n.useState(""),[k,O]=n.useState(()=>{try{const W=localStorage.getItem("nexusmind_cached_models");return W?JSON.parse(W):[]}catch{return[]}}),[F,H]=n.useState(()=>{try{const W=localStorage.getItem("nexusmind_disabled_models");return W?JSON.parse(W):[]}catch{return[]}}),[M,L]=n.useState({}),[V,re]=n.useState({}),[K,q]=n.useState(Xl),[oe,U]=n.useState(null),J=n.useMemo(()=>bn(a),[a]),Q=n.useMemo(()=>nd(),[]),[le,be]=n.useState(!1),[j,se]=n.useState(()=>sa()),[ne,te]=n.useState(()=>_n()),[ue,we]=n.useState(()=>Jt()),[ke,Ee]=n.useState(()=>Ba()),[Ke,Oe]=n.useState(()=>Oo()),[G,fe]=n.useState({}),[Pe,Xe]=n.useState(0),[De,D]=n.useState({});n.useRef(new Set);const ge=n.useMemo(()=>Cd(a),[]),ve=n.useMemo(()=>wd(a),[]),[he,We]=n.useState(()=>({status:"empty",data:bu(),fetched_at:null,source:"none",route:"/groups/available"})),[xe,Fe]=n.useState(()=>$r()),[Ye,Je]=n.useState({}),[X,B]=n.useState(null),[ce,_e]=n.useState(null),me=n.useMemo(()=>nl(a,{getToken:()=>pa(a),getLocalKeys:()=>wa(a).catch(()=>({})),syncGroupKeysViaMcp:!0,getActiveGroups:()=>It(),saveLocalKeys:async W=>{await Va(a,W),qt=null}}),[]);n.useEffect(()=>{const W=me.subscribe(Z=>{if(Z.snapshot&&(Fe(Z.snapshot),Z.snapshot.groups.length>0&&wa(a).catch(()=>({})).then(ie=>{const de=To(Z.snapshot.groups,ie);qi(de),We({status:"live",data:de,fetched_at:Z.snapshot.synced_at,source:Z.snapshot.source==="cache"?"cache":"mcp",route:"user_get_model_catalog"})})),Z.keySyncWarning){const ie=Z.banner?`${Z.banner} \xB7 ${Z.keySyncWarning}`:Z.keySyncWarning;Ce({type:"info",text:ie})}else Z.banner&&Ce({type:"success",text:Z.banner})});return x?me.startAutoRefresh():me.stopAutoRefresh(),()=>{W(),me.stopAutoRefresh()}},[me,x]);const Ie=async(W,Z)=>{const ie=String(Z??Ye[W]??"").trim();if(!ie){Ce({type:"error",text:"Informe a chave de API do grupo antes de salvar."});return}B(W);try{a.host&&a.host.spawn&&(await Va(a,{[W]:ie}),qt=null),Je(Te=>{const ze={...Te};return delete ze[W],ze});const de=await me.notifyKeyChanged();de.banner?Ce({type:"success",text:de.banner}):Ce({type:"success",text:"Chave salva localmente e cat\xE1logo atualizado."})}catch(de){Ce({type:"error",text:`Erro ao salvar chave local: ${de?.message||"falha desconhecida"}`})}finally{B(null)}},ot=async W=>{_e(W.provider_id);try{const Z=await pa(a).catch(()=>null);if(!Z){Ce({type:"error",text:"Conecte sua conta NexusMind antes de criar uma chave."});return}const ie=async ze=>{await Va(a,ze),qt=null},de=$t(Z)?await Ar({mcpClient:Pt(a,{getToken:()=>Z,sessionManager:Lt(a),userAgent:"BuzzDesktop/2.3"}),group:{id:W.id,provider_id:W.provider_id,name:W.name},saveLocalKeys:ie}):await Ar({apiClient:da(a,{getToken:()=>Z,userAgent:"BuzzDesktop/2.3"}),group:{id:W.id,provider_id:W.provider_id,name:W.name},saveLocalKeys:ie});if(!de.ok){Ce({type:"error",text:de.error||`Falha ao criar chave para ${W.name}.`});return}const Te=await me.notifyKeyChanged();Ce({type:"success",text:Te.banner||`Chave criada para ${W.name} e salva localmente com seguran\xE7a (0600).`})}catch(Z){Ce({type:"error",text:`Erro ao criar chave para ${W.name}: ${Z?.message||"falha desconhecida"}`})}finally{_e(null)}},je=n.useMemo(()=>Array.isArray(he.data)&&he.data.length>0?he.data:Sr(),[he.data]),Me=n.useMemo(()=>Nr(je),[je]),mt=n.useMemo(()=>je.some(W=>W.isOfflineFallback),[je]),Qe=n.useMemo(()=>Pl(a,Me),[Me]),jt=n.useMemo(()=>yd(a),[]),Bt=n.useMemo(()=>Ul(a,Me),[Me]),_a=n.useMemo(()=>vd(a,Me),[Me]),Ot=n.useMemo(()=>rd(n),[]),na=n.useMemo(()=>xd(a),[]),ra=n.useMemo(()=>nu(a),[]),dt=n.useMemo(()=>Vd(a),[]);n.useEffect(()=>{x&&Go(a).then(W=>{if(W&&typeof W=="object"){const Z=Object.keys(W.open_circuits||{}).length+Object.keys(W.open_provider_circuits||{}).length;U({ok:!!W.online,status:W.online?"online":"offline",openCircuits:Z})}}).catch(()=>{})},[x]),n.useEffect(()=>{va(a).then(W=>{fe(W.byModel),Xe(W.sampleSize)}).catch(()=>{})},[k.length]),n.useEffect(()=>{if(!x||K!=="agents")return;let W=!1;return(async()=>{const Z=v&&v!=="connected"?v:await pa(a).catch(()=>null)||"";if(!Z||W)return;const ie=await Fl(a,{token:Z});!W&&ie&&typeof ie=="object"&&D(ie)})().catch(()=>{}),()=>{W=!0}},[x,v,K]);const et=n.useMemo(()=>ha({catalogModels:k,groups:Me,usageByModel:G,usageSampleSize:Pe,liveProbes:M,disabledModels:F,tier:"geral",policy:$a(),vipPolicy:j,qualityBench:ke,quarantines:ue,catalogSnapshot:xe}),[k,Me,G,Pe,M,F,j,ke,ue,xe]),gt=W=>{se(W),ho(a,W,F)};n.useEffect(()=>{ho(a,j,F)},[F]);const Da=(W,Z)=>{const ie=Ho(j,W,Z);if(gt(ie),Z!=="blocked"&&F.includes(W)){const de=F.filter(Te=>Te!==W);H(de);try{localStorage.setItem("nexusmind_disabled_models",JSON.stringify(de))}catch{}}Ce({type:"info",text:Z==="vip"?`${W} travado como VIP (exclusivo Iris e Conselho).`:Z==="blocked"?`${W} bloqueado para roteamento autom\xE1tico.`:`${W} liberado no pool Auto dos agentes.`})},zt=()=>{const W=Yn(j,k);gt(W),Ce({type:"success",text:"Escudo VIP aplicado: Anthropic + GPT-6.1 Terra + frontier reservados para Iris e Conselho."})},Ua=W=>{const Z=Jo(j,W);gt(Z)},Sa=async(W,Z,ie="manual")=>{const de=await Do(a,Me,{agentKeyOrName:W,errorText:Z,trigger:ie,rankingSnapshot:et,vipPolicy:j,qualityBench:ke,disabledModels:F,wakeAfter:ne.wakeOnFailover,notify:ne.notifyOnFailover});we(Jt()),Oe(Oo()),Ce({type:de.applied?"success":"error",text:de.applied?`Failover: ${de.agentName} (${de.fromModel||"anterior"} \u2192 ${de.toModel})`:de.note||`N\xE3o foi poss\xEDvel trocar ${de.agentName}.`})};n.useEffect(()=>{const W=Z=>{const ie=Z?.detail;we(Jt()),Oe(Oo()),ie!=null&&ie.applied&&ie!=null&&ie.agentName&&Ce({type:"success",text:`Autopiloto: ${ie.agentName} (${ie.fromModel||"anterior"} \u2192 ${ie.toModel})`})};try{typeof window<"u"&&window.addEventListener&&window.addEventListener("nexusmind.failover.completed",W)}catch{}return()=>{try{typeof window<"u"&&window.removeEventListener&&window.removeEventListener("nexusmind.failover.completed",W)}catch{}}},[]);const[Na,Y]=n.useState(()=>wn(a));n.useEffect(()=>{Y(wn(a));const W=a?.agents;if(typeof W?.subscribe=="function")try{const Z=W.subscribe(()=>{Y(wn(a))});return()=>{typeof Z=="function"&&Z()}}catch{}},[]);const[Ae,qe]=n.useState("all"),[Ge,P]=n.useState("all"),[ae,ee]=n.useState(!1),[ye,$e]=n.useState(!1),[Se,tt]=n.useState(""),[ht,Ln]=n.useState(15),[La,Rn]=n.useState(1),[lo,xt]=n.useState(!1),[Ra,uo]=n.useState(!1),[Bi,qn]=n.useState([]),[hm,ym]=n.useState({}),[bm,xm]=n.useState(null),[co,Ce]=n.useState(null),[km,Ki]=n.useState(()=>{try{return localStorage.getItem("nexusmind_last_sync_time")||""}catch{return""}}),[wm,_m]=n.useState(null),Wo=async W=>{var Z,ie,de,Te;let ze=W.trim();if(!ze||ze==="connected")return;const Ve=Lt(a),nt=await wa(a).catch(()=>({})),kt=async Ne=>{if($t(Ne)){const St=Pt(a,{getToken:async()=>await Ve.getAccessToken()||Ne,sessionManager:Ve,userAgent:"BuzzDesktop/2.3"}),[Dt,mo,Re]=await Promise.all([St.getProfile(),St.getDashboard(),Cr(a,{getToken:async()=>await Ve.getAccessToken()||Ne,localKeys:nt,preferMcp:!0})]);return{profRes:Dt,dashRes:mo,groupsRes:Re}}const Ze=da(a,{getToken:()=>Ne,userAgent:"BuzzDesktop/2.3"}),[Ue,Le,rt]=await Promise.all([Ze.getUserProfile(),Ze.getDashboardStats(),Cr(a,{getToken:()=>Ne,localKeys:nt})]);return{profRes:Ue,dashRes:Le,groupsRes:rt}};try{let{profRes:Ne,dashRes:Ze,groupsRes:Ue}=await kt(ze);if($t(ze)){const Le=await Ve.getAccessToken().catch(()=>null);Le&&Le!==ze&&f(Le)}else if(((Z=Ne.error)==null?void 0:Z.http_status)===401||((ie=Ze.error)==null?void 0:ie.http_status)===401||((de=Ue.error)==null?void 0:de.http_status)===401){const Le=await u(!0).catch(()=>null);if(Le&&Le!==ze){ze=Le,f(Le);const rt=await kt(ze);Ne=rt.profRes,Ze=rt.dashRes,Ue=rt.groupsRes}}if(C(Ne),w(Ze),We(Ue),Array.isArray(Ue.data)&&Ue.data.length>0&&qi(Ue.data),Ne.status==="live"&&Ne.data){const Le={...typeof Ne.data.id=="number"?{id:Ne.data.id}:{},...Ne.data.username?{username:Ne.data.username}:{},...Ne.data.email?{email:Ne.data.email}:{}};(Le.username||Le.email||Le.id!==void 0)&&(T(rt=>({...rt||{},...Le})),Ve.saveAccountIdentity(Ne.data).catch(()=>{}))}if(Ve.getState().expired&&Ce({type:"error",text:ca}),Ze.status==="live"&&Ze.data)try{(Te=a.host)!=null&&Te.writeFile&&a.host.writeFile("~/.buzz/.scratch/nm_dashboard_live.json",JSON.stringify({fetched_at:Ze.fetched_at||new Date().toISOString(),...Ze.data},null,2))}catch{}}catch(Ne){const Ze=Ne!=null&&Ne.message?String(Ne.message):"falha inesperada ao consultar telemetria";C(Ue=>Ue.data&&Ue.fetched_at?{...Ue,status:"stale",error:{http_status:null,message:Ze}}:{status:"error",data:null,fetched_at:null,source:"none",route:"/user/profile",error:{http_status:null,message:Ze}}),w(Ue=>Ue.data&&Ue.fetched_at?{...Ue,status:"stale",error:{http_status:null,message:Ze}}:{status:"error",data:null,fetched_at:null,source:"none",route:"/usage/dashboard/stats",error:{http_status:null,message:Ze}})}};n.useEffect(()=>{if(!x)return;k.length===0&&jn();const W=Lt(a);let Z=!1;return(async()=>{const ie=await W.getSavedAccount().catch(()=>null);!Z&&ie&&T(ie);const de=await W.getAccessTokenResult().catch(()=>null);if(Z)return;if(de!=null&&de.account&&T(de.account),de!=null&&de.expired){Ce({type:"error",text:ca});return}const Te=de?.token||(v&&v!=="connected"?v:null);Te&&(f(Te),Wo(Te))})().catch(()=>{}),()=>{Z=!0}},[x]);const wu=async()=>{E(!0),Ce({type:"info",text:"Iniciando processo de autoriza\xE7\xE3o PKCE seguro..."});try{a.host&&a.host.spawn&&(await a.host.spawn("python",{args:[`
import os, sys, subprocess
script_path = os.path.expanduser("~/.buzz/REPOS/nexusmind-buzz-plugin/scripts/mcp_auth.py")
subprocess.run([sys.executable, script_path])
`],onStdout:W=>{const Z=W.split(`
`);for(const ie of Z)if(ie.trim())try{const de=JSON.parse(ie.trim());de.type==="auth_url_ready"&&de.auth_url?(A(de.auth_url),Ce({type:"info",text:"Navegador aberto! Complete o login no NexusMind para conectar."})):de.type==="authorized"&&de.token&&(f(de.token),Lt(a).syncAuthorizedSession({access_token:de.token,source:"oauth_pkce"}),localStorage.setItem("nexusmind_connected","true"),S(!0),E(!1),Ce({type:"success",text:"Autentica\xE7\xE3o NexusMind conclu\xEDda com sucesso! Cockpit conectado."}),Wo(de.token),me.notifyKeyChanged())}catch{}}})).exited.then(async W=>{if(E(!1),W===0)try{const Z=Lt(a);Z.reset();const ie=await Z.getAccessTokenResult();if(ie.account&&T(ie.account),ie.token){f(ie.token);try{localStorage.removeItem("nexusmind_mcp_token")}catch{}localStorage.setItem("nexusmind_connected","true"),S(!0),Wo(ie.token),me.notifyKeyChanged()}}catch{}})}catch(W){E(!1),Ce({type:"error",text:`Falha ao iniciar autentica\xE7\xE3o: ${W.message}`})}},_u=async()=>{const W=R||"https://nexusmind.digital/oauth/mcp/authorize";if(/^https?:\/\//i.test(W))try{a.host&&a.host.spawn&&await a.host.spawn("open",{args:[W]})}catch{window.open(W,"_blank")}},Su=async()=>{const W=R||"https://nexusmind.digital/oauth/mcp/authorize";try{await navigator.clipboard.writeText(W),Ce({type:"success",text:"Link copiado para a \xE1rea de transfer\xEAncia!"})}catch{Ce({type:"info",text:`Copie manualmente: ${W}`})}},Nu=async()=>{const W=I.trim();if(!W){Ce({type:"error",text:"Por favor, insira sua API Key ou Token NexusMind."});return}f(W),await Lt(a).syncAuthorizedSession({access_token:W,source:"manual_key"}),localStorage.setItem("nexusmind_connected","true"),S(!0),Wo(W),me.notifyKeyChanged(),Ce({type:"success",text:"Chave vinculada com sucesso e salva em sess\xE3o privada (0600)! Cockpit conectado."}),k.length===0&&jn()},Cu=()=>{Is(a),f(""),T(null),S(!1);try{localStorage.setItem("nexusmind_connected","false"),localStorage.removeItem("nexusmind_mcp_token")}catch{}Ce({type:"info",text:"Desconectado do NexusMind Gateway."})},jn=async()=>{xt(!0);const W={...await wa(a).catch(()=>({}))};for(const Z of je)if(!ea(W[Z.id])){const ie=Z.defaultKey||await ka(a,Z.id);ea(ie)&&(W[Z.id]=ie)}Ce({type:"info",text:`Consultando cat\xE1logo real (/v1/models) em ${je.length} grupo(s) da conta...`});try{const Z=await Ui(a,{groups:je,localKeys:W,disabledModels:[],includeRouter:!0});qn(Z.warnings);const ie=Z.groups.filter(Te=>Te.status==="ok"),de=Z.warnings.length>0?` Avisos: ${Z.warnings.map(Te=>Te.message).join("; ")}.`:"";if(Z.flatModels.length>0)O(Z.flatModels),localStorage.setItem("nexusmind_cached_models",JSON.stringify(Z.flatModels)),Ce({type:Z.warnings.length>0?"info":"success",text:`${Z.flatModels.length} modelos recuperados de ${ie.length}/${je.length} grupo(s) da conta.${de}`});else throw new Error(Z.warnings.length>0?Z.warnings.map(Te=>Te.message).join("; "):"Nenhum modelo foi retornado pelos provedores ativos.")}catch(Z){Ce({type:"error",text:`Erro ao buscar modelos do NexusMind: ${Z.message}`})}finally{xt(!1)}},Wi=W=>{var Z,ie;if(Ae!=="all"&&Ae in Me&&W.includes(Ae))return Ae;const de=W.find(ze=>{var Ve;return(Ve=Me[ze])==null?void 0:Ve.enabled});return de||W.find(ze=>ze in Me)||((Z=je.find(ze=>ze.enabled))==null?void 0:Z.id)||((ie=je[0])==null?void 0:ie.id)||"nexusmind_openai"},Bn=async W=>{var Z;if(on(W)){L(Le=>({...Le,[W]:{status:"testing"}}));const Ue=await Qi(a,W);Ue.ok?L(Le=>({...Le,[W]:{status:"ok",latency:Ue.latencyMs}})):L(Le=>({...Le,[W]:{status:"error",errorMsg:Ue.error||`HTTP ${Ue.status||"ERR"}`,latency:Ue.latencyMs}}));return}const ie=k.find(Ue=>Ue.id===W),de=oa(ie||W,Me),Te=Wi(de),ze=Me[Te],Ve=ze?.defaultKey||await ka(a,Te),nt=ze?.platformKey==="anthropic"||Te==="nexusmind_anthropic",kt=nt?`${vt}/v1/messages`:`${lt}/chat/completions`,Ne=nt?{"x-api-key":Ve,Authorization:`Bearer ${Ve}`,"anthropic-version":"2023-06-01","Content-Type":"application/json","User-Agent":"BuzzDesktop/2.3"}:{Authorization:`Bearer ${Ve}`,"Content-Type":"application/json","User-Agent":"BuzzDesktop/2.3"};L(Ue=>({...Ue,[W]:{status:"testing"}}));const Ze=Date.now();try{const Ue=await a.host.request({url:kt,method:"POST",headers:Ne,body:JSON.stringify({model:W,messages:[{role:"user",content:"oi"}],max_tokens:nt?16:5}),timeoutMs:14e3}),Le=Date.now()-Ze;if(Ue.status===200)L(rt=>({...rt,[W]:{status:"ok",latency:Le}}));else{let rt=`Status ${Ue.status}`;try{const St=JSON.parse(Ue.body),Dt=((Z=St.error)==null?void 0:Z.message)||St.message;Dt&&(rt=`HTTP ${Ue.status}: ${Dt}`)}catch{}L(St=>({...St,[W]:{status:"error",errorMsg:rt,latency:Le}}))}}catch(Ue){const Le=Date.now()-Ze;L(rt=>({...rt,[W]:{status:"error",errorMsg:Ue.message,latency:Le}}))}},Gi=async W=>{const Z=k.find(ze=>ze.id===W),ie=oa(Z||W,Me),de=Wi(ie);re(ze=>({...ze,[W]:{status:"testing"}}));const Te=await Ku(a,W,de);if(Te.ok&&Te.evalApproved){re(Ve=>({...Ve,[W]:{status:"approved",score:Te.evalScore,latencyMs:Te.latencyMs,qualifiedTiers:Te.qualifiedTiers,error:null}})),L(Ve=>({...Ve,[W]:{status:"ok",latency:Te.latencyMs??void 0}}));const ze=Te.qualifiedTiers.length>0?` Entrou nos Tiers: ${Te.qualifiedTiers.join(", ")}.`:" Aprovado no cat\xE1logo de Tiers (pronto para uso no Roteador Local).";Ce({type:"success",text:`${W} qualificado com ${Te.evalScore} pts (${Te.latencyMs??"-"}ms).${ze}`})}else{const ze=Te.error||(Te.online?Te.toolCallOk?`score ${Te.evalScore} < 70`:"falhou em tool-calling/schema":"offline");re(Ve=>({...Ve,[W]:{status:"rejected",score:Te.evalScore,latencyMs:Te.latencyMs,qualifiedTiers:[],error:ze}})),Te.online||L(Ve=>({...Ve,[W]:{status:"error",errorMsg:ze,latency:Te.latencyMs??void 0}})),Ce({type:"error",text:`${W} n\xE3o qualificado para Tier: ${ze}.`})}},Mu=async W=>{const Z=Array.isArray(W)?W.filter(ie=>ie&&!F.includes(ie)):Vi.filter(ie=>!F.includes(ie.id)).map(ie=>ie.id);if(Z.length!==0){Ce({type:"info",text:`Rodando teste de qualifica\xE7\xE3o de Tier (Tool-Calling + Schema) em ${Z.length} modelo(s) vis\xEDveis...`});for(const ie of Z)await Gi(ie);Ce({type:"success",text:`Qualifica\xE7\xE3o conclu\xEDda para os ${Z.length} modelos vis\xEDveis. Escadas de Tier atualizadas.`})}},Au=async W=>{const Z=Array.isArray(W)?W.filter(ie=>ie&&!F.includes(ie)):Vi.filter(ie=>!F.includes(ie.id)).map(ie=>ie.id);if(Z.length!==0){Ce({type:"info",text:`Executando healthcheck em lote para ${Z.length} modelos vis\xEDveis...`});for(const ie of Z)await Bn(ie);Ce({type:"success",text:"Healthcheck conclu\xEDdo para os modelos vis\xEDveis."})}},Tu=()=>{const W=Object.entries(M).filter(([ie,de])=>de.status==="error").map(([ie])=>ie);if(W.length===0){Ce({type:"info",text:"Nenhum modelo com erro identificado nos testes recentes."});return}const Z=Array.from(new Set([...F,...W]));H(Z),localStorage.setItem("nexusmind_disabled_models",JSON.stringify(Z)),Ce({type:"success",text:`${W.length} modelo(s) indispon\xEDvel(is) foram desativados do cat\xE1logo local.`})},Iu=W=>{let Z;F.includes(W)?Z=F.filter(ie=>ie!==W):Z=[...F,W],H(Z),localStorage.setItem("nexusmind_disabled_models",JSON.stringify(Z))},zu=W=>{const Z=new Set(Array.isArray(W)?W.filter(Boolean):po.map(de=>de.id));if(Z.size===0)return;const ie=F.filter(de=>!Z.has(de));H(ie),localStorage.setItem("nexusmind_disabled_models",JSON.stringify(ie)),Ce({type:"success",text:`${Z.size} modelo(s) filtrado(s) ativados em massa.`})},$u=W=>{const Z=(Array.isArray(W)?W:po.map(de=>de.id)).filter(Boolean);if(Z.length===0)return;const ie=Array.from(new Set([...F,...Z]));H(ie),localStorage.setItem("nexusmind_disabled_models",JSON.stringify(ie)),Ce({type:"info",text:`${Z.length} modelo(s) filtrado(s) desativados em massa.`})},Pu=()=>{const W=k.map(ie=>ie.id).filter(ie=>{const de=String(ie||"").toLowerCase();return de.includes(":free")||de.includes("-free")||de.endsWith("free")});if(W.length===0)return;const Z=Array.from(new Set([...F,...W]));H(Z),localStorage.setItem("nexusmind_disabled_models",JSON.stringify(Z)),Ce({type:"info",text:`${W.length} modelo(s) :free desativados em massa.`})},Kn=async()=>{var W,Z,ie;uo(!0),Ce({type:"info",text:"Sincronizando cat\xE1logo de modelos por grupo..."});try{const de=await me.sync({force:!0,reason:"manual"});if(de.snapshot&&de.status!=="error"){Fe(de.snapshot);const He=new Map;for(const Gn of de.snapshot.groups||[]){const go=String(Gn?.provider_id||"").trim();if(go)for(const Vn of Gn.models||[]){const fo=String(Vn?.id||"").trim();if(!fo)continue;const Hn=He.get(fo);Hn?Hn.groups.includes(go)||Hn.groups.push(go):He.set(fo,{id:fo,name:Vn.name||fo,primaryGroup:go,groups:[go]})}}const ct=Array.from(He.values());if(ct.length>0){O(ct);try{localStorage.setItem("nexusmind_cached_models",JSON.stringify(ct))}catch{}}const ia=new Date().toLocaleTimeString("pt-BR",{hour:"2-digit",minute:"2-digit",second:"2-digit"});Ki(ia);try{localStorage.setItem("nexusmind_last_sync_time",ia)}catch{}de.banner?Ce({type:"success",text:de.banner}):de.unchanged?Ce({type:"info",text:"Cat\xE1logo j\xE1 est\xE1 sincronizado (sem mudan\xE7as no hash)."}):Ce({type:"success",text:"Cat\xE1logo de modelos sincronizado."}),uo(!1);return}const Te=await wa(a).catch(()=>({})),ze=Object.values(Bs(je)),Ve={};for(const He of je){const ct=He.defaultKey||Te[He.id]||await ka(a,He.id);Ve[He.id]=ea(ct)?ct:""}const nt=await Ui(a,{groups:je,localKeys:Ve,disabledModels:F,includeRouter:!0});if(qn(nt.warnings),nt.flatModels.length>0){O(nt.flatModels);try{localStorage.setItem("nexusmind_cached_models",JSON.stringify(nt.flatModels))}catch{}}const kt={};for(const He of ze){const ct=(nt.modelsByProvider[He.id]||[]).filter(ia=>ia&&!F.includes(ia)&&!ft(ia));kt[He.id]=ct}Ve.nexusmind_openai&&!ze.some(He=>He.id==="nexusmind_responses")&&(ze.push({id:"nexusmind_responses",groupName:"NexusMind Responses",engine:"openai",api_key_env:"OPENAI_API_KEY",base_url:lt,display_name:"NexusMind Responses",description:"OpenAI Responses API via NexusMind",default_ctx:131072,default_out:8192,default_model:((W=kt.nexusmind_openai)==null?void 0:W[0])||"gpt-5",pi_api:"openai-responses",pi_baseUrl:lt,platform:"responses",rate_multiplier:1,enabled:!0}),Ve.nexusmind_responses=Ve.nexusmind_openai,kt.nexusmind_responses=[...kt.nexusmind_openai||[]]);let Ne={byModel:{},sampleSize:0};try{Ne=await va(a)}catch{}const Ze=yu({groupModelsMap:kt,groups:Me,catalogModels:nt.flatModels.length>0?nt.flatModels:k,usageByModel:Ne.byModel,usageSampleSize:Ne.sampleSize,liveProbes:M,limit:Li}),Ue={effectiveKeys:Ve,providers:ze,groupModels:kt,gooseModels:Ze,catalog:nt.catalog,includeRouter:!0},Le=`
import os, sys, json
payload = json.loads(${JSON.stringify(JSON.stringify(Ue))})
scripts_dir = os.path.expanduser("~/.buzz/REPOS/nexusmind-buzz-plugin/scripts")
if os.path.isdir(scripts_dir) and scripts_dir not in sys.path:
    sys.path.insert(0, scripts_dir)
import sync_providers
res = sync_providers.sync_from_payload(payload, update_keychain=True)
print("SYNC_SUCCESS", json.dumps(res))
`;let rt=null;if(a.host&&a.host.spawn){let He="";await(await a.host.spawn("python",{args:[Le],onStdout:ia=>{He+=ia}})).exited;const ct=He.lastIndexOf("SYNC_SUCCESS ");if(ct!==-1)try{rt=JSON.parse(He.slice(ct+13).trim())}catch{}await Ji(a).catch(()=>{})}const St=new Date().toLocaleTimeString("pt-BR",{hour:"2-digit",minute:"2-digit",second:"2-digit"});Ki(St),localStorage.setItem("nexusmind_last_sync_time",St);const Dt=Object.values(kt).reduce((He,ct)=>He+ct.length,0),mo=Object.values(Ze).reduce((He,ct)=>He+ct.length,0),Re=[...nt.warnings];if(Array.isArray(rt?.warnings))for(const He of rt.warnings)He!=null&&He.message&&!Re.some(ct=>ct.providerId===He.provider_id&&ct.code===He.code)&&Re.push({code:He.code,providerId:He.provider_id,groupName:He.group_name,message:He.message});qn(Re);const Kt=Re.length>0?` Avisos: ${Re.map(He=>He.message).join("; ")}.`:"";Ce({type:Re.length>0?"info":"success",text:`Sincroniza\xE7\xE3o conclu\xEDda (${ze.length} provedores): ${Dt} modelos atualizados \u2014 ${Ir}${Kt}`});try{(ie=(Z=a?.notifications)==null?void 0:Z.notify)==null||ie.call(Z,{title:"NexusMind Gateway",body:`Cat\xE1logo atualizado com ${Dt} modelos (${ze.length} provedores).${Kt}`})}catch{}}catch(de){Ce({type:"error",text:`Erro ao sincronizar com Buzz: ${de.message}`})}finally{uo(!1)}};n.useMemo(()=>{const W={all:k.length};for(const Z of je)W[Z.id]=0;for(const Z of k){const ie=oa(Z,Me);for(const de of ie)W[de]=(W[de]??0)+1}return W},[k,je,Me]),n.useMemo(()=>{const W=k.filter(ze=>!(Ae!=="all"&&!oa(ze).includes(Ae)));let Z=0,ie=0,de=0,Te=0;for(const ze of W){const Ve=ze.id||"";F.includes(Ve)?ie++:Z++;const nt=M[Ve];nt?.status==="ok"?de++:nt?.status==="error"&&Te++}return{all:W.length,active:Z,disabled:ie,online:de,error:Te}},[k,Ae,F,M]);const po=n.useMemo(()=>k.filter(W=>{var Z;const ie=W.id||"",de=ie.toLowerCase();if(Ae!=="all"&&!oa(W).includes(Ae))return!1;const Te=F.includes(ie),ze=(Z=M[ie])==null?void 0:Z.status;return!(Ge==="active"&&Te||Ge==="disabled"&&!Te||Ge==="online"&&ze!=="ok"||Ge==="error"&&ze!=="error"||ae&&!de.includes(":free")&&!de.includes("free")||ye&&!de.includes("reasoning")&&!de.includes("think")&&!de.includes("r1")&&!de.includes("luna")||Se.trim()&&!de.includes(Se.trim().toLowerCase()))}),[k,Ae,Ge,F,M,ae,ye,Se]),Wn=ht===0?1:Math.max(1,Math.ceil(po.length/(ht||15)));n.useEffect(()=>{La>Wn&&Rn(Wn)},[Wn,La]);const Vi=ht===0?po:po.slice((La-1)*ht,La*ht);if(y){const W=()=>{var Z,ie;try{if((Z=a.navigation)!=null&&Z.open){a.navigation.open({version:1,kind:"page",pluginId:"digital.nexusmind.buzz",pageId:"nexusmind"});return}if((ie=a.navigation)!=null&&ie.navigate){a.navigation.navigate("nexusmind");return}}catch{}window.location.hash="#/nexusmind"};return r("div",{"data-nexusmind-root":"true",className:"nm-card-pad",style:{display:"flex",flexDirection:"column",gap:"12px"}},r("style",{"data-nexusmind-theme":"true"},Fi),r("div",{style:{display:"flex",alignItems:"center",justifyContent:"space-between",gap:"10px",flexWrap:"wrap"}},r("div",{style:{display:"flex",alignItems:"center",gap:"10px"}},r("div",{className:"nm-brand-icon",style:{width:"32px",height:"32px"}},so.dashboard({h:r,width:16,height:16})),r("div",null,r("div",{style:{display:"flex",alignItems:"center",gap:"6px"}},r("span",{style:{fontWeight:"600",fontSize:"13px",color:"var(--nm-fg)"}},"NexusMind Gateway"),r("span",{className:"nm-pill","data-tone":"accent",style:{fontSize:"10px"}},"v2.8")),r("div",{className:"nm-num",style:{fontSize:"11px",color:"var(--nm-muted)"}},`${cr(z,_)} \xB7 ${z&&typeof z.balance=="number"?`$${z.balance.toFixed(2)}${h.status==="stale"?` (${tr(h)})`:""}`:tr(h)} \xB7 ${k.length} modelos`))),r("button",{type:"button",className:"nm-btn",onClick:W},"Abrir Cockpit \u2197")),r("div",{style:{display:"flex",gap:"8px",flexWrap:"wrap"}},r("button",{type:"button",className:"nm-btn",onClick:jn,disabled:lo},lo?"Puxando...":"Puxar Modelos"),r("button",{type:"button",className:"nm-btn","data-variant":"primary",onClick:Kn,disabled:Ra},Ra?"Sincronizando...":"Sincronizar no Buzz")))}const Eu=()=>r("div",{style:{maxWidth:"520px",margin:"48px auto",backgroundColor:"var(--bg-panel, #1a1a1a)",border:"1px solid var(--border-primary, #2e2e2e)",borderRadius:"12px",padding:"28px 32px",display:"flex",flexDirection:"column",alignItems:"center",textAlign:"center"}},r("div",{style:{width:"44px",height:"44px",borderRadius:"10px",backgroundColor:"var(--affordance-subtle, #282828)",border:"1px solid var(--border-primary, #333333)",display:"flex",alignItems:"center",justifyContent:"center",color:"var(--text-primary, #ffffff)",marginBottom:"14px"}},so.plug({h:r,width:22,height:22})),r("h1",{style:{fontSize:"18px",fontWeight:"600",margin:"0 0 6px",color:"var(--text-primary, #ffffff)"}},"NexusMind Gateway"),r("p",{style:{fontSize:"13px",color:"var(--text-tertiary, #a4a4a4)",lineHeight:"1.5",margin:"0 0 22px"}},"Conecte sua conta NexusMind para sincronizar modelos OpenAI, Anthropic Claude, Google Gemini e xAI Grok com os agentes do Buzz Desktop."),r("button",{type:"button",className:"nm-btn","data-variant":"primary",onClick:wu,disabled:N,style:{width:"100%",padding:"10px 18px",fontSize:"13px",marginBottom:"10px"}},so.plug({h:r,width:15,height:15}),N?"Aguardando no Navegador...":"Conectar via OAuth / MCP"),r("div",{style:{display:"flex",gap:"8px",width:"100%",marginBottom:"20px"}},r("button",{onClick:_u,style:{flex:"1",borderRadius:"6px",padding:"8px 12px",backgroundColor:"var(--affordance-subtle, #232323)",color:"var(--text-primary, #ffffff)",border:"1px solid var(--border-primary, #333333)",cursor:"pointer",fontSize:"12px",display:"flex",alignItems:"center",justifyContent:"center",gap:"6px"}},so.external({h:r,width:13,height:13}),"Abrir no Navegador"),r("button",{onClick:Su,style:{flex:"1",borderRadius:"6px",padding:"8px 12px",backgroundColor:"var(--affordance-subtle, #232323)",color:"var(--text-primary, #ffffff)",border:"1px solid var(--border-primary, #333333)",cursor:"pointer",fontSize:"12px",display:"flex",alignItems:"center",justifyContent:"center",gap:"6px"}},so.copy({h:r,width:13,height:13}),"Copiar Link")),r("div",{style:{width:"100%",height:"1px",backgroundColor:"var(--border-primary, #2e2e2e)",marginBottom:"16px"}}),r("div",{style:{width:"100%",textAlign:"left"}},r("label",{style:{fontSize:"11px",color:"var(--text-tertiary, #a4a4a4)",display:"block",marginBottom:"6px"}},"Ou conecte manualmente com API Key (sk-...) ou Token:"),r("div",{style:{display:"flex",gap:"8px"}},r("input",{type:"password",placeholder:"sk-... ou mcp_at_...",value:I,onChange:W=>$(W.target.value),style:{flex:"1",backgroundColor:"var(--surface-inset, #101010)",border:"1px solid var(--border-primary, #333333)",borderRadius:"6px",padding:"8px 12px",color:"var(--text-primary, #ffffff)",fontSize:"12px",outline:"none"}}),r("button",{type:"button",className:"nm-btn","data-variant":"primary",onClick:Nu,style:{padding:"8px 14px"}},"Conectar"))));return r("div",{"data-nexusmind-root":"true",className:"nm-workspace"},r("style",{"data-nexusmind-theme":"true"},Fi),x?r("div",{className:"nm-container"},(()=>{const W=Kd(k,F,xe),Z=Yl({activeModelsCount:W,agentsCount:Na,devShowcaseEnabled:Q}),ie=Hl({routerHealth:oe,profileStatus:h.status,dashboardStatus:b.status,modelsCount:k.length}),de=async()=>{try{if(a.host&&a.host.spawn){await a.host.spawn("open",{args:[Sn]});return}}catch{}try{typeof window<"u"&&window.open&&window.open(Sn,"_blank")}catch{}},Te=cr(z,_),ze=r("div",{className:"nm-shell-actions"},r("span",{className:"nm-account",title:Te},Te,r("button",{type:"button",className:"nm-btn","data-variant":"ghost",onClick:Cu,title:"Desconectar conta","aria-label":"Desconectar conta",style:{padding:"0 4px",fontSize:"11px"}},"\u2715")),r("button",{type:"button",className:"nm-btn",onClick:de,title:`Abrir recarga (${Sn})`},"Recarregar saldo"),r("button",{type:"button",className:"nm-btn","data-variant":"primary",onClick:Kn,disabled:Ra},so.sync({h:r,width:13,height:13}),Ra?"Sincronizando...":"Sincronizar modelos")),Ve=K==="models"?[]:(xe?.groups||[]).filter(Ne=>!Ne.has_key),nt=co||Ve.length>0?r("div",{style:{display:"flex",flexDirection:"column",gap:"8px"}},co?r("div",{className:"nm-status-banner",role:"status","data-tone":co.type==="success"?"ok":co.type==="error"?"danger":"info"},r("span",null,co.text),r("button",{type:"button",className:"nm-status-banner-close",onClick:()=>Ce(null),"aria-label":"Fechar mensagem"},"\u2715")):null,...Ve.map(Ne=>r("div",{key:`keyless-group-${Ne.id}`,className:"nm-status-banner",role:"status","data-tone":"info","data-keyless-banner":Ne.provider_id},r("span",null,`${Ne.name}: sem chave ativa na sua conta.`),r("button",{type:"button",className:"nm-btn","data-variant":"primary","data-create-key-btn":Ne.provider_id,disabled:ce===Ne.provider_id,onClick:()=>void ot(Ne),style:{padding:"4px 10px",fontSize:"12px"}},ce===Ne.provider_id?"Criando chave...":`Criar chave para ${Ne.name}`)))):null,kt=K==="overview"?r(ge,{token:v!=="connected"?v:"",loadToken:()=>pa(a),catalogSnapshot:xe}):K==="showcase"&&Q?r(Ot,{hostUI:J}):K==="routing"?r(ve,{hostUI:J,quarantinesCount:Object.keys(ue).length,rankingElement:r(Qe,{models:k,disabledModels:F,modelTests:M,onTestSingleModel:Bn,onNotify:Ce,vipPolicy:j,onSetModelAccessMode:Da,onQuickProtectVips:zt,qualityBench:ke,onUpdateQualityBench:Ee,quarantines:ue,catalogSnapshot:xe,hostUI:J}),routerElement:r(jt,{models:k,onNotify:Ce,hostUI:J}),autopilotElement:r(_a,{models:k,disabledModels:F,vipPolicy:j,onUpdateVipPolicy:gt,autopilotCfg:ne,onUpdateAutopilotCfg:Ne=>{te(Ne),_p(Ne)},quarantines:ue,onRefreshQuarantines:()=>we(Jt()),qualityBench:ke,onUpdateQualityBench:Ee,failoverLog:Ke,onRefreshFailoverLog:()=>Oe(Oo()),rankingSnapshot:et,onNotify:Ce,hostUI:J})}):K==="usage"?r(ra,{token:v!=="connected"?v:"",loadToken:()=>pa(a),hostUI:J,onNotify:Ne=>Ce({type:"info",text:Ne})}):K==="quality"?r(na,{token:v!=="connected"?v:"",loadToken:()=>pa(a),qualityBench:ke,onNotify:Ce,onMeasureNow:async Ne=>{await ji(a).catch(()=>{});const Ze=await wa(a).catch(()=>({})),Ue=Re=>{const Kt=Re&&Me[Re]||je[0]||Bo.nexusmind_openai,He=Ze[Kt.id]||Kt.defaultKey||"";return{...Kt,defaultKey:He}};let Le=(et?.models||[]).filter(Re=>!Re.isDisabled&&Re.model).slice(0,8).map(Re=>({model:Re.model,group:Ue(Re.group)}));if(Le.length===0&&Array.isArray(k)&&k.length>0&&(Le=k.filter(Re=>Re?.id&&!F.includes(Re.id)).slice(0,8).map(Re=>{const Kt=oa(Re,Me);return{model:Re.id,group:Ue(Kt[0])}})),Le.length===0&&(Le=je.filter(Re=>Re?.defaultModel).slice(0,8).map(Re=>({model:Re.defaultModel,group:Ue(Re.id)}))),Le.length===0){Ce({type:"error",text:"Nenhum modelo ativo encontrado para medir. Sincronize o cat\xE1logo primeiro."});return}Ne(`Medindo 0/${Le.length}...`);const rt=await wo(a,Le,(Re,Kt)=>Ne(`Medindo ${Re}/${Kt}...`));Ee(rt);const St=Le.map(Re=>rt[Re.model]).filter(Boolean),Dt=St.filter(Re=>Re.online&&Re.toolCallOk).length,mo=St.filter(Re=>Re.errorKind==="auth_error").length;Ce({type:Dt>0?"success":"info",text:mo>0?`Medi\xE7\xE3o conclu\xEDda (${Le.length} modelos): ${Dt} aprovados, ${mo} sem chave local.`:`Medi\xE7\xE3o conclu\xEDda para ${Le.length} modelos (${Dt} aprovados).`})}}):K==="agents"?r(Bt,{models:k,disabledModels:F,modelTests:M,onNotify:Ce,vipPolicy:j,onToggleVipAgent:Ua,onFailoverAgent:Ne=>Sa(Ne,"Failover manual pela aba Agentes","manual"),agentUsageBySlug:De,hostUI:J,renderModelMark:(Ne,Ze)=>st(n,{model:Ne,groupId:Ze,size:16,hostUI:J})}):r(dt,{models:k,disabledModels:F,activeGroups:je,activeGroupsMap:Me,isOfflineGroups:mt,getModelGroups:oa,modelTests:M,modelQualifications:V,qualityBench:ke,quarantines:ue,vipPolicy:j,usageByModelCache:G,loadingCatalog:lo,token:v!=="connected"?v:"",loadToken:()=>pa(a),hostUI:J,onToggleModel:Iu,onTestSingleModel:Bn,onQualifySingleModel:Gi,onSetModelAccessMode:Da,onEnableFilteredBulk:zu,onDisableFilteredBulk:$u,onDisableFreeBulk:Pu,onBatchTestVisible:Au,onBatchQualifyVisible:Mu,onQuickProtectVips:zt,onBatchDisableUnavailable:Tu,onPullModels:Kn,catalogSnapshot:xe,isConnected:x,onCreateGroupKey:ot,creatingKeyGroup:ce,onSaveGroupLocalSecret:(Ne,Ze)=>Ie(Ne,Ze),savingLocalSecretGroup:X});return Ql(n,{title:"NexusMind",icon:"N",statusBadge:Jl(n,ie),tabs:Z,activeTab:K,onTabChange:Ne=>q(Ne),tabVariant:"navigation",tabsStyle:"v3",navLabel:"Navega\xE7\xE3o do NexusMind",actions:ze,banner:nt,hostUI:J,children:kt})})()):r("div",{className:"nm-container"},Eu()))}a.pages.register({id:"nexusmind",title:"NexusMind Gateway",layout:"workspace",primary:!0,placement:"topbar",icon:gm,component:function(){return r(i,{isSettingsCard:!1})}}),a.settingsCards&&a.settingsCards.register({id:"nexusmind-settings",title:"NexusMind Gateway",group:"AI Models & Gateways",component:function(){return r(i,{isSettingsCard:!0})}});const l=new Set,d=new Set,s=async(y,v,f,x)=>{const S=String(y||"").trim().toLowerCase();if(!(!S||d.has(S))){d.add(S);try{const h=_n(),C=sa(),b=Ba();let w=[],_=[];try{const E=localStorage.getItem("nexusmind_cached_models");E&&(w=JSON.parse(E));const R=localStorage.getItem("nexusmind_disabled_models");R&&(_=JSON.parse(R))}catch{}const T=await va(a).catch(()=>({byModel:{},sampleSize:0})),z=It(),N=ha({catalogModels:w,groups:z,usageByModel:T.byModel,usageSampleSize:T.sampleSize,disabledModels:_,tier:"geral",policy:$a(),vipPolicy:C,qualityBench:b,quarantines:Jt()});await Do(a,z,{agentKeyOrName:y,errorText:v,httpStatus:x,trigger:f,rankingSnapshot:N,vipPolicy:C,qualityBench:b,disabledModels:_,wakeAfter:h.wakeOnFailover,notify:h.notifyOnFailover})}catch(h){console.warn("[NEXUSMIND] Falha no failover em background:",h)}finally{d.delete(S)}}},c=y=>{const v=y?.detail||y||{},f=v.agentKey||v.agente||v.agentName||v.agent_pubkey;if(!f)return;const x=Number(v.httpStatus??v.status??v.statusCode),S=Number.isFinite(x)&&x>=100&&x<=599?x:void 0;s(String(f),String(v.error||v.reason||"orgfy.failover.requested"),"orgfy_event",S)};try{typeof window<"u"&&window.addEventListener&&window.addEventListener("orgfy.failover.requested",c);const y=a?.events||a?.bus;typeof y?.on=="function"&&y.on("orgfy.failover.requested",c)}catch{}let m=null;(()=>{m&&clearInterval(m);const y=_n(),v=Math.max(5,y.pollIntervalSec||12)*1e3;m=setInterval(()=>{if(!_n().enabled)return;const f=Vl(a);for(const x of f)l.has(x.signature)||(l.add(x.signature),s(x.agentKey,x.errorText,"watchdog"))},v),typeof m?.unref=="function"&&m.unref()})(),typeof a?.on=="function"&&a.on("dispose",()=>{m&&(clearInterval(m),m=null);try{typeof window<"u"&&window.removeEventListener&&window.removeEventListener("orgfy.failover.requested",c);const y=a?.events||a?.bus;typeof y?.off=="function"&&y.off("orgfy.failover.requested",c)}catch{}});const p=async(y,v,f=1e4)=>{var x;if(!((x=a?.host)!=null&&x.request))throw new Error("ctx.host.request indispon\xEDvel neste runtime do Buzz");const S=performance.now(),h=await a.host.request({url:y,method:"GET",headers:{Authorization:`Bearer ${v}`,Accept:"application/json","User-Agent":"BuzzDesktop/NexusMindPlugin"},timeoutMs:f}),C=Math.round(performance.now()-S);let b=null;try{b=h.body?JSON.parse(h.body):null}catch{b=null}return{status:h.status,body:h.body,json:b,latencyMs:C}},u=async(y=!1)=>{try{localStorage.removeItem("nexusmind_mcp_token")}catch{}return Lt(a).getAccessToken({force:y})},g=async()=>{const y=Lt(a);let v=await u(!1);if(!v)return{status:"unavailable",source:"unavailable",balanceUsd:null,currency:"USD",accountHolder:null,reason:y.getState().expired?ca:"Nenhum token OAuth/MCP da conta encontrado em ~/.buzz/.nexusmind_auth_session.json"};const f=async S=>{var h,C,b;const w=performance.now(),_=$t(S)?await Pt(a,{getToken:()=>S,sessionManager:y,storage:null,userAgent:"BuzzDesktop/NexusMindPlugin"}).getProfile():await da(a,{getToken:()=>S,storage:null,userAgent:"BuzzDesktop/NexusMindPlugin"}).getUserProfile(),T=Math.round(performance.now()-w);if(_.status==="live"&&_.data){const z=_.data,N=typeof z.balance=="number"?z.balance:null;return{status:N!==null?"active":"partial",source:_.source==="mcp"?"live_mcp":"live_api",httpStatus:200,latencyMs:T,balanceUsd:N,currency:"USD",accountHolder:z.username||z.email||null,role:z.role||null}}return{status:((h=_.error)==null?void 0:h.http_status)===401?"unauthorized":"error",httpStatus:((C=_.error)==null?void 0:C.http_status)??null,error:((b=_.error)==null?void 0:b.message)||"Erro ao consultar perfil"}};let x=await f(v);if(!$t(v)&&(!x||x.httpStatus===401)){const S=await u(!0);S&&S!==v&&(v=S,x=await f(v))}return x&&(x.status==="active"||x.status==="partial")?x:{status:"unavailable",source:"live_api_error",httpStatus:x?.httpStatus??null,balanceUsd:null,currency:"USD",accountHolder:null,error:x?.error||"Sess\xE3o expirada ou sem permiss\xE3o de leitura de saldo"}};if((t=a.decisions)!=null&&t.registerProvider)try{const y=a.decisions.registerProvider(ps(a,It()));a.on&&typeof y=="function"&&a.on("dispose",()=>{try{y()}catch{}}),console.log("[NEXUSMIND] DecisionProvider 'nexusmind-fast' registrado em ctx.decisions.")}catch(y){console.warn("[NEXUSMIND] Falha ao registrar DecisionProvider:",y)}if((e=a.agents)!=null&&e.addInstructions)try{a.agents.addInstructions({id:"nexusmind-gateway-v2",text:`NexusMind AI Gateway (Cortexx Platform) \u2014 Roteamento Unificado & Melhor Modelo por Tier:
Acesso din\xE2mico a todos os grupos de modelos LLM ativos na conta NexusMind (OpenAI, Claude, Gemini-Saldo, Antigravity, Grok e novos grupos) com roteamento inteligente, ping real e DecisionProvider nativo.
Ferramentas nativas do Gateway:
1. nexusmind_models({ group? }): Consulta modelos dispon\xEDveis em tempo real (/v1/models) via host bridge com lat\xEAncia real.
2. nexusmind_status(): Ping HTTP real nos grupos ativos da conta e consulta ao vivo de saldo/perfil (/api/v1/user/profile).
3. nexusmind_best_model({ tier?, exclude_models?, prefer_free?, avoid_free?, max_probes? }): Faz ping real em paralelo e elege o melhor modelo saud\xE1vel para o tier ('tier1_fast' | 'tier2_balanced' | 'tier3_frontier' | 'reasoning' | 'decision'), evitando modelos :free com rate limit por padr\xE3o.
4. nexusmind_apply_best_model({ agente, tier?, exclude_models?, prefer_free? }): Seleciona o melhor modelo saud\xE1vel para o tier e j\xE1 aplica diretamente no agente via ctx.agents.save().
5. nexusmind_model_ranking({ tier?, live_probe?, avoid_free?, limit? }): Retorna o ranking real de modelos combinando telemetria do Gateway (nm_usage.json) + ping ao vivo, e atualiza ~/.buzz/.scratch/nexusmind-model-ranking.json para todo o ecossistema.
Use nexusmind_model_ranking, nexusmind_best_model ou nexusmind_apply_best_model sempre que precisar garantir o melhor modelo online para um card ou recuperar de erro 429/502.`}),console.log("[NEXUSMIND] ctx.agents.addInstructions registrado com sucesso.")}catch(y){console.warn("[NEXUSMIND] Falha ao registrar addInstructions:",y)}if((o=a.agents)!=null&&o.addTool)try{a.agents.addTool({name:"nexusmind_models",description:"Lista todos os modelos de IA dispon\xEDveis em tempo real no gateway NexusMind via ctx.host.request, com provedores, grupos, lat\xEAncia real e endpoints.",inputSchema:{type:"object",properties:{group:{type:"string",description:"Filtrar por grupo din\xE2mico da conta (ex: 'nexusmind_openai', 'nexusmind_anthropic', 'nexusmind_gemini', 'nexusmind_antigravity', 'nexusmind_grok') ou 'all' (default: 'all')"}}},call:async(y,v,f)=>{const x=f?.group||"all",S=It(),h=Object.entries(S).filter(([N,E])=>x==="all"||N===x||E.platformKey===x),C={},b=new Map;await Promise.all(h.map(async([N,E])=>{var R,A,I,$;const k=performance.now(),O=E.defaultKey||await ka(a,E.id||N);if(!O){C[N]={status:"disabled",reason:E.disabledReason||"Sem chave ativa configurada"};return}try{const F=await p(`${lt}/models`,O,1e4);if(F.status<200||F.status>=300){const M=((A=(R=F.json)==null?void 0:R.error)==null?void 0:A.message)||((I=F.json)==null?void 0:I.message)||`HTTP ${F.status}`;C[N]={status:"error",httpStatus:F.status,error:M,latencyMs:F.latencyMs};return}const H=Array.isArray(($=F.json)==null?void 0:$.data)?F.json.data:[];C[N]={status:"operational",httpStatus:F.status,latencyMs:F.latencyMs,totalModels:H.length};for(const M of H){const L=M?.id;if(!L)continue;const V=b.get(L);V?(V.groups.includes(N)||V.groups.push(N),V.latencyMs=Math.min(V.latencyMs,F.latencyMs)):b.set(L,{id:L,displayName:M.display_name||L,group:N,groups:[N],platform:E.platformKey,baseUrl:lt,status:"active",latencyMs:F.latencyMs,createdAt:M.created_at??M.created??null})}}catch(F){const H=Math.round(performance.now()-k);C[N]={status:"error",httpStatus:null,error:F?.message||String(F),latencyMs:H}}}));const w=Array.from(b.values()).sort((N,E)=>N.id.localeCompare(E.id)),_=Object.values(C),T=_.some(N=>N.status==="error"),z=_.length===0||_.every(N=>N.status==="error");return JSON.stringify({gateway:"https://api.nexusmind.digital",transport:"ctx.host.request",protocol:"OpenAI-compatible /v1",fetchedAt:new Date().toISOString(),status:z?"error":T?"degraded":"operational",filter:x,totalGroups:h.length,groups:C,totalModels:w.length,models:w},null,2)}}),a.agents.addTool({name:"nexusmind_status",description:"Retorna a telemetria ao vivo do gateway NexusMind via ctx.host.request nos grupos ativos da conta e consulta real de saldo/quota na API do usu\xE1rio (sem valores hardcoded).",inputSchema:{type:"object",properties:{}},call:async(y,v)=>{const f=It(),x={};let S=0,h=0;const[,C]=await Promise.all([Promise.all(Object.entries(f).map(async([T,z])=>{var N,E,R,A;const I=performance.now(),$=z.defaultKey||await ka(a,z.id||T);if(!$){x[T]={groupName:z.groupName,platform:z.platformKey,status:"disabled",reason:z.disabledReason||"Sem chave ativa configurada"};return}try{const k=await p(`${lt}/models`,$,1e4);if(k.status>=200&&k.status<300){const O=Array.isArray((N=k.json)==null?void 0:N.data)?k.json.data.length:0;x[T]={groupName:z.groupName,platform:z.platformKey,status:"operational",httpStatus:k.status,latencyMs:k.latencyMs,activeModels:O,defaultModel:z.defaultModel},S+=k.latencyMs,h++}else{const O=((R=(E=k.json)==null?void 0:E.error)==null?void 0:R.message)||((A=k.json)==null?void 0:A.message)||`HTTP ${k.status}`;x[T]={groupName:z.groupName,platform:z.platformKey,status:"error",httpStatus:k.status,error:O,latencyMs:k.latencyMs}}}catch(k){const O=Math.round(performance.now()-I);x[T]={groupName:z.groupName,platform:z.platformKey,status:"offline",httpStatus:null,error:k?.message||String(k),latencyMs:O}}})),g()]),b=h>0,w=h>0?Math.round(S/h):null,_=h===Object.keys(f).length?"operational":h>0?"degraded":"outage";return JSON.stringify({gateway:"https://api.nexusmind.digital",transport:"ctx.host.request",online:b,status:_,protocol:"OpenAI-compatible /v1",measuredAt:new Date().toISOString(),averageLatencyMs:w,activeGroupsCount:`${h}/${Object.keys(f).length}`,groups:x,syncedWithHarness:!0,quota:C},null,2)}}),a.agents.addTool({name:"nexusmind_best_model",description:"Faz ping real em paralelo nos melhores candidatos do NexusMind para o tier solicitado ('tier1_fast' | 'tier2_balanced' | 'tier3_frontier' | 'reasoning' | 'decision') e retorna o melhor modelo online (capacidade + menor lat\xEAncia), evitando modelos :free inst\xE1veis por padr\xE3o.",inputSchema:{type:"object",properties:{tier:{type:"string",enum:["tier1_fast","tier2_balanced","tier3_frontier","reasoning","decision"],description:"Tier desejado para a tarefa (default: 'tier2_balanced')"},exclude_models:{type:"array",items:{type:"string"},description:"Lista de modelos em erro/rate-limit a excluir do ranking"},prefer_free:{type:"boolean",description:"Se true, restringe a candidatos FREE (default: false)"},avoid_free:{type:"boolean",description:"Se true (padr\xE3o), evita modelos :free propensos a HTTP 429"},max_probes:{type:"number",description:"Quantidade m\xE1xima de modelos testados ao vivo (1..8, default: 5)"}}},call:async(y,v,f)=>{const x=await yo(a,It(),{tier:f?.tier,exclude_models:Array.isArray(f?.exclude_models)?f.exclude_models:void 0,prefer_free:!!(f!=null&&f.prefer_free),avoid_free:f?.avoid_free!==!1,max_probes:typeof f?.max_probes=="number"?f.max_probes:void 0});return JSON.stringify(x,null,2)}}),a.agents.addTool({name:"nexusmind_apply_best_model",description:"Elege ao vivo o melhor modelo saud\xE1vel no NexusMind para o tier solicitado e atualiza automaticamente a configura\xE7\xE3o do agente alvo no Buzz Desktop via ctx.agents.save().",inputSchema:{type:"object",properties:{agente:{type:"string",description:"Nome ou key do agente alvo no Buzz (ex: 'OrgFy Teo', 'OrgFy Val')"},tier:{type:"string",enum:["tier1_fast","tier2_balanced","tier3_frontier","reasoning","decision"],description:"Tier desejado (default: 'tier2_balanced')"},exclude_models:{type:"array",items:{type:"string"},description:"Modelos a excluir do ranking (ex: modelo com 429)"},prefer_free:{type:"boolean",description:"Se true, prioriza modelos FREE (default: false)"}},required:["agente"]},call:async(y,v,f)=>{const x=await ds(a,It(),{agente:String(f?.agente||""),tier:f?.tier,exclude_models:Array.isArray(f?.exclude_models)?f.exclude_models:void 0,prefer_free:!!(f!=null&&f.prefer_free)});return JSON.stringify(x,null,2)}}),a.agents.addTool({name:"nexusmind_model_ranking",description:"Retorna o ranking real de modelos do NexusMind Gateway combinando telemetria de uso real (nm_usage.json), lat\xEAncia, cache hit, custo e opcionalmente ping HTTP 200 ao vivo, persistindo o snapshot compartilhado em ~/.buzz/.scratch/nexusmind-model-ranking.json.",inputSchema:{type:"object",properties:{tier:{type:"string",enum:["geral","tier1_fast","tier2_balanced","tier3_frontier","reasoning","decision"],description:"Tier do ranking desejado (default: 'geral')"},live_probe:{type:"boolean",description:"Se true, faz ping HTTP 200 ao vivo nos top candidatos antes de ranquear (default: false)"},avoid_free:{type:"boolean",description:"Se true (padr\xE3o), penaliza modelos :free propensos a HTTP 429"},limit:{type:"number",description:"Quantidade de modelos retornados no ranking (default: 15)"}}},call:async(y,v,f)=>{const x=f?.tier||"geral",S=f?.avoid_free!==!1,h=Math.max(1,Math.min(50,Number(f?.limit||15))),C=await va(a),b={},w=It();if(f!=null&&f.live_probe){const N=await yo(a,w,{tier:x==="geral"?"tier2_balanced":x,avoid_free:S,max_probes:6});for(const E of N.ranking)b[E.model]={status:E.online?"ok":"error",latency:E.latencyMs??void 0,errorMsg:E.error}}let _=[];try{const N=localStorage.getItem("nexusmind_cached_models");N&&(_=JSON.parse(N))}catch{}const T=$a(),z=ha({catalogModels:_,groups:w,usageByModel:C.byModel,usageSampleSize:C.sampleSize,liveProbes:b,tier:x,avoidFree:T.forceFree?!1:S,policy:T});return await Zr(a,z),JSON.stringify({...z,models:z.models.slice(0,h)},null,2)}}),a.agents.addTool({name:"nexusmind_failover_agent",description:"Executa failover inteligente com Circuit Breaker e prote\xE7\xE3o estrita VIP: coloca o modelo que falhou em quarentena (TTL por classe de erro) e troca o agente para o melhor candidato saud\xE1vel do pool apropriado (Auto para workers, cadeia VIP para Iris/Conselho).",inputSchema:{type:"object",properties:{agente:{type:"string",description:"Nome ou key do agente alvo no Buzz"},erro:{type:"string",description:"Mensagem de erro observada (ex: weekly limit, 404, malformed_function_call, stream ended)"},wake:{type:"boolean",description:"Se true, acorda o agente ap\xF3s aplicar o novo modelo (default: true)"}},required:["agente"]},call:async(y,v,f)=>{const x=await va(a);let S=[];try{const T=localStorage.getItem("nexusmind_cached_models");T&&(S=JSON.parse(T))}catch{}const h=sa(),C=Ba(),b=It(),w=ha({catalogModels:S,groups:b,usageByModel:x.byModel,usageSampleSize:x.sampleSize,tier:"geral",policy:$a(),vipPolicy:h,qualityBench:C,quarantines:Jt()}),_=await Do(a,b,{agentKeyOrName:String(f?.agente||""),errorText:f!=null&&f.erro?String(f.erro):void 0,trigger:"tool",rankingSnapshot:w,vipPolicy:h,qualityBench:C,wakeAfter:f?.wake!==!1,notify:!0});return JSON.stringify(_,null,2)}}),a.agents.addTool({name:"nexusmind_quality_bench",description:"Roda sonda real de qualidade (Tool-Calling Fidelity + integridade de resposta + lat\xEAncia) nos modelos informados ou nos principais do cat\xE1logo, salvando o resultado em ~/.buzz/.scratch/nexusmind-quality-bench.json.",inputSchema:{type:"object",properties:{modelos:{type:"array",items:{type:"string"},description:"Lista opcional de modelos a testar"}}},call:async(y,v,f)=>{const x=It(),S=Object.values(x),h=x.nexusmind_openai||S[0]||Bo.nexusmind_openai,C=(Array.isArray(f?.modelos)&&f.modelos.length>0?f.modelos.map(String):S.filter(w=>w.enabled!==!1).map(w=>w.defaultModel)).slice(0,8).map(w=>({model:w,group:x[oa(w)[0]]||h})),b=await wo(a,C);return JSON.stringify({tested:C.length,results:b},null,2)}}),a.agents.addTool({name:"nexusmind_vip_policy",description:"Consulta ou atualiza a pol\xEDtica de prote\xE7\xE3o VIP (3 estados: auto | vip | blocked) e agentes protegidos (OrgFy Iris, Conselho).",inputSchema:{type:"object",properties:{action:{type:"string",enum:["get","set_model_mode","toggle_vip_agent"],description:"A\xE7\xE3o (default: 'get')"},model:{type:"string",description:"ID do modelo quando action='set_model_mode'"},mode:{type:"string",enum:["auto","vip","blocked"],description:"Novo modo do modelo"},agent:{type:"string",description:"Nome do agente quando action='toggle_vip_agent'"}}},call:async(y,v,f)=>{let x=sa();return f?.action==="set_model_mode"&&f!=null&&f.model&&f!=null&&f.mode?(x=Ho(x,String(f.model),f.mode),await ho(a,x)):f?.action==="toggle_vip_agent"&&f!=null&&f.agent&&(x=Jo(x,String(f.agent)),await ho(a,x)),JSON.stringify(x,null,2)}}),a.agents.addTool({name:"nexusmind_router_status",description:"Consulta sa\xFAde, m\xE9tricas reais (taxa de sucesso, hops, lat\xEAncia p50, circuitos abertos) ou reseta os Circuit Breakers do Roteador Local NexusMind (porta 4199).",inputSchema:{type:"object",properties:{action:{type:"string",enum:["status","metrics","reset_circuits"],description:"A\xE7\xE3o desejada (default: 'status')"}}},call:async(y,v,f)=>{const x=String(f?.action||"status");if(x==="reset_circuits")return JSON.stringify(await Hi(a),null,2);if(x==="metrics")return JSON.stringify(await vo(a),null,2);const[S,h]=await Promise.all([Go(a),vo(a)]);return JSON.stringify({health:S,metrics:h},null,2)}}),console.log("[NEXUSMIND] 9 agentTools + DecisionProvider registrados com sucesso no harness do Buzz.")}catch(y){console.warn("[NEXUSMIND] Falha ao registrar agentTools:",y)}}export{ao as ALL_USAGE_TREND_METRICS,xu as ANTHROPIC_ONLY_CLAUDE,ku as ANTIGRAVITY_ONLY_CLAUDE,Vt as BRAND_DISPLAY_NAMES,Bo as CANONICAL_GROUPS,Qs as CATALOG_POLL_INTERVAL_MS,ru as CATALOG_SCHEMA_VERSION,Js as CATALOG_STALE_MS,il as CHANNEL_MONITOR_CACHE_PREFIX,rl as CHANNEL_MONITOR_DEFAULT_BASE_URL,sl as CHANNEL_MONITOR_RANGES,Xo as DECISION_CONTEXT_MAX_CHARS,As as DEFAULT_ACCOUNT_LABEL,Tn as DEFAULT_MODELS_FILTER_STATE,vi as DEFAULT_PAGE_SIZE,Ms as DEFAULT_TOKEN_LIFETIME_SEC,Xl as DEFAULT_WORKSPACE_SECTION,pd as FILTER_BAR_CSS,id as FILTER_SEARCH_DEBOUNCE_MS,vt as GATEWAY_ANTHROPIC_BASE_URL,Wa as GATEWAY_GEMINI_NATIVE_BASE_URL,lt as GATEWAY_OPENAI_BASE_URL,Li as GOOSE_MAX_MODELS_PER_GROUP,pm as GOOSE_SECRETS_MERGE_PY,oi as HOST_UI_AUDIT,hn as ICON_ACTION_CSS,rr as LOCAL_ROUTER_BASE_URL,Oi as LOCAL_ROUTER_DEFAULT_BASE_URL,On as LOCAL_ROUTER_PROVIDER_ID,dc as MCP_EMPTY_HEALTH_MESSAGE,Mt as MCP_SESSION_EXPIRED_MESSAGE,Aa as MISSING_LOCAL_SECRET_WARNING,Md as MODELS_FILTERS_STORAGE_KEY,Ad as MODELS_METRICS_CACHE_TTL_MS,Pd as MODELS_SORT_OPTIONS,_i as MODELS_TAB_BULK_ACTIONS,Gd as MODELS_TAB_CSS,Tr as MODEL_CATALOG_STORAGE_KEY,Zo as NEXUSMIND_API_BASE_URL,Ri as NEXUSMIND_AUTH_JSON_PATHS,er as NEXUSMIND_CACHE_PREFIX,zs as NEXUSMIND_MCP_API_URL,Yu as NEXUSMIND_MCP_ENDPOINT,Sn as NEXUSMIND_RECHARGE_URL,Fi as NEXUSMIND_THEME_CSS,Ns as OAUTH_TOKEN_URL,ei as OFFICIAL_ARTWORK,fm as OFFICIAL_ENDPOINTS,Xt as OVERVIEW_SEMANTIC_COLORS,_d as OVERVIEW_TAB_CSS,sd as PAGE_SIZE_OPTIONS,Ws as PERSIST_GROUP_SECRETS_PY,Ir as PI_RESTART_NOTICE,wr as PLATFORM_PRESENTATION_MAP,Cs as PROACTIVE_REFRESH_MARGIN_SEC,Ks as REVEAL_UNSUPPORTED_UI_WARNING,zl as ROUTING_RANKING_CSS,An as ROUTING_SUBSECTIONS,jo as SEMANTIC_HEX_ALLOWLIST,ca as SESSION_EXPIRED_MESSAGE,ur as SESSION_FILE_PATHS,ja as SESSION_ID_PREFIX,ua as UNATTRIBUTED_AGENT,Si as USAGE_PERIOD_OPTIONS,Yi as VIP_TIER_GROUP_MAP,su as VIRTUAL_TIER_SPECS,Nr as accountGroupsToMap,Hr as aggregateMoneyDistribution,xo as aggregateUsageByAgent,Ds as aggregateUsageLogsByApiKey,Os as aggregateUsageLogsByGroup,Fs as aggregateUsageLogsByModel,vm as apply,ds as applyBestModelToAgent,Yn as applyQuickVipPreset,as as applyVipLaddersToControlPlane,js as buildAccountGroupsFromApi,Di as buildAuthEnvVars,Yr as buildCanonicalModelKey,gl as buildChannelModelMatrixGrid,Qa as buildChannelMonitorQuery,un as buildDailyUsageCacheKey,Bs as buildDynamicSyncProviders,cm as buildGooseProviderConfigs,al as buildGooseProvidersPayload,bl as buildGroupHealthRows,ha as buildModelRankingSnapshot,hu as buildPiCatalog,tl as buildPiCatalogJson,gu as buildRealPiCatalogModel,vu as buildRouterCatalogProvider,cu as buildThinkingLevelMapFromMetadata,Yl as buildV3ShellTabs,fu as buildVirtualTierEntries,dd as buildVisiblePageNumbers,vn as canonicalizeModelId,To as catalogGroupsToAccountGroups,Ca as classifyGatewayError,Rd as classifyModelCostBucket,lu as classifyModelType,Hp as clearModelsMetricsCache,Gr as computeAverageDailySpend,Vr as computeBalanceRunway,Zs as computeCatalogDiff,Er as computeCatalogHash,Ai as computeCostBarValue,ld as computePagination,bo as computePercentile,En as computePeriodDelta,za as computeTodayDeltaVsAverage,Kd as countActiveCatalogModels,ki as countActiveSecondaryFacets,zn as countAgentsByModelFromSnapshot,wn as countBuzzAgentsFromSnapshot,gr as createAccountSessionManager,Ar as createAndPersistGroupKey,vd as createAutopilotFailoverTabComponent,ol as createDefaultTargetWriter,rd as createDevShowcaseTabComponent,ar as createInitialResourceState,yd as createLocalRouterTabComponent,nl as createModelCatalogService,Pl as createModelRankingTabComponent,Vd as createModelsTabComponent,Ul as createNexusMindAgentsTabComponent,da as createNexusMindApiClient,ps as createNexusMindDecisionProvider,Pt as createNexusMindMcpClient,Cd as createOverviewTabComponent,xd as createQualityTabComponent,wd as createRoutingTabComponent,fi as createTrendAreaChartComponent,od as createTrendMultiplesChartComponent,nu as createUsageTabComponent,Hl as deriveGatewayHealth,Mo as deriveProviderIdForGroup,Ya as detectHostBrandIcons,pn as diffNewLocalSecrets,yr as enumerateDateRange,Do as executeAgentFailover,_o as extractAccountIdentity,Vs as extractActiveGroupSecrets,or as extractAgentFromSessionId,ko as extractHttpStatusFromText,tu as extractModelStats,it as extractNormalizedModelSlug,eu as extractTrendPoints,ts as extractVipLaddersFromControlPlane,Rr as fetchChannelMonitorBundle,ll as fetchChannelMonitorDimensions,cl as fetchChannelMonitorErrors,ul as fetchChannelMonitorMatrix,Lr as fetchChannelMonitorModels,dl as fetchChannelMonitorSnapshot,Pi as fetchUsageAboveFold,zi as fetchUsageAboveFoldViaMcp,Ei as fetchUsageBelowFold,$i as fetchUsageBelowFoldViaMcp,tm as fetchUsageTabBundle,am as fetchUsageTabBundleViaMcp,qr as formatAvailabilityPct,Ia as formatBlockErrorMessage,el as formatCatalogDiffBanner,gn as formatCompactTokensPtBr,Ta as formatCurrencyPtBr,tn as formatDataAge,Kr as formatDayMonthLongPtBr,jr as formatErrorRatePct,di as formatFailoverErrorDisplay,Ud as formatHiddenDisabledNotice,aa as formatIntegerPtBr,yt as formatLatencyMs,fn as formatLatencyPtBr,ml as formatMatrixChannelLabel,Od as formatModelCostPerMillionPtBr,Dd as formatModelLatencyP50PtBr,Fd as formatModelSpend30dPtBr,Ed as formatModelUsageSubtext,zo as formatPercentPtBr,gc as formatRateMultiplier,mn as formatRelativeAge,tr as formatResourceStatusLabel,ir as formatTelemetryErrorCause,Us as formatTruncationNotice,wt as formatUsageCostUsd,ro as formatUsageCountPtBr,Qd as formatUsageDateTimeShort,Mi as formatUsageDurationMs,_t as formatUsageErrorTag,Yt as formatUsageNumber,Ro as formatUsagePeriodLabelPtBr,no as formatUsagePluralWord,Ft as formatUsageTokens,pi as formatUsdPtBr,Lt as getAccountSessionManager,bu as getActiveAccountGroups,$r as getActiveCatalogSnapshot,It as getActiveGroupsMap,Cl as getCachedOfficialBrandSvg,Ui as getGroupCatalog,qa as getModelAccessMode,oa as getModelGroups,wi as getModelsMetricsCacheEntry,Sr as getOfflineFallbackGroups,Co as getPlatformPresentation,Gt as getTodayDateKey,Yd as groupUsageErrorsByStatus,ta as groupsWithModels,Id as hasActiveModelsFilters,ji as hydrateCanonicalGroupKeys,At as inferCanonicalGroupForModel,mm as inject,Dn as isChatCatalogModel,nd as isDevShowcaseEnabled,Gs as isKeyRevokedOrInactiveError,on as isLocalRouterTierModel,en as isMcpToken,vr as isMcpToolNotFoundError,Ma as isMcpUnauthorizedError,ea as isUsableApiKeySecret,ys as isUsageLogError,la as isVipAgent,Cr as loadAccountGroups,Fl as loadAgentUsage30dFromMcp,va as loadGatewayUsageByModel,Rs as loadLocalGroupHealth,xl as loadOverviewData,pa as loadPersistedAccountToken,ud as loadPersistedFilters,Jt as loadQuarantines,rs as loadVipLaddersFromControlPlane,sa as loadVipPolicy,io as mapResourceStateToDataAge,Zd as mergeApiKeysWithUsage,pl as mergeModelsWithQualityBench,Ja as modelsByGroup,eo as nextTrendGradientId,Or as normalizeMcpCatalogPayload,$s as normalizeMcpErrorMessage,Rt as normalizePlatformKey,Wr as normalizeTrendPoints,hr as parseMcpToolResponse,os as parseVipLadderInput,Va as persistLocalGroupSecrets,Zr as persistModelRankingSnapshot,Gl as pickFailoverCandidate,Wd as prepareModelsList,Ur as priceOf,Kl as quarantineModel,fa as rateToPercent,wa as readAllLocalGroupKeys,Ps as readCachedDailyUsageCurve,vl as readCachedOverviewSnapshot,Ii as readCachedUsageTabBundle,pr as readPrivateSessionFile,ci as releaseQuarantine,Ql as renderAppShell,td as renderAreaChart,Nn as renderBarList,st as renderBrandIcon,ai as renderDataAge,Et as renderEmptyState,md as renderFilterBar,Jl as renderGatewayHealthPill,pt as renderIconAction,ti as renderIconActionGroup,Cn as renderKpiTile,Za as renderMetricChip,gd as renderPaginationBar,kd as renderRoutingSubnav,ya as renderSkeleton,ed as renderSparkline,Zl as renderStatusBorder,Is as resetAccountSessionManager,cr as resolveAccountDisplayLabel,bd as resolveAggregateStatus,Pa as resolveBrandFromModelOrPlatform,ka as resolveGroupKey,bn as resolveHostUI,Jd as resolveLocalTimezone,uu as resolveModelApiOverride,Ld as resolveModelCostPerMillionUsd,qd as resolveModelQualityInfo,jd as resolveModelRowStatus,du as resolvePiApiAndBaseUrl,Ci as resolvePreviousUsagePeriodRange,ws as resolveQualityProbeEndpoint,$n as resolveShortGroupLabel,oo as resolveUsagePeriodRange,wo as runBatchQualityBench,dr as runModelQualityProbe,cn as runWithConcurrencyLimit,at as sanitizeDisplayModelName,Td as sanitizeModelsFilterState,cd as savePersistedFilters,is as saveVipLadderToControlPlane,ho as saveVipPolicy,Vl as scanLiveAgentErrors,Yo as scoreModelForTier,xr as seedCachedDailyUsageCurve,yo as selectBestModelByTier,yu as selectTopGooseModelsByGroup,qi as setActiveAccountGroups,Ao as setActiveCatalogSnapshot,Ho as setModelAccessMode,$d as setModelsMetricsCacheEntry,$t as shouldUseMcp,ss as sliceDecisionContext,_r as slugifyGroupSegment,Hs as syncAccountGroupKeysViaMcp,Ni as toggleUsageTrendMetric,Jo as toggleVipAgent,ms as unwrapApiEnvelope,Jr as wrapHostContextForChannelMonitor,Br as writeCachedOverviewSnapshot,nn as writePrivateSessionData};
