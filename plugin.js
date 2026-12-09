const ku="127.0.0.1",wu=`http://${ku}:4199`,_u="~/.buzz/.scratch/router-telemetry.jsonl";function Pt(a){if(!a)return null;try{return JSON.parse(a)}catch{return null}}async function St(a,e){var t;if(!((t=a?.host)!=null&&t.spawn))throw new Error("ctx.host.spawn indispon\xEDvel neste runtime.");const o=["import os, sys, subprocess","script = os.path.expanduser('~/.buzz/REPOS/nexusmind-buzz-plugin/scripts/local_router.py')",`cmd = [sys.executable, script] + ${JSON.stringify(e)}`,"res = subprocess.run(cmd, capture_output=True, text=True)","print(res.stdout or res.stderr)","sys.exit(res.returncode)"].join(`
`);let n="";const r=await a.host.spawn("python",{args:[o],onStdout:i=>{n+=i}});return{code:Number(await r.exited),stdout:n.trim()}}async function Ko(a){try{const{stdout:e}=await St(a,["--health-json"]),t=Pt(e),o=t?.body;return t!=null&&t.ok&&t?.status===200&&o!=null&&o.ok?{online:!0,service:o.service,version:o.version||"2.0",pid:o.pid,uptime_sec:o.uptime_sec,stats:o.stats,open_circuits:o.open_circuits||{},open_provider_circuits:o.open_provider_circuits||{},vip_sticky_policy:o.vip_sticky_policy,discovery_report:o.discovery_report||null,manualTierGroups:Array.isArray(o.manualTierGroups)?o.manualTierGroups:[],tierFallbackGroups:o.tierFallbackGroups||{}}:{online:!1,open_circuits:{},open_provider_circuits:{},tierFallbackGroups:{},error:t?.error||"Roteador local offline na porta 4199"}}catch(e){return{online:!1,open_circuits:{},open_provider_circuits:{},tierFallbackGroups:{},error:e?.message||"Roteador local offline na porta 4199"}}}async function po(a){var e;try{const{stdout:t}=await St(a,["--metrics-json"]),o=Pt(t),n=o?.body;if(o!=null&&o.ok&&o?.status===200&&n!=null&&n.ok)return{online:!0,window_size:Number(n.window_size||0),ok_count:Number(n.ok_count||0),failed_count:Number(n.failed_count||0),success_rate_pct:Number(n.success_rate_pct??100),hops_recovered:Number(n.hops_recovered||0),p50_latency_ms:Number(n.p50_latency_ms||0),by_tier:n.by_tier||{},by_model:n.by_model||{},absorbed_errors:n.absorbed_errors||{},open_circuits:n.open_circuits||{},open_provider_circuits:n.open_provider_circuits||{},recent_events:Array.isArray(n.recent_events)?n.recent_events:[]}}catch{}if(typeof((e=a?.host)==null?void 0:e.readFile)=="function")for(const t of[_u,"/Users/heltonfraga/.buzz/.scratch/router-telemetry.jsonl"])try{const o=await a.host.readFile(t);if(!o)continue;const n=(typeof o=="string"?o:new TextDecoder().decode(o)).split(`
`).filter(u=>u.trim().length>0).slice(-300),r=[];for(const u of n){const g=Pt(u);g&&r.push(g)}const i=r.filter(u=>Number(u.status)===200).length,l=r.filter(u=>Number(u.status)===200&&Number(u.hop)>0).length,d=r.map(u=>Number(u.latency_ms||0)).filter(u=>u>0).sort((u,g)=>u-g),s=d.length>0?d[Math.floor(d.length/2)]:0,c={},m={},p={};for(const u of r){const g=String(u.requested_model||"unknown");if(c[g]=(c[g]||0)+1,u.actual_model){const y=`${u.actual_model} (${u.provider||"nexusmind"})`;m[y]=(m[y]||0)+1}for(const y of u.failed_attempts||[]){const v=`${y.model} HTTP ${y.status}`;p[v]=(p[v]||0)+1}}return{online:!1,window_size:r.length,ok_count:i,failed_count:r.length-i,success_rate_pct:r.length>0?Math.round(i/r.length*1e4)/100:100,hops_recovered:l,p50_latency_ms:s,by_tier:c,by_model:m,absorbed_errors:p,open_circuits:{},open_provider_circuits:{},recent_events:r.slice(-20).reverse()}}catch{}return{online:!1,window_size:0,ok_count:0,failed_count:0,success_rate_pct:100,hops_recovered:0,p50_latency_ms:0,by_tier:{},by_model:{},absorbed_errors:{},open_circuits:{},open_provider_circuits:{},recent_events:[]}}async function Ei(a){try{const{stdout:e}=await St(a,["--reset-circuits"]),t=Pt(e),o=t?.body;return t!=null&&t.ok&&t?.status===200&&o!=null&&o.ok?{ok:!0,message:`Circuitos limpos: ${o.models_cleared??0} modelo(s) e ${o.providers_cleared??0} provedor(es).`}:{ok:!1,message:t?.error||"Falha ao limpar circuitos."}}catch(e){return{ok:!1,message:e?.message||"Roteador local n\xE3o respondeu."}}}async function Su(a){try{const{code:e}=await St(a,["--start-daemon"]);if(e!==0)return{ok:!1,message:`Falha ao iniciar roteador (exit ${e}).`};await new Promise(o=>setTimeout(o,900));const t=await Ko(a);return t.online?{ok:!0,message:`Roteador Local v${t.version||"2.0"} ativo na porta 4199 (PID ${t.pid||"-"}).`}:{ok:!1,message:"Processo disparado, mas /health ainda n\xE3o respondeu. Verifique ~/.buzz/.scratch/local-router.log."}}catch(e){return{ok:!1,message:`Erro ao iniciar roteador: ${e?.message||String(e)}`}}}async function Cu(a){try{const{code:e}=await St(a,["--stop-daemon"]);return e===0?{ok:!0,message:"Roteador local parado."}:{ok:!1,message:`Falha ao parar roteador (exit ${e}).`}}catch(e){return{ok:!1,message:`Erro ao parar roteador: ${e?.message||String(e)}`}}}async function Pi(a){try{const{code:e,stdout:t}=await St(a,["--register-provider"]);return e===0?{ok:!0,message:"Provedor nexusmind_router registrado no Goose e no Pi."}:{ok:!1,message:`Falha ao registrar provedor (exit ${e}): ${t.slice(0,140)}`}}catch(e){return{ok:!1,message:`Erro ao registrar provedor: ${e?.message||String(e)}`}}}async function Nu(a,e={}){try{const t=["--discover-and-eval","--max-models",String(e.maxModels??80)];e.force&&t.push("--force");const{code:o,stdout:n}=await St(a,t),r=Pt(n);return o===0&&r!=null&&r.ok?{ok:!0,report:r,message:`Descoberta 4 APIs conclu\xEDda: ${r.totalCatalog4Apis??0} modelos no cat\xE1logo, ${r.activeCandidates??0} ativos, ${r.approvedCount??0} aprovados (${r.autoApprovedCount??0} Auto \xB7 ${r.vipApprovedCount??0} VIP).`}:{ok:!1,message:`Falha na descoberta/eval (exit ${o}): ${n.slice(0,140)}`}}catch(t){return{ok:!1,message:`Erro ao descobrir/testar modelos: ${t?.message||String(t)}`}}}async function Mu(a){try{const{code:e,stdout:t}=await St(a,["--install-launchagent"]),o=Pt(t);return e===0&&o!=null&&o.ok?{ok:!0,message:o.loaded?`LaunchAgent instalado e ativo (${o.label}). Sobrevive a rein\xEDcios do Mac.`:`Plist gravado em ${o.plist_path}. Execute launchctl bootstrap se necess\xE1rio.`}:{ok:!1,message:`Falha ao instalar LaunchAgent (exit ${e}).`}}catch(e){return{ok:!1,message:`Erro ao instalar LaunchAgent: ${e?.message||String(e)}`}}}async function Ui(a,e){const t=Date.now();try{const{stdout:o}=await St(a,["--probe-tier",e]),n=Pt(o),r=n?.headers||{};return{tier:e,ok:!!(n!=null&&n.ok&&n?.status===200),status:Number(n?.status||0),actualModel:r["x-nexusmind-actual-model"]||null,provider:r["x-nexusmind-provider"]||null,hop:Number(r["x-nexusmind-fallback-hop"]||0),latencyMs:Number(n?.latency_ms||Date.now()-t),error:n!=null&&n.ok?void 0:String(n?.error||`HTTP ${n?.status||"ERR"}`).slice(0,140)}}catch(o){return{tier:e,ok:!1,status:0,actualModel:null,provider:null,hop:0,latencyMs:Date.now()-t,error:o?.message||"Falha de comunica\xE7\xE3o com roteador local"}}}async function Au(a,e){const t=Date.now(),{stdout:o}=await St(a,["--probe-quality-tier",e]),n=Pt(o);return!n||typeof n!="object"?{ok:!1,status:0,body:null,headers:{},latencyMs:Date.now()-t,error:o?o.slice(0,180):"Resposta inv\xE1lida do roteador local"}:{ok:!!(n.ok&&Number(n.status)>=200&&Number(n.status)<300),status:Number(n.status||0),body:n.body,headers:n.headers||{},latencyMs:Number(n.latency_ms||Date.now()-t),error:n.error?String(n.error):void 0}}async function Di(a,e,t){try{const{code:o,stdout:n}=await St(a,["--set-tier-ladder",e,JSON.stringify(t)]),r=Pt(n);return o===0&&r!=null&&r.ok?{ok:!0,message:`Escada manual salva para ${e} (${t.length} modelo${t.length===1?"":"s"}). Roteador atualizado ao vivo.`}:{ok:!1,message:r?.error||`Falha ao salvar escada (exit ${o}): ${n.slice(0,140)}`}}catch(o){return{ok:!1,message:`Erro ao salvar escada manual: ${o?.message||String(o)}`}}}async function Iu(a,e){try{const{code:t,stdout:o}=await St(a,["--clear-tier-ladder",e]),n=Pt(o);return t===0&&n!=null&&n.ok?{ok:!0,message:`Tier ${e} restaurado para ordena\xE7\xE3o autom\xE1tica.`}:{ok:!1,message:n?.error||`Falha ao restaurar tier (exit ${t}).`}}catch(t){return{ok:!1,message:`Erro ao restaurar tier: ${t?.message||String(t)}`}}}async function zu(a,e,t){try{const{code:o,stdout:n}=await St(a,["--qualify-model",e,t]),r=Pt(n);return o===0&&r!=null&&r.ok?{ok:!0,model:String(r.model||e),provider:String(r.provider||t),online:!!r.online,toolCallOk:!!r.toolCallOk,schemaFidelity:Number(r.schemaFidelity||0),evalApproved:!!r.evalApproved,evalScore:Number(r.evalScore||0),tierScores:r.tierScores||{},latencyMs:typeof r.latencyMs=="number"?r.latencyMs:null,policyState:r.policyState,qualifiedTiers:Array.isArray(r.qualifiedTiers)?r.qualifiedTiers:[],error:r.error||null,testedAt:r.testedAt}:{ok:!1,model:e,provider:t,online:!1,toolCallOk:!1,schemaFidelity:0,evalApproved:!1,evalScore:0,latencyMs:null,qualifiedTiers:[],error:r?.error||`Falha na qualifica\xE7\xE3o (exit ${o}): ${n.slice(0,120)}`}}catch(o){return{ok:!1,model:e,provider:t,online:!1,toolCallOk:!1,schemaFidelity:0,evalApproved:!1,evalScore:0,latencyMs:null,qualifiedTiers:[],error:o?.message||"Erro ao executar teste de qualifica\xE7\xE3o"}}}const Ri={"tier/vip-iris":"group/vip-iris","tier/diretoria":"group/vip-leadership"},qi=["~/.buzz/.scratch/model-control-plane.json","/Users/heltonfraga/.buzz/.scratch/model-control-plane.json"],Bi="nexusmind_vip_policy_v1",$u="/Users/heltonfraga/.buzz/.scratch/nexusmind-routing-policy.json",qn=["gpt-6.1-terra","claude-sonnet-4-6","claude-sonnet-5-5","claude-opus-4-6","claude-opus-4-6-thinking","claude-opus-5-5"],Wo=["OrgFy Iris","OrgFy Bento","Conselho *"],Bn=["claude-sonnet-4-6","claude-sonnet-5-5","claude-opus-4-6","gpt-6.1-terra"],jn={version:1,vipModels:[...qn],blockedModels:[],vipAgentPatterns:[...Wo],vipFallbackChain:[...Bn],autoProtectAnthropic:!0,explicitAutoOverrides:[]};function Ct(a){return String(a||"").trim().toLowerCase()}function ut(a){const e=new Set,t=[];for(const o of a){const n=String(o||"").trim();if(!n)continue;const r=n.toLowerCase();e.has(r)||(e.add(r),t.push(n))}return t}function Tu(a,e){const t=Ct(a);return t?e==="nexusmind_anthropic"?!0:t==="gpt-6.1-terra"||t.startsWith("claude-opus")||t.startsWith("claude-sonnet-5")||t==="claude-sonnet-4-6"||t.startsWith("gpt-6")||t.startsWith("gpt-5"):!1}function sa(){var a,e,t,o;try{const n=(e=(a=globalThis?.localStorage)==null?void 0:a.getItem)==null?void 0:e.call(a,Bi);if(!n){const i=[];try{const l=(o=(t=globalThis?.localStorage)==null?void 0:t.getItem)==null?void 0:o.call(t,"nexusmind_routing_policy");if(l){const d=JSON.parse(l);Array.isArray(d?.autoAssignBlocked)&&i.push(...d.autoAssignBlocked.map(String))}}catch{}return{...jn,blockedModels:ut(i)}}const r=JSON.parse(n);return{version:1,vipModels:Array.isArray(r?.vipModels)?ut(r.vipModels):[...qn],blockedModels:Array.isArray(r?.blockedModels)?ut(r.blockedModels):[],vipAgentPatterns:Array.isArray(r?.vipAgentPatterns)&&r.vipAgentPatterns.length>0?ut([...r.vipAgentPatterns,"OrgFy Bento"]):[...Wo],vipFallbackChain:Array.isArray(r?.vipFallbackChain)&&r.vipFallbackChain.length>0?ut(r.vipFallbackChain):[...Bn],autoProtectAnthropic:r?.autoProtectAnthropic!==!1,explicitAutoOverrides:Array.isArray(r?.explicitAutoOverrides)?ut(r.explicitAutoOverrides):[]}}catch{return{...jn}}}async function mo(a,e,t){var o,n,r,i;const l={version:1,vipModels:ut(e.vipModels||[]),blockedModels:ut(e.blockedModels||[]),vipAgentPatterns:ut(e.vipAgentPatterns||Wo),vipFallbackChain:ut(e.vipFallbackChain||Bn),autoProtectAnthropic:e.autoProtectAnthropic!==!1,explicitAutoOverrides:ut(e.explicitAutoOverrides||[])};let d=Array.isArray(t)?ut(t):[];if(!Array.isArray(t))try{const u=(n=(o=globalThis?.localStorage)==null?void 0:o.getItem)==null?void 0:n.call(o,"nexusmind_disabled_models");if(u){const g=JSON.parse(u);Array.isArray(g)&&(d=ut(g.map(String)))}}catch{}try{(i=(r=globalThis?.localStorage)==null?void 0:r.setItem)==null||i.call(r,Bi,JSON.stringify(l))}catch{}const s={updatedAt:new Date().toISOString(),vipModels:l.vipModels,blockedModels:ut([...l.blockedModels,...d]),disabledModels:d,vipPolicy:l},c=JSON.stringify(s,null,2)+`
`,m=a?.host;let p=!1;if(typeof m?.writeFile=="function")try{await m.writeFile($u,c),p=!0}catch{}if(!p&&typeof m?.spawn=="function")try{const u=["import os","path = os.path.expanduser('~/.buzz/.scratch/nexusmind-routing-policy.json')","os.makedirs(os.path.dirname(path), exist_ok=True)",`data = ${JSON.stringify(c)}`,"tmp = path + '.tmp'","with open(tmp, 'w', encoding='utf-8') as f: f.write(data)","os.replace(tmp, path)"].join(`
`);await(await m.spawn("python",{args:[u]})).exited}catch{}}function la(a,e=jn){const t=Ct(a);if(!t)return!1;for(const o of e.vipAgentPatterns||Wo){const n=Ct(o);if(n){if(n.endsWith("*")){const r=n.slice(0,-1).trim();if(r&&(t.startsWith(r)||t.includes(r)))return!0}else if(t===n||t.includes(n))return!0}}return!1}function Da(a,e,t,o){const n=Ct(a);return!n||(o||[]).some(r=>Ct(r)===n)||(t.blockedModels||[]).some(r=>Ct(r)===n)?"blocked":(t.explicitAutoOverrides||[]).some(r=>Ct(r)===n)?"auto":(t.vipModels||[]).some(r=>Ct(r)===n)||t.autoProtectAnthropic&&e==="nexusmind_anthropic"?"vip":"auto"}function Go(a,e,t){const o=Ct(e),n=d=>(d||[]).filter(s=>Ct(s)!==o),r=n(a.vipModels),i=n(a.blockedModels),l=n(a.explicitAutoOverrides);return t==="vip"?r.push(e):t==="blocked"?i.push(e):l.push(e),{...a,vipModels:ut(r),blockedModels:ut(i),explicitAutoOverrides:ut(l)}}function Kn(a,e){let t={...a,autoProtectAnthropic:!0,vipModels:ut([...a.vipModels,...qn])};for(const o of e||[])Tu(o.id,o.primaryGroup)&&(t=Go(t,o.id,"vip"));return t}function Vo(a,e){const t=String(e||"").trim();if(!t)return a;const o=Ct(t);return(a.vipAgentPatterns||[]).some(n=>Ct(n)===o)?{...a,vipAgentPatterns:a.vipAgentPatterns.filter(n=>Ct(n)!==o)}:{...a,vipAgentPatterns:ut([...a.vipAgentPatterns,t])}}function Ho(a){if(!Array.isArray(a))return[];const e=new Set,t=[];for(const o of a){if(!o||typeof o!="object")continue;const n=String(o.model||"").trim(),r=String(o.provider||"").trim()||"nexusmind_openai";if(!n)continue;const i=`${n.toLowerCase()}::${r.toLowerCase()}`;e.has(i)||(e.add(i),t.push({model:n,provider:r,...typeof o.score=="number"?{score:o.score}:{},...typeof o.manual=="boolean"?{manual:o.manual}:{}}))}return t}function ji(a){const e=(a&&typeof a=="object"?a.tierFallbackGroups:null)||{};return{"tier/vip-iris":Ho(e["group/vip-iris"]),"tier/diretoria":Ho(e["group/vip-leadership"]),manualTierGroups:Array.isArray(a?.manualTierGroups)?a.manualTierGroups.map(String):[],updatedAt:typeof a?.updatedAt=="string"?a.updatedAt:void 0}}function Ki(a,e,t){const o=a&&typeof a=="object"?{...a}:{},n=o.tierFallbackGroups&&typeof o.tierFallbackGroups=="object"?{...o.tierFallbackGroups}:{},r=Ho(t).map(l=>({...l,manual:!0}));n[e]=r;const i=new Set(Array.isArray(o.manualTierGroups)?o.manualTierGroups.map(String):[]);return i.add(e),{...o,updatedAt:new Date().toISOString(),manualTierGroups:Array.from(i),tierFallbackGroups:n}}function Wi(a,e){const t=String(a||"").split(/[,\n]+/).map(r=>r.trim()).filter(Boolean),o=new Set,n=[];for(const r of t){let i=r,l="";const d=r.match(/^(.+?)\s*\(([^)]+)\)\s*$/);if(d)i=d[1].trim(),l=d[2].trim();else if(r.includes("@")&&!r.startsWith("@")){const[c,m]=r.split("@",2);i=c.trim(),l=m.trim()}if(!i)continue;l||(l=String(e(i)||"nexusmind_openai").trim()),l.startsWith("nexusmind_")||(l=`nexusmind_${l}`);const s=i.toLowerCase();o.has(s)||(o.add(s),n.push({model:i,provider:l,manual:!0}))}return n}async function Gi(a){const e=a?.host;if(typeof e?.readFile=="function")for(const t of qi)try{const o=await e.readFile(t);if(!o)continue;const n=typeof o=="string"?o:new TextDecoder().decode(o),r=JSON.parse(n);if(r&&typeof r=="object")return r}catch{}if(typeof e?.spawn=="function")try{const t=["import os","p = os.path.expanduser('~/.buzz/.scratch/model-control-plane.json')","print(open(p, 'r', encoding='utf-8').read()) if os.path.exists(p) else print('')"].join(`
`);let o="";await(await e.spawn("python",{args:[t],onStdout:r=>{o+=r}})).exited;const n=o.trim();if(n){const r=JSON.parse(n);if(r&&typeof r=="object")return r}}catch{}return null}async function Vi(a){const e=await Gi(a);return e?ji(e):null}async function Hi(a,e,t){const o=Ri[e],n=Ho(t).map(i=>({model:i.model,provider:i.provider}));if(n.length===0)return{ok:!1,message:`Informe ao menos 1 modelo para ${e}.`,groupKey:o};const r=a?.host;if(typeof r?.spawn=="function"){const i=await Di(a,o,n);return{ok:i.ok,message:i.message,groupKey:o}}if(typeof r?.writeFile=="function")try{const i=await Gi(a)||{},l=Ki(i,o,n);return await r.writeFile(qi[1],JSON.stringify(l,null,2)+`
`),{ok:!0,message:`Escada ${e} (${o}) gravada em model-control-plane.json (${n.length} modelos).`,groupKey:o}}catch(i){return{ok:!1,message:`Erro ao gravar model-control-plane.json: ${i?.message||i}`,groupKey:o}}return{ok:!1,message:"Host indispon\xEDvel para gravar model-control-plane.json.",groupKey:o}}const Qo=48e3;function Qi(a,e=Qo){const t=String(a??""),o=Math.max(256,Math.floor(Number(e)||Qo));if(t.length<=o)return t;const n=p=>`

[... ${p} caracteres centrais omitidos para respeitar o limite de ${o} chars ...]

`,r=n(t.length),i=Math.max(64,o-r.length),l=Math.floor(i*.4),d=i-l,s=Math.max(0,t.length-l-d),c=n(s),m=t.slice(0,l)+c+t.slice(t.length-d);return m.length<=o?m:m.slice(0,o)}function Wt(a){const e=String(a||"").trim().toLowerCase();return e.includes(":free")||e.includes("-free")||e.includes("/free")||e.endsWith("free")||e.startsWith("pol/")||e.startsWith("pollinations/")}function ft(a){const e=String(a||"").trim().toLowerCase();return e?e==="haiku"||e==="flash"||e==="nex-n2-pro"||e==="grok-4.5"||e==="grok-4.5-latest"||e.startsWith("pol/")||e.startsWith("pollinations/")||e.includes("pol/community/")||e.includes("pollinations/community/")||e.includes("gemini-3.8-flash-medium")||e.includes("gemini-4-hydrogen-medium")||e.includes("mistral-large-4-1t-a52b")||e.includes("gemini-3-pro-low")||e.includes("gemini-3-pro-high")||e.includes("claude-sonnet-5-5")||e.includes("claude-opus-5-5")||e.includes("minimax-m3.1-flash")||e.startsWith("auto/")||e.includes("tab_flash")||e.includes("tab_jump")||e.includes("autocomplete")||e.includes("fim-")||e.includes("embedding")||e.includes("rerank")||e.includes("whisper")||e.includes("tts")||e.includes("imagen")||e.includes("-image")||e.includes("dall-e")||e.includes("moderation")||e.includes("safety-guard")||e.endsWith(":batch"):!0}function Xo(a,e){const t=String(a||"").toLowerCase();let o=55,n=50;return/(opus|gpt-5|gpt-6|claude-sonnet-5|claude-opus-5|gemini-3\.?5?-pro|gemini-2\.5-pro|grok-4\.5)/.test(t)?o=92:/(claude-sonnet-4-6|sonnet|deepseek-r1|deepseek-v3|qwen3-coder|mistral-large|grok-4|codestral)/.test(t)?o=84:/(gemini-3\.8-flash|gemini-2\.5-flash|haiku|flash|devstral|nemotron|kimi)/.test(t)?o=74:/(mini|lite|nano|8b|7b|3b)/.test(t)&&(o=58),e==="decision"||e==="tier1_fast"?/(flash|haiku|mini|fast|lite|gemma|devstral)/.test(t)?n=95:/(sonnet|mistral-large)/.test(t)?n=70:/(opus|thinking|r1)/.test(t)&&(n=35):e==="tier2_balanced"?/(claude-sonnet-4-6|sonnet|mistral-large|gemini-3\.8-flash-medium|grok-4|qwen3-coder)/.test(t)?n=95:/(pro|opus|flash)/.test(t)&&(n=75):e==="tier3_frontier"?/(opus|gpt-5|gpt-6|claude-sonnet-5|gemini-3\.?5?-pro|grok-4\.5)/.test(t)?n=98:/(sonnet-4-6|thinking|reasoning|mistral-large)/.test(t)?n=82:/(nano|tiny|mini|lite)/.test(t)&&(n=25):e==="reasoning"&&(/(thinking|reasoning|r1|opus-4-6|opus-5|o3|gpt-5)/.test(t)?n=98:/(sonnet|pro|grok-4)/.test(t)&&(n=75)),{capability:o,tierMatch:n}}function Fu(){var a,e;try{const t=(e=(a=globalThis?.localStorage)==null?void 0:a.getItem)==null?void 0:e.call(a,"nexusmind_disabled_models");if(!t)return new Set;const o=JSON.parse(t);return Array.isArray(o)?new Set(o.map(n=>String(n))):new Set}catch{return new Set}}async function Xi(a,e,t){const o=a?.host;if(typeof o?.request!="function")return{online:!1,latencyMs:null,error:"ctx.host.request indispon\xEDvel"};const n=t.platformKey==="anthropic"||t.id==="nexusmind_anthropic",r=n?"https://api.nexusmind.digital/v1/messages":"https://api.nexusmind.digital/v1/chat/completions",i=n?{"x-api-key":t.defaultKey,Authorization:`Bearer ${t.defaultKey}`,"anthropic-version":"2023-06-01","Content-Type":"application/json","User-Agent":"BuzzDesktop/NexusMindRouter"}:{Authorization:`Bearer ${t.defaultKey}`,"Content-Type":"application/json","User-Agent":"BuzzDesktop/NexusMindRouter"},l=Date.now();try{const d=n?{model:e,messages:[{role:"user",content:"ok"}],max_tokens:16,tools:[{name:"ping",description:"healthcheck",input_schema:{type:"object",properties:{}}}]}:{model:e,messages:[{role:"user",content:"ok"}],max_tokens:5,tools:[{type:"function",function:{name:"ping",description:"healthcheck",parameters:{type:"object",properties:{}}}}]},s=await o.request({url:r,method:"POST",headers:i,body:JSON.stringify(d),timeoutMs:9e3}),c=Date.now()-l;return s?.status>=200&&s?.status<300?{online:!0,latencyMs:c}:{online:!1,latencyMs:c,error:`HTTP ${s?.status??"err"}`}}catch(d){return{online:!1,latencyMs:Date.now()-l,error:String(d?.message||d).slice(0,100)}}}async function go(a,e,t={}){var o,n;const r=t.tier||"tier2_balanced";let i={};try{const h=(n=(o=globalThis?.localStorage)==null?void 0:o.getItem)==null?void 0:n.call(o,"nexusmind_routing_policy");h&&(i=JSON.parse(h)||{})}catch{}const l=!!t.is_vip,d=l?!1:t.prefer_free!==void 0?!!t.prefer_free:!!i.forceFree,s=l?!0:t.avoid_free!==!1&&!d,c=Math.max(1,Math.min(8,Number(t.max_probes||5))),m=Fu(),p=new Set((i.autoAssignBlocked||[]).map(h=>String(h||"").trim().toLowerCase()).filter(Boolean)),u=new Set([...(t.exclude_models||[]).map(h=>String(h||"").trim().toLowerCase()).filter(Boolean),...p]),g=a?.host,y=new Map;if(typeof g?.request=="function"&&await Promise.all(Object.values(e).filter(h=>!!h.defaultKey).map(async h=>{try{const N=await g.request({url:"https://api.nexusmind.digital/v1/models",method:"GET",headers:{Authorization:`Bearer ${h.defaultKey}`,"User-Agent":"BuzzDesktop/NexusMindRouter"},timeoutMs:8e3});if(N?.status>=200&&N?.status<300&&N!=null&&N.body){const b=JSON.parse(N.body);for(const w of Array.isArray(b?.data)?b.data:[]){const _=String(w?.id||"").trim();!_||ft(_)||m.has(_)||u.has(_.toLowerCase())||y.has(_)||y.set(_,{id:_,group:h})}}}catch{}})),y.size===0)for(const h of Object.values(e))!m.has(h.defaultModel)&&!u.has(h.defaultModel.toLowerCase())&&y.set(h.defaultModel,{id:h.defaultModel,group:h});let v=Array.from(y.values());if(d){const h=v.filter(N=>Wt(N.id));h.length>0&&(v=h)}else if(s){const h=v.filter(N=>!Wt(N.id));h.length>0&&(v=h)}const f=v.map(h=>{const{capability:N,tierMatch:b}=Xo(h.id,r),w=b*.65+N*.35;return{...h,capability:N,tierMatch:b,preScore:w}}).sort((h,N)=>N.preScore-h.preScore).slice(0,c),x=await Promise.all(f.map(async h=>{const N=await Xi(a,h.id,h.group),b=r==="decision"||r==="tier1_fast"?8:3.5,w=N.latencyMs!==null?Math.min(35,N.latencyMs/1e3*b):35,_=N.online?Number((h.preScore-w).toFixed(2)):-1;return{model:h.id,group:h.group.id,platform:h.group.platformKey,tierMatch:h.tierMatch,capabilityScore:h.capability,latencyMs:N.latencyMs,combinedScore:_,online:N.online,isFree:Wt(h.id),error:N.error}}));x.sort((h,N)=>h.online!==N.online?h.online?-1:1:N.combinedScore!==h.combinedScore?N.combinedScore-h.combinedScore:(h.latencyMs??999999)-(N.latencyMs??999999));const C=x.find(h=>h.online)||null;return{ok:!!C,tier:r,selectedModel:C?.model||null,selectedGroup:C?.group||null,selectedPlatform:C?.platform||null,selectedLatencyMs:C?.latencyMs??null,selectedScore:C?.combinedScore??null,candidatesTested:x.length,ranking:x,message:C?`Melhor modelo para '${r}': ${C.model} (${C.group}, ${C.latencyMs}ms, score ${C.combinedScore}).`:`Nenhum dos ${x.length} modelos testados respondeu HTTP 200 para '${r}'.`}}async function Ji(a,e,t){var o,n,r;const i=t.is_vip??la(t.agente,sa()),l=await go(a,e,{...t,is_vip:i});if(!l.ok||!l.selectedModel)return{...l,applied:!1,agentKey:null,previousModel:null};const d=a?.agents,s=((o=d?.snapshot)==null?void 0:o.call(d))||{},c=[...s.running||[],...s.agents||[]],m=String(t.agente||"").trim().toLowerCase(),p=c.find(y=>String(y?.key||"").toLowerCase()===m||String(y?.name||"").toLowerCase()===m||String(y?.name||"").toLowerCase().includes(m));if(!p||typeof d?.save!="function")return{...l,applied:!1,agentKey:p?.key||null,previousModel:((n=p?.config)==null?void 0:n.model)||null,message:`${l.message} (Agente '${t.agente}' n\xE3o encontrado ou ctx.agents.save indispon\xEDvel).`};const u=((r=p?.config)==null?void 0:r.model)||null,g={...p.config&&typeof p.config=="object"?p.config:{},model:l.selectedModel,provider:l.selectedGroup||"nexusmind_antigravity"};return await d.save(p.key,{config:g}),{...l,applied:!0,agentKey:p.key,previousModel:u,message:`Agente '${p.name||p.key}' atualizado de '${u||"padr\xE3o"}' para '${l.selectedModel}' (${l.selectedGroup}, ${l.selectedLatencyMs}ms).`}}const Yi="nexusmind_decisions_config_v1",Lu="/Users/heltonfraga/.buzz/.scratch/nexusmind-decisions-config.json";function Wn(a){var e,t;const o={primaryModel:"claude-sonnet-4-6",fallbackModels:["claude-sonnet-5-5","gemini-2.5-flash","gemini-3.8-flash-medium"],autoRankFallback:!0};try{const n=(t=(e=globalThis?.localStorage)==null?void 0:e.getItem)==null?void 0:t.call(e,Yi);if(!n)return o;const r=JSON.parse(n),i=String(r?.primaryModel||"").trim(),l=i&&!ft(i)?i:o.primaryModel,d=Array.isArray(r?.fallbackModels)?r.fallbackModels.map(m=>String(m||"").trim()).filter(m=>!!m&&!ft(m)&&m!=="gpt-6.1-terra"&&m!=="grok-4.1-fast"):[],s=d.length>0?d:o.fallbackModels,c=r?.autoRankFallback!==!1;return{primaryModel:l,fallbackModels:s,autoRankFallback:c}}catch{return o}}function Ou(a,e){var t,o;try{(o=(t=globalThis?.localStorage)==null?void 0:t.setItem)==null||o.call(t,Yi,JSON.stringify(e))}catch{}try{const n=a?.host;typeof n?.writeFile=="function"&&n.writeFile(Lu,JSON.stringify(e,null,2))}catch{}}function Zi(a,e,t){const o=String(a||"").toLowerCase(),n=Object.values(e),r=i=>n.find(l=>l.platformKey===i&&l.defaultKey)||n.find(l=>l.platformKey===i);if(o.includes("grok")){const i=e.nexusmind_grok||r("grok");if(i)return i}if(o.includes("claude")){const i=e.nexusmind_anthropic||r("anthropic");if(i)return i}if(o.includes("antigravity")||o.includes("thinking")||o.includes("-high")||o.includes("-medium")||o.includes("-low")){const i=e.nexusmind_antigravity||r("antigravity");if(i)return i}if(o.includes("gemini")){const i=e.nexusmind_gemini||r("gemini")||e.nexusmind_antigravity||r("antigravity");if(i)return i}return e.nexusmind_openai?e.nexusmind_openai:n.find(i=>!!i.defaultKey)||t}function Eu(a){var e,t,o,n;const r=new Set;for(const i of Object.values(a))i!=null&&i.defaultModel&&!ft(i.defaultModel)&&r.add(i.defaultModel);for(const i of["gemini-2.5-flash","gemini-3.8-flash-medium","claude-sonnet-4-6","claude-sonnet-5-5"])r.add(i);try{const i=(t=(e=globalThis?.localStorage)==null?void 0:e.getItem)==null?void 0:t.call(e,"nexusmind_model_ranking");if(i){const l=JSON.parse(i);for(const d of Array.isArray(l?.models)?l.models:[])d!=null&&d.model&&!ft(d.model)&&d?.online!==!1&&!(d!=null&&d.isDisabled)&&!Wt(d.model)&&r.add(String(d.model))}}catch{}try{const i=(n=(o=globalThis?.localStorage)==null?void 0:o.getItem)==null?void 0:n.call(o,"nexusmind_cached_models");if(i){const l=JSON.parse(i);for(const d of Array.isArray(l)?l:[])d!=null&&d.id&&!ft(d.id)&&!Wt(d.id)&&r.add(String(d.id))}}catch{}return Array.from(r)}function Pu(){var a,e;try{const t=(e=(a=globalThis?.localStorage)==null?void 0:a.getItem)==null?void 0:e.call(a,"nexusmind_model_ranking");if(!t)return[];const o=JSON.parse(t);return Array.isArray(o?.models)?o.models.filter(n=>n?.model&&n?.online!==!1&&!(n!=null&&n.isDisabled)&&!Wt(n.model)).slice(0,6).map(n=>String(n.model)):[]}catch{return[]}}function es(a,e){const t=e.nexusmind_antigravity||Object.values(e)[0],o=t?.defaultModel||"gemini-3.8-flash-medium",n=new Set,r=()=>{for(const d of Array.from(n))try{d()}catch{}},i=a?.react,l=i!=null&&i.createElement?function(){const d=i.createElement,[s,c]=i.useState(()=>Wn()),[m,p]=i.useState(()=>Wn().fallbackModels.join(", ")),[u,g]=i.useState(""),[y,v]=i.useState({busy:!1,text:""}),f=i.useMemo(()=>Eu(e),[]),x=(w,_)=>{c(w),p(w.fallbackModels.join(", ")),Ou(a,w),r(),g(_)},C=()=>{const w=String(s.primaryModel||"").trim()||o,_=m.split(/[,\n]+/).map(A=>A.trim()).filter(A=>!!A&&A.toLowerCase()!==w.toLowerCase());x({primaryModel:w,fallbackModels:Array.from(new Set(_)),autoRankFallback:s.autoRankFallback},`Salvo: ${w} (+ ${_.length} fallback${_.length===1?"":"s"})`)},h=async()=>{v({busy:!0,text:"Testando modelos mais r\xE1pidos no NexusMind..."});try{const w=await go(a,e,{tier:"decision",max_probes:5});if(w.ok&&w.selectedModel){const _=w.ranking.filter($=>$.online&&$.model!==w.selectedModel).map($=>$.model),A=Array.from(new Set([..._,...s.fallbackModels])).filter($=>$!==w.selectedModel);x({primaryModel:w.selectedModel,fallbackModels:A.slice(0,5),autoRankFallback:!0},`Auto-selecionado: ${w.selectedModel} (${w.selectedLatencyMs}ms)`),v({busy:!1,ok:!0,text:`Online: ${w.selectedModel} (${w.selectedLatencyMs}ms)`})}else v({busy:!1,ok:!1,text:w.message})}catch(w){v({busy:!1,ok:!1,text:`Erro ao testar: ${w?.message||w}`})}},N=async()=>{const w=String(s.primaryModel||"").trim()||o,_=Zi(w,e,t);v({busy:!0,text:`Pingando ${w} via ${_.id}...`});const A=await Xi(a,w,_);v({busy:!1,ok:A.online,text:A.online?`OK \xB7 ${w} respondeu em ${A.latencyMs}ms (${_.id})`:`FALHA \xB7 ${w} (${A.error||"indispon\xEDvel"}) \u2014 failover autom\xE1tico entrar\xE1 em a\xE7\xE3o se ocorrer em produ\xE7\xE3o.`})},b={width:"100%",boxSizing:"border-box",padding:"8px 10px",borderRadius:"6px",border:"1px solid rgba(255,255,255,0.16)",backgroundColor:"rgba(0,0,0,0.28)",color:"#f3f4f6",fontSize:"12px",fontFamily:"monospace"};return d("div",{style:{display:"flex",flexDirection:"column",gap:"12px",padding:"14px",borderRadius:"10px",border:"1px solid rgba(255,255,255,0.12)",backgroundColor:"rgba(255,255,255,0.03)",maxWidth:"560px",width:"100%",boxSizing:"border-box"}},d("div",{style:{display:"flex",flexDirection:"column",gap:"6px"}},d("label",{style:{fontSize:"12px",fontWeight:"600",color:"#e5e7eb"}},"Modelo Principal (Customiz\xE1vel)"),d("input",{type:"text",value:s.primaryModel,placeholder:"Ex.: gemini-3.8-flash-medium, gpt-6.1-terra, claude-sonnet-5-5",onChange:w=>{g(""),c({...s,primaryModel:w.target.value})},style:b}),d("select",{value:f.includes(s.primaryModel)?s.primaryModel:"",onChange:w=>{w.target.value&&(g(""),c({...s,primaryModel:w.target.value}))},style:{...b,cursor:"pointer"}},d("option",{value:""},"\u2014 Escolher da lista do NexusMind Gateway \u2014"),...f.map(w=>d("option",{key:w,value:w},w)))),d("div",{style:{display:"flex",flexDirection:"column",gap:"6px"}},d("label",{style:{fontSize:"12px",fontWeight:"600",color:"#e5e7eb"}},"Cadeia de Fallback Autom\xE1tico (separados por v\xEDrgula)"),d("input",{type:"text",value:m,placeholder:"gpt-6.1-terra, claude-sonnet-5-5, grok-4.1-fast",onChange:w=>{g(""),p(w.target.value)},style:b})),d("label",{style:{display:"flex",alignItems:"center",gap:"8px",fontSize:"12px",color:"#cbd5e1",cursor:"pointer"}},d("input",{type:"checkbox",checked:s.autoRankFallback,onChange:w=>{g(""),c({...s,autoRankFallback:!!w.target.checked})}}),"Usar Ranking NexusMind automaticamente como failover se principal + fallbacks falharem"),d("div",{style:{display:"flex",alignItems:"center",gap:"8px",flexWrap:"wrap"}},d("button",{type:"button",onClick:C,style:{padding:"7px 14px",borderRadius:"6px",border:"none",backgroundColor:"#10b981",color:"#000",fontSize:"12px",fontWeight:"700",cursor:"pointer"}},"Salvar Modelo"),d("button",{type:"button",onClick:N,disabled:y.busy,style:{padding:"7px 12px",borderRadius:"6px",border:"1px solid rgba(56,189,248,0.45)",backgroundColor:"rgba(56,189,248,0.12)",color:"#38bdf8",fontSize:"12px",fontWeight:"600",cursor:y.busy?"wait":"pointer"}},y.busy?"Testando...":"Testar Modelo"),d("button",{type:"button",onClick:h,disabled:y.busy,style:{padding:"7px 12px",borderRadius:"6px",border:"1px solid rgba(255,255,255,0.16)",backgroundColor:"rgba(255,255,255,0.06)",color:"#e5e7eb",fontSize:"12px",fontWeight:"600",cursor:y.busy?"wait":"pointer"}},"\u26A1 Auto (Melhor Online)")),u&&d("div",{style:{fontSize:"11px",color:"#34d399",fontFamily:"monospace"}},u),y.text&&d("div",{style:{fontSize:"11px",color:y.ok===!1?"#fca5a5":y.ok===!0?"#34d399":"#93c5fd",fontFamily:"monospace"}},y.text))}:void 0;return{id:"nexusmind-fast",label:"NexusMind Fast Decisions",description:"Modelo customiz\xE1vel via NexusMind Gateway com fallback autom\xE1tico para Attention e roteamento OrgFy.",order:5,status:()=>t!=null&&t.defaultKey?"ready":"needs-setup",subscribe:d=>(n.add(d),()=>{n.delete(d)}),...l?{Settings:l}:{},decide:async(d,s)=>{var c;const m=a?.host;if(typeof m?.request!="function")return{outcome:"failed",reason:"unavailable"};const p=["Voc\xEA \xE9 um motor de decis\xE3o determin\xEDstico ultrarr\xE1pido. Responda APENAS um objeto JSON v\xE1lido (sem markdown, sem coment\xE1rios) mapeando cada chave de pergunta para sua resposta exata.","Perguntas:",...Object.entries(d.questions||{}).map(([f,x])=>{var C;return x.type==="yes_no"?`- "${f}" (yes_no): ${x.instructions} -> retorne {"type":"yes_no","probability": <numero 0..1>}`:x.type==="choice"?`- "${f}" (choice): ${x.instructions} | opcoes: ${JSON.stringify(x.options)} -> retorne {"type":"choice","choice":"<uma das chaves>","confidence":<0..1>,"probabilities":{}}`:`- "${f}" (score): ${x.instructions} | niveis 0..${(((C=x.levels)==null?void 0:C.length)||2)-1}: ${JSON.stringify(x.levels)} -> retorne {"type":"score","score":<numero 0..N-1>,"confidence":<0..1>,"probabilities":{}}`}),"","Texto para julgar (state):",Qi(d.state,Qo)].join(`
`),u=async(f,x)=>{var C,h,N,b,w,_,A,$,S;if((C=s?.signal)!=null&&C.aborted)return{outcome:"failed",reason:"timeout"};const L=f.platformKey==="anthropic"||f.id==="nexusmind_anthropic",R=L?"https://api.nexusmind.digital/v1/messages":"https://api.nexusmind.digital/v1/chat/completions",T=L?{"x-api-key":f.defaultKey,Authorization:`Bearer ${f.defaultKey}`,"anthropic-version":"2023-06-01","Content-Type":"application/json","User-Agent":"BuzzDesktop/NexusMindDecisions"}:{Authorization:`Bearer ${f.defaultKey}`,"Content-Type":"application/json","User-Agent":"BuzzDesktop/NexusMindDecisions"},I=L?{model:x,max_tokens:600,system:"Retorne estritamente JSON v\xE1lido seguindo o schema solicitado.",messages:[{role:"user",content:p}]}:{model:x,temperature:0,max_tokens:600,response_format:{type:"json_object"},messages:[{role:"system",content:"Retorne estritamente JSON v\xE1lido seguindo o schema solicitado."},{role:"user",content:p}]},F=await m.request({url:R,method:"POST",headers:T,body:JSON.stringify(I),timeoutMs:Math.min(5500,Math.max(2e3,Number(d.timeoutMs||5500)))});if(!F||F.status<200||F.status>=300||!F.body)return null;const k=JSON.parse(F.body),B=(L?String(((b=(N=(h=k?.content)==null?void 0:h.find)==null?void 0:N.call(h,ne=>ne?.type==="text"))==null?void 0:b.text)||((_=(w=k?.content)==null?void 0:w[0])==null?void 0:_.text)||"").trim():String(((S=($=(A=k?.choices)==null?void 0:A[0])==null?void 0:$.message)==null?void 0:S.content)||"").trim()).replace(/^```(?:json)?\s*/i,"").replace(/```\s*$/i,"").trim(),E=B.indexOf("{"),Q=B.lastIndexOf("}"),M=E>=0&&Q>E?B.slice(E,Q+1):B,P=JSON.parse(M);if(!P||typeof P!="object")return null;const H={};for(const[ne,U]of Object.entries(d.questions||{})){const q=P[ne];if(!q||typeof q!="object")return null;if(U.type==="yes_no"){const ie=Math.max(0,Math.min(1,Number(q.probability??(q.answer?1:0))));H[ne]={type:"yes_no",probability:Number.isFinite(ie)?ie:.5}}else if(U.type==="choice"){const ie=Object.keys(U.options||{}),D=ie.includes(String(q.choice))?String(q.choice):ie[0],Y=Number(q.confidence??.8),te=Number.isFinite(Y)?Math.max(0,Math.min(1,Y)):.8,de={};if(q.probabilities&&typeof q.probabilities=="object"){for(const[_e,j]of Object.entries(q.probabilities))if(ie.includes(_e)){const le=Number(j);Number.isFinite(le)&&(de[_e]=Math.max(0,Math.min(1,le)))}}Object.keys(de).length===0&&D&&(de[D]=te),H[ne]={type:"choice",choice:D,confidence:te,probabilities:de}}else if(U.type==="score"){const ie=Array.isArray(U.levels)?U.levels.map(String):[],D=Math.max(1,ie.length-1),Y=Number(q.score??0),te=Number.isFinite(Y)?Math.max(0,Math.min(D,Y)):0,de=Number(q.confidence??.8),_e=Number.isFinite(de)?Math.max(0,Math.min(1,de)):.8,j={};if(q.probabilities&&typeof q.probabilities=="object")for(const[le,oe]of Object.entries(q.probabilities)){const ee=Number(oe);if(!Number.isFinite(ee))continue;const ue=Math.max(0,Math.min(1,ee));if(/^\d+$/.test(le)&&Number(le)>=0&&Number(le)<=D)j[le]=ue;else{const ke=ie.findIndex(xe=>xe.toLowerCase()===le.toLowerCase());ke>=0&&(j[String(ke)]=ue)}}Object.keys(j).length===0&&(j[String(Math.round(te))]=_e),H[ne]={type:"score",score:te,confidence:_e,probabilities:j}}}return{outcome:"answered",model:x,answers:H}},g=Wn(),y=[g.primaryModel,...g.fallbackModels,...g.autoRankFallback?Pu():[],...Object.values(e).map(f=>f.defaultModel)].map(f=>String(f||"").trim()).filter(Boolean),v=Array.from(new Set(y)).slice(0,6);try{for(const f of v){if((c=s?.signal)!=null&&c.aborted)return{outcome:"failed",reason:"timeout"};const x=Zi(f,e,t);try{const C=await u(x,f);if(C)return C}catch{}}return{outcome:"failed",reason:"service_error"}}catch{return{outcome:"failed",reason:"invalid_response"}}}}}const Jo="https://nexusmind.digital/api/v1",Uu=`${Jo}/mcp`,Gn="nm_api_cache_v2:";function Yo(a){if(!a)return!1;const e=a.trim();return e.startsWith("mcp_at_")||e.startsWith("mcp_")}function ea(a){if(!a)return"";const e=[];for(const[t,o]of Object.entries(a))if(!(o==null||o===""))if(Array.isArray(o)){const n=o.filter(r=>r!=null&&String(r)!=="");if(n.length===0)continue;e.push(`${encodeURIComponent(t)}=${encodeURIComponent(n.map(String).join(","))}`)}else e.push(`${encodeURIComponent(t)}=${encodeURIComponent(String(o))}`);return e.length>0?`?${e.join("&")}`:""}function ts(a,e){let t;try{t=a?JSON.parse(a):null}catch{return{ok:!1,error:{http_status:e,message:e>=200&&e<300?"Resposta JSON inv\xE1lida da API":`HTTP ${e}`}}}if(e<200||e>=300){const o=t&&typeof t.message=="string"&&t.message||t?.error&&typeof t.error.message=="string"&&t.error.message||`HTTP ${e}`;return{ok:!1,error:{http_status:e,message:o,code:typeof t?.code=="number"?t.code:void 0}}}if(t&&typeof t=="object"&&"code"in t){const o=Number(t.code);if(Number.isFinite(o)&&o!==0)return{ok:!1,error:{http_status:e,code:o,message:typeof t.message=="string"&&t.message?t.message:`Erro da API (code ${o})`}};if("data"in t)return{ok:!0,data:t.data}}return{ok:!0,data:t}}function Du(a,e){var t,o,n,r,i,l,d;if(e<200||e>=300)return{ok:!1,error:{http_status:e,message:`MCP HTTP ${e}`}};let s=a.trim();if(s.startsWith("event:")||s.startsWith("data:")){const p=s.split(/\r?\n/).filter(u=>u.startsWith("data:")).map(u=>u.slice(5).trim()).filter(Boolean);p.length>0&&(s=p[p.length-1])}let c;try{c=JSON.parse(s)}catch{return{ok:!1,error:{http_status:e,message:"Resposta MCP JSON inv\xE1lida"}}}if(c!=null&&c.error)return{ok:!1,error:{http_status:e,code:typeof c.error.code=="number"?c.error.code:void 0,message:c.error.message||"Erro JSON-RPC MCP"}};if((t=c?.result)!=null&&t.isError){const p=((r=(n=(o=c.result)==null?void 0:o.content)==null?void 0:n[0])==null?void 0:r.text)||"MCP tool retornou isError";return{ok:!1,error:{http_status:e,message:String(p)}}}const m=(d=(l=(i=c?.result)==null?void 0:i.content)==null?void 0:l[0])==null?void 0:d.text;if(typeof m=="string"&&m.trim())try{const p=JSON.parse(m);if(p&&typeof p=="object")return"result"in p&&p.result&&typeof p.result=="object"&&"data"in p.result?{ok:!0,data:p.result.data}:"code"in p&&Number(p.code)!==0?{ok:!1,error:{http_status:e,code:Number(p.code),message:p.message||`MCP erro code ${p.code}`}}:"data"in p?{ok:!0,data:p.data}:{ok:!0,data:p}}catch{return{ok:!1,error:{http_status:e,message:"Conte\xFAdo interno MCP inv\xE1lido"}}}if(c!=null&&c.result&&typeof c.result=="object"&&"structuredContent"in c.result){const p=c.result.structuredContent;return p&&typeof p=="object"&&"data"in p?{ok:!0,data:p.data}:{ok:!0,data:p}}return{ok:!1,error:{http_status:e,message:"Resposta MCP sem payload"}}}function Zo(a,e=Date.now()){if(!a)return"sem data";const t=Date.parse(a);if(!Number.isFinite(t))return"sem data";const o=Math.max(0,Math.floor((e-t)/1e3));if(o<45)return"agora";const n=Math.floor(o/60);if(n<60)return`h\xE1 ${n} min`;const r=Math.floor(n/60);return r<24?`h\xE1 ${r} h`:`h\xE1 ${Math.floor(r/24)} d`}function Vn(a,e=Date.now()){var t,o,n;if(a.status==="live"){const r=Zo(a.fetched_at,e),i=a.source==="mcp"?"MCP":"ao vivo";return r==="agora"?`${i} \xB7 agora`:`${i} \xB7 ${r}`}if(a.status==="stale"){const r=Zo(a.fetched_at,e),i=(t=a.error)!=null&&t.http_status?` \xB7 HTTP ${a.error.http_status}`:"";return r==="agora"?`desatualizado${i}`:`desatualizado ${r}${i}`}if(a.status==="empty"){const r=Zo(a.fetched_at,e);return r==="agora"?"sem registros \xB7 agora":`sem registros \xB7 ${r}`}return(o=a.error)!=null&&o.http_status?`erro HTTP ${a.error.http_status}`:(n=a.error)!=null&&n.message?`erro: ${a.error.message}`:"indispon\xEDvel"}function Hn(a,e,t){const o=as(t);if(e&&o){const n=os(o,e);if(n)return{status:"stale",data:n.data,fetched_at:n.fetched_at,source:"cache",route:a}}return{status:"empty",data:null,fetched_at:null,source:"none",route:a}}function as(a){if(a!==void 0)return a;try{if(typeof localStorage<"u")return localStorage}catch{}return null}function os(a,e){if(!a)return null;try{const t=a.getItem(`${Gn}${e}`);if(!t)return null;const o=JSON.parse(t);if(o&&typeof o=="object"&&typeof o.fetched_at=="string"&&"data"in o)return o}catch{}return null}function Ru(a,e,t){if(a)try{a.setItem(`${Gn}${e}`,JSON.stringify(t))}catch{}}function Gt(a,e){const t=(e.baseUrl||Jo).replace(/\/+$/,""),o=e.mcpUrl||`${t}/mcp`,n=e.timeoutMs??1e4,r=e.now||(()=>new Date),i=e.userAgent||"BuzzDesktop/NexusMindPlugin-v2",l=as(e.storage);async function d(s){var c;const m=ea(s.query),p=`${s.path}${m}`,u=`${t}${p}`,g=s.skipCache?null:os(l,s.cacheKey),y=b=>g?{status:"stale",data:g.data,fetched_at:g.fetched_at,source:"cache",route:p,error:b}:{status:"error",data:null,fetched_at:null,source:"none",route:p,error:b},v=(b,w)=>{const _=r().toISOString();if(!s.skipCache){const A=s.sanitizeForCache?s.sanitizeForCache(b):b;Ru(l,s.cacheKey,{data:A,fetched_at:_,source:w})}return{status:b==null||s.isEmpty&&s.isEmpty(b)?"empty":"live",data:b,fetched_at:_,source:w,route:p}};if(!((c=a?.host)!=null&&c.request))return y({http_status:null,message:"ctx.host.request indispon\xEDvel"});const f=await e.getToken(),x=typeof f=="string"?f.trim():"";if(!x)return y({http_status:401,message:"Token de autentica\xE7\xE3o ausente"});const C={Authorization:`Bearer ${x}`,Accept:"application/json","User-Agent":i};let h;s.method==="POST"&&s.body!==void 0&&(C["Content-Type"]="application/json",h=JSON.stringify(s.body));let N=null;try{const b=await a.host.request({url:u,method:s.method,headers:C,body:h,timeoutMs:n}),w=ts(b.body,b.status);if(w.ok)return v(w.data,"rest");N=w.error}catch(b){N={http_status:null,message:b!=null&&b.message?String(b.message):"Erro de rede ao consultar NexusMind"}}if(s.mcpFallback&&(N.http_status===401||N.http_status===403)&&Yo(x)&&s.mcpFallback)try{const b=s.mcpFallback.buildArguments?s.mcpFallback.buildArguments():{},w=await a.host.request({url:o,method:"POST",headers:{Authorization:`Bearer ${x}`,"Content-Type":"application/json",Accept:"application/json, text/event-stream","User-Agent":i},body:JSON.stringify({jsonrpc:"2.0",id:1,method:"tools/call",params:{name:s.mcpFallback.toolName,arguments:b}}),timeoutMs:n}),_=Du(w.body,w.status);return _.ok?v(_.data,"mcp"):y(_.error)}catch(b){return y({http_status:N.http_status,message:b!=null&&b.message?String(b.message):N.message})}return y(N)}return{getUserProfile(){return d({method:"GET",path:"/user/profile",cacheKey:"user_profile",mcpFallback:{toolName:"user_get_profile"}})},getWalletBalance(){return d({method:"GET",path:"/wallet/balance",cacheKey:"wallet_balance"})},getPlatformQuotas(){return d({method:"GET",path:"/user/platform-quotas",cacheKey:"user_platform_quotas",isEmpty:s=>!Array.isArray(s?.platform_quotas)||s.platform_quotas.length===0})},getDashboardSnapshotV2(s){const c=ea(s);return d({method:"GET",path:"/usage/dashboard/snapshot-v2",query:s,cacheKey:`dashboard_snapshot_v2:${c||"default"}`})},getDashboardStats(){return d({method:"GET",path:"/usage/dashboard/stats",cacheKey:"dashboard_stats",mcpFallback:{toolName:"user_get_dashboard"}})},getDashboardTrend(s){const c=ea(s);return d({method:"GET",path:"/usage/dashboard/trend",query:s,cacheKey:`dashboard_trend:${c||"default"}`,isEmpty:m=>!Array.isArray(m?.trend)||m.trend.length===0})},getDashboardModels(s){const c=ea(s);return d({method:"GET",path:"/usage/dashboard/models",query:s,cacheKey:`dashboard_models:${c||"default"}`,isEmpty:m=>!Array.isArray(m?.models)||m.models.length===0})},getUsageStats(s){const c=ea(s);return d({method:"GET",path:"/usage/stats",query:s,cacheKey:`usage_stats:${c||"default"}`,mcpFallback:{toolName:"user_get_usage_stats",buildArguments:()=>s?{query:s}:{}}})},listUsage(s){const c=ea(s);return d({method:"GET",path:"/usage",query:s,cacheKey:`usage_list:${c||"default"}`,isEmpty:m=>!Array.isArray(m?.items)||m.items.length===0,mcpFallback:{toolName:"user_list_usage",buildArguments:()=>s?{query:s}:{}}})},listUsageErrors(s){const c=ea(s);return d({method:"GET",path:"/usage/errors",query:s,cacheKey:`usage_errors:${c||"default"}`,isEmpty:m=>!Array.isArray(m?.items)||m.items.length===0})},listApiKeys(s){const c=ea(s);return d({method:"GET",path:"/keys",query:s,cacheKey:`api_keys:${c||"default"}`,sanitizeForCache:m=>({...m,items:Array.isArray(m?.items)?m.items.map(({key:p,...u})=>u):[]}),isEmpty:m=>!Array.isArray(m?.items)||m.items.length===0})},createApiKey(s){return d({method:"POST",path:"/keys",body:s,cacheKey:"api_keys_create",skipCache:!0})},listAvailableGroups(){return d({method:"GET",path:"/groups/available",cacheKey:"groups_available",isEmpty:s=>!Array.isArray(s)||s.length===0})},getUserGroupRates(){return d({method:"GET",path:"/groups/rates",cacheKey:"groups_rates",isEmpty:s=>!s||typeof s!="object"||Object.keys(s).length===0})},getApiKeysUsage(s){const c=[...s].sort((m,p)=>m-p);return d({method:"POST",path:"/usage/dashboard/api-keys-usage",body:{api_key_ids:s},cacheKey:`api_keys_usage:${c.join(",")||"empty"}`,isEmpty:m=>!(m!=null&&m.stats)||Object.keys(m.stats).length===0})},listAvailableChannels(){return d({method:"GET",path:"/channels/available",cacheKey:"channels_available",isEmpty:s=>!Array.isArray(s)||s.length===0})},getSubscriptionsSummary(){return d({method:"GET",path:"/subscriptions/summary",cacheKey:"subscriptions_summary",isEmpty:s=>!Array.isArray(s?.subscriptions)||s.subscriptions.length===0})},getChannelMonitorV2Snapshot(s){const c=ea(s);return d({method:"GET",path:"/channel-monitor-v2/snapshot",query:s,cacheKey:`channel_monitor_v2_snapshot:${c||"default"}`})}}}const Ra="buzz-agent:",da="n\xE3o atribu\xEDdo";function Qn(a){if(typeof a!="string")return da;const e=a.trim();if(!e||!e.toLowerCase().startsWith(Ra))return da;const t=e.slice(Ra.length),o=t.indexOf(":");return(o===-1?t:t.slice(0,o)).trim().toLowerCase()||da}function fo(a,e){if(!Array.isArray(a)||a.length===0)return null;const t=[...a].sort((i,l)=>i-l),o=t.length,n=Math.max(0,Math.min(o-1,Math.ceil(e/100*o)-1)),r=t[n];return Number.isInteger(r)?r:Math.round(r*1e3)/1e3}function en(a){if(typeof a=="boolean"||a==null)return 0;const e=Number(a);return!Number.isFinite(e)||e<=0?0:Math.trunc(e)}function ns(a){if(typeof a=="boolean"||a==null)return 0;const e=Number(a);return!Number.isFinite(e)||e<=0?0:e}function rs(a){if(typeof a=="boolean"||a==null)return null;const e=Number(a);return!Number.isFinite(e)||e<0?null:e}function Xn(a){return Math.round(a*1e6)/1e6}function is(a){if(!a||typeof a!="object")return!1;if(a.is_error===!0||typeof a.error=="string"&&a.error.trim().length>0||a.error&&typeof a.error=="object"&&Object.keys(a.error).length>0)return!0;const e=String(a.status||"").trim().toLowerCase();if(e==="error"||e==="failed"||e==="failure")return!0;for(const t of[a.status_code,a.http_status])if(typeof t=="number"&&Number.isFinite(t)&&t>=400)return!0;return!1}function ss(){return{requests:0,errorCount:0,inputTokens:0,outputTokens:0,cacheCreationTokens:0,cacheReadTokens:0,actualCost:0,totalCost:0,durations:[],firstTokens:[]}}function ls(a,e){a.requests+=1,is(e)&&(a.errorCount+=1),a.inputTokens+=en(e.input_tokens),a.outputTokens+=en(e.output_tokens),a.cacheCreationTokens+=en(e.cache_creation_tokens),a.cacheReadTokens+=en(e.cache_read_tokens),a.actualCost+=ns(e.actual_cost),a.totalCost+=ns(e.total_cost);const t=rs(e.duration_ms);t!==null&&a.durations.push(t);const o=rs(e.first_token_ms);o!==null&&a.firstTokens.push(o)}function ds(a){const e=a.requests,t=a.errorCount,o=a.cacheCreationTokens+a.cacheReadTokens,n=a.inputTokens+a.outputTokens+o;return{requests:e,error_count:t,error_rate:e>0?Xn(t/e):0,tokens:{input:a.inputTokens,output:a.outputTokens,cache_creation:a.cacheCreationTokens,cache_read:a.cacheReadTokens,cache:o,total:n},actual_cost:Xn(a.actualCost),total_cost:Xn(a.totalCost),duration_ms:{p50:fo(a.durations,50),p95:fo(a.durations,95)},first_token_ms:{p50:fo(a.firstTokens,50),p95:fo(a.firstTokens,95)}}}function vo(a){const e=new Map,t=ss();let o=0,n=0;for(const l of a||[]){if(!l||typeof l!="object")continue;const d=Qn(l.session_id);d===da?n+=1:o+=1;let s=e.get(d);s||(s=ss(),e.set(d,s)),ls(s,l),ls(t,l)}const r=Array.from(e.entries()).map(([l,d])=>({agent:l,...ds(d)}));r.sort((l,d)=>d.actual_cost!==l.actual_cost?d.actual_cost-l.actual_cost:d.requests!==l.requests?d.requests-l.requests:l.agent<d.agent?-1:l.agent>d.agent?1:0);const i=ds(t);return{agents:r,totals:{...i,attributed_requests:o,unattributed_requests:n}}}const Jn="http://127.0.0.1:4199";function tn(a,e){const t=String(a||"").trim().toLowerCase(),o=String(e||"").trim().toLowerCase();return t.startsWith("tier/")||o==="nexusmind_router"}function us(a,e){if(tn(a,e?.id))return{url:`${Jn}/v1/chat/completions`,isLocalRouter:!0,isAnthropic:!1,groupId:"nexusmind_router"};const t=e?.id==="nexusmind_anthropic";return{url:t?"https://api.nexusmind.digital/v1/messages":"https://api.nexusmind.digital/v1/chat/completions",isLocalRouter:!1,isAnthropic:t,groupId:e?.id||"nexusmind_openai"}}function ho(a,e){if(typeof e=="number"&&Number.isFinite(e)&&e>0)return e;const t=String(a||""),o=t.match(/\bHTTP\s*(\d{3})\b/i)||t.match(/\((\d{3})\)/);if(o){const n=Number(o[1]);if(Number.isFinite(n)&&n>=100&&n<=599)return n}}function Yn(a,e,t){const o=ho(e,t),n=String(e||"").replace(/\s+/g," ").trim().slice(0,140),r=!!(o&&new RegExp(`\\b(?:HTTP\\s*)?${o}\\b`,"i").test(n));if(a!=="unknown"&&a!=="ok"){const i=o?`HTTP ${o} (${a})`:a;return!n||n.toLowerCase()===a?i:`${i} \xB7 ${n}`}return o&&n?r?n:`HTTP ${o} \xB7 ${n}`:o?`HTTP ${o} \xB7 Erro retornado pelo gateway`:n||"Erro sem detalhes retornados pelo gateway"}function qu(a,e,t){const o=String(a||"").toLowerCase();if(o.includes(":free")||o.includes("-free")||o.endsWith("free"))return 0;if(!Number.isFinite(e)&&!Number.isFinite(t))return null;const n=Math.max(0,Number(e||0)),r=Math.max(0,Number(t||0));if(n===0&&r===0)return null;let i=1,l=3;return o.includes("opus")?(i=15,l=75):o.includes("sonnet")?(i=3,l=15):o.includes("haiku")?(i=.8,l=4):o.includes("flash")?(i=.15,l=.6):o.includes("gemini")||o.includes("hydrogen")?(i=1.25,l=5):o.includes("gpt-6")||o.includes("gpt-5")?(i=2.5,l=10):o.includes("grok")&&(i=.5,l=1.5),Number((n/1e6*i+r/1e6*l).toFixed(6))}const cs="nexusmind_quality_bench_v1",Bu="/Users/heltonfraga/.buzz/.scratch/nexusmind-quality-bench.json",ju="/Users/heltonfraga/.buzz/REPOS/orgfy/docs/eval-modelos-onda5.md";async function ps(a,e,t){const o=a?.host;if(typeof o?.writeFile=="function")try{return await o.writeFile(e,t),!0}catch{}if(typeof o?.spawn=="function")try{const n=btoa(unescape(encodeURIComponent(t))),r=`import base64, os; p=${JSON.stringify(e)}; os.makedirs(os.path.dirname(p), exist_ok=True); open(p, 'wb').write(base64.b64decode(${JSON.stringify(n)}))`;return await(await o.spawn("python",{args:[r]})).exited,!0}catch{}return!1}function Ku(a){const e=Object.values(a).filter(o=>o&&o.model).sort((o,n)=>o.toolCallOk!==n.toolCallOk?o.toolCallOk?-1:1:n.qualityScore!==o.qualityScore?n.qualityScore-o.qualityScore:(o.latencyMs??999999)-(n.latencyMs??999999)),t=["# Eval R5.1 \u2014 Qualidade & Tool-Calling (NexusMind Gateway)","",`_Atualizado manualmente via NexusMind Gateway em ${new Date().toISOString()}_`,"","| Provider | Model | Resposta | Tool Call | Card conclu\xEDdo (end-to-end) | Lat\xEAncia M\xE9dia (ms) | Custo Total (USD) | Erro Amostra |","| :--- | :--- | ---: | ---: | :--- | ---: | ---: | :--- |"];for(const o of e){const n=o.online?"10/10":"0/10",r=o.toolCallOk?"10/10":"0/10",i=typeof o.latencyMs=="number"?String(Math.round(o.latencyMs)):"\u2014",l=typeof o.estimatedCostUsd=="number"?`$${o.estimatedCostUsd.toFixed(5)}`:"\u2014",d=o.errorMsg?String(o.errorMsg).replace(/\|/g,"/").replace(/\n/g," ").slice(0,90):"\u2014";t.push(`| ${o.group} | ${o.model} | ${n} | ${r} | score ${o.qualityScore}/100 | ${i} | ${l} | ${d} |`)}return t.join(`
`)+`
`}async function Zn(a,e){if(!e||Object.keys(e).length===0)return!1;const t=Ku(e);return ps(a,ju,t)}function Na(a,e){const t=String(a||"").toLowerCase();return t.includes("weekly limit")||t.includes("limit")&&t.includes("resets")?"weekly_limit":t.includes("malformed_function_call")||t.includes("malformed function")||t.includes("invalid tool")||t.includes("tool_use")&&t.includes("invalid")?"malformed_tool":t.includes("stream ended")||t.includes("upstream response stream")||t.includes("unexpected eof")||t.includes("premature close")?"stream_cut":e===404||t.includes("resource not found")||t.includes("(404)")||t.includes("model not found")?"not_found":e===429||t.includes("429")||t.includes("rate limit")||t.includes("too many requests")||t.includes("quota")?"rate_limit":e===401||e===403||t.includes("unauthorized")||t.includes("invalid api key")||t.includes("forbidden")?"auth_error":t.includes("timeout")||t.includes("timed out")||t.includes("aborted")||t.includes("etimedout")?"timeout":typeof e=="number"&&e>=500||/\b50[0234]\b/.test(t)||t.includes("server error")||t.includes("bad gateway")?"server_error":"unknown"}function qa(){var a,e;try{const t=(e=(a=globalThis?.localStorage)==null?void 0:a.getItem)==null?void 0:e.call(a,cs);if(!t)return{};const o=JSON.parse(t);return o&&typeof o=="object"?o:{}}catch{return{}}}async function er(a,e){var t,o;try{(o=(t=globalThis?.localStorage)==null?void 0:t.setItem)==null||o.call(t,cs,JSON.stringify(e))}catch{}const n=JSON.stringify({updatedAt:new Date().toISOString(),count:Object.keys(e).length,results:e},null,2);await ps(a,Bu,n)}async function tr(a,e,t){var o,n,r,i;const l=new Date().toISOString(),d=a?.host,s=us(e,t),{url:c,isLocalRouter:m,isAnthropic:p,groupId:u}=s;if(m&&typeof d?.spawn!="function"&&typeof d?.request!="function")return{model:e,group:u,testedAt:l,online:!1,toolCallOk:!1,streamOk:!1,latencyMs:null,qualityScore:0,endpoint:c,errorKind:"unknown",errorMsg:"ctx.host.spawn e ctx.host.request indispon\xEDveis para roteador local"};if(!m&&typeof d?.request!="function")return{model:e,group:u,testedAt:l,online:!1,toolCallOk:!1,streamOk:!1,latencyMs:null,qualityScore:0,endpoint:c,errorKind:"unknown",errorMsg:"ctx.host.request indispon\xEDvel"};const g=String(t?.defaultKey||"").trim(),y=m?{Authorization:"Bearer local-router","Content-Type":"application/json","User-Agent":"BuzzDesktop/NexusMindQualityBench"}:p?{"x-api-key":t.defaultKey,Authorization:`Bearer ${t.defaultKey}`,"anthropic-version":"2023-06-01","Content-Type":"application/json","User-Agent":"BuzzDesktop/NexusMindQualityBench"}:{Authorization:`Bearer ${t.defaultKey}`,"Content-Type":"application/json","User-Agent":"BuzzDesktop/NexusMindQualityBench"},v=p?{model:e,max_tokens:120,messages:[{role:"user",content:'Chame a ferramenta check_status com {"service":"orgfy"} agora.'}],tools:[{name:"check_status",description:"Verifica o status de um servi\xE7o da f\xE1brica",input_schema:{type:"object",properties:{service:{type:"string"}},required:["service"]}}]}:{model:e,max_tokens:120,temperature:0,messages:[{role:"user",content:'Chame a ferramenta check_status com {"service":"orgfy"} agora.'}],tools:[{type:"function",function:{name:"check_status",description:"Verifica o status de um servi\xE7o da f\xE1brica",parameters:{type:"object",properties:{service:{type:"string"}},required:["service"]}}}],tool_choice:"auto"},f=Date.now();try{let x=0,C="",h=null,N=0,b=null,w=null;if(m&&typeof d?.spawn=="function"){const F=await Au(a,e);x=F.status,N=F.latencyMs,b=((o=F.headers)==null?void 0:o["x-nexusmind-actual-model"])||null,w=((n=F.headers)==null?void 0:n["x-nexusmind-provider"])||null,F.body&&typeof F.body=="object"?(h=F.body,C=JSON.stringify(F.body)):typeof F.body=="string"?C=F.body:F.error&&(C=F.error)}else{const F=await d.request({url:c,method:"POST",headers:y,body:JSON.stringify(v),timeoutMs:m?25e3:14e3});N=Date.now()-f,x=Number(F?.status||0),C=String(F?.body||"");const k=F?.headers||{};b=k["x-nexusmind-actual-model"]||k["X-NexusMind-Actual-Model"]||null,w=k["x-nexusmind-provider"]||k["X-NexusMind-Provider"]||null}if(!x||x<200||x>=300){const F=Na(C,x||void 0),k=!m&&(!g||/api_key_required/i.test(C))&&(x===401||F==="auth_error");return{model:e,group:u,testedAt:l,online:!1,toolCallOk:!1,streamOk:!1,latencyMs:N,qualityScore:0,httpStatus:x||void 0,endpoint:c,resolvedModel:b,resolvedProvider:w,errorKind:k?"auth_error":F,errorMsg:k?"Chave local ausente para este grupo (cole a chave na aba Modelos)":`HTTP ${x||"err"} \xB7 ${C.slice(0,140)}`}}if(!h)try{h=JSON.parse(C)}catch{return{model:e,group:u,testedAt:l,online:!1,toolCallOk:!1,streamOk:!1,latencyMs:N,qualityScore:0,httpStatus:x,endpoint:c,resolvedModel:b,resolvedProvider:w,errorKind:"stream_cut",errorMsg:"Resposta JSON truncada/inv\xE1lida"}}if(h!=null&&h.error){const F=typeof h.error=="string"?h.error:JSON.stringify(h.error),k=Na(F,x);return{model:e,group:u,testedAt:l,online:!1,toolCallOk:!1,streamOk:!1,latencyMs:N,qualityScore:0,httpStatus:x,endpoint:c,resolvedModel:b,resolvedProvider:w,errorKind:k,errorMsg:F.slice(0,140)}}let _=!1,A=!1;if(p){const F=Array.isArray(h?.content)?h.content:[],k=F.find(B=>B?.type==="tool_use"&&B?.name==="check_status");k&&k.input&&typeof k.input=="object"?(_=!0,A=!0):F.some(B=>B?.type==="text"&&String(B?.text||"").trim().length>0)&&(A=!0)}else{const F=(i=(r=h?.choices)==null?void 0:r[0])==null?void 0:i.message,k=(Array.isArray(F?.tool_calls)?F.tool_calls:[]).find(B=>{var E;return((E=B?.function)==null?void 0:E.name)==="check_status"});if(k)try{const B=typeof k.function.arguments=="string"?JSON.parse(k.function.arguments):k.function.arguments;B&&typeof B=="object"&&(_=!0,A=!0)}catch{_=!1,A=!0}else typeof F?.content=="string"&&F.content.trim().length>0&&(A=!0)}const $=Math.max(0,Math.min(25,Math.round(25-N/1e3*2.5))),S=(_?45:0)+(A?30:0)+$,L=h?.usage||{},R=Number(L.input_tokens??L.prompt_tokens??0)||0,T=Number(L.output_tokens??L.completion_tokens??0)||0,I=qu(b||e,R,T);return{model:e,group:u,testedAt:l,online:!0,toolCallOk:_,streamOk:A,latencyMs:N,qualityScore:S,inputTokens:R,outputTokens:T,estimatedCostUsd:I,httpStatus:x,endpoint:c,resolvedModel:b,resolvedProvider:w,errorKind:"ok",..._?{}:{errorMsg:"Respondeu texto mas n\xE3o executou tool_call estruturado"}}}catch(x){const C=Date.now()-f,h=String(x?.message||x),N=ho(h);return{model:e,group:u,testedAt:l,online:!1,toolCallOk:!1,streamOk:!1,latencyMs:C,qualityScore:0,httpStatus:N,endpoint:c,errorKind:Na(h,N),errorMsg:h.slice(0,140)}}}async function yo(a,e,t){const o={...qa()},n=e.length;let r=0;const i=[...e],l=async()=>{for(;i.length>0;){const d=i.shift();if(!d)break;const s=await tr(a,d.model,d.group);o[d.model]=s,r+=1;try{t?.(r,n,s)}catch{}}};return await Promise.all([l(),l()]),await er(a,o),o}const ms="https://nexusmind.digital/api/v1/mcp/oauth/token",gs=90,fs=600,ua="Sess\xE3o expirada. Clique em Conectar conta",vs="Conta NexusMind",ar=["~/.buzz/.nexusmind_auth_session.json","/Users/heltonfraga/.buzz/.nexusmind_auth_session.json"];function bo(a){if(!a||typeof a!="object")return null;const e=a.account&&typeof a.account=="object"?a.account:a,t=typeof e.id=="number"&&Number.isFinite(e.id)?e.id:void 0,o=typeof e.username=="string"&&e.username.trim().length>0?e.username.trim():void 0,n=typeof e.email=="string"&&e.email.trim().length>0?e.email.trim():void 0,r=typeof e.updated_at=="number"&&Number.isFinite(e.updated_at)?e.updated_at:void 0;return t===void 0&&!o&&!n?null:{...t!==void 0?{id:t}:{},...o?{username:o}:{},...n?{email:n}:{},...r!==void 0?{updated_at:r}:{}}}function or(a,e){const t=[a?.username,a?.email,e?.username,e?.email];for(const o of t)if(typeof o=="string"&&o.trim().length>0)return o.trim();return vs}async function nr(a){var e;if(!((e=a?.host)!=null&&e.readFile))return null;for(const t of ar)try{const o=await a.host.readFile(t);if(!o)continue;const n=typeof o=="string"?o:new TextDecoder().decode(o),r=JSON.parse(n);if(r&&typeof r=="object")return{path:t,data:r}}catch{}return null}async function an(a,e){var t,o;try{typeof localStorage<"u"&&(localStorage.removeItem("nexusmind_mcp_token"),localStorage.removeItem("nexusmind_auth_session"))}catch{}const n=JSON.stringify(e,null,2);if((t=a?.host)!=null&&t.spawn)try{const r=`
import os, json
path = os.path.expanduser("~/.buzz/.nexusmind_auth_session.json")
os.makedirs(os.path.dirname(path), exist_ok=True)
content = ${JSON.stringify(n)}
fd = os.open(path, os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o600)
with os.fdopen(fd, "w", encoding="utf-8") as f:
    f.write(content)
os.chmod(path, 0o600)
`;if(await(await a.host.spawn("python",{args:[r]})).exited===0)return!0}catch{}for(const r of ar)try{if((o=a?.host)!=null&&o.writeFile)return await a.host.writeFile(r,n),!0}catch{}return!1}function Wu(a){var e;const t=a?.access_token||a?.token||((e=a?.token_data)==null?void 0:e.access_token);return typeof t=="string"?t.trim():""}function on(a){var e;const t=((e=a?.token_data)==null?void 0:e.refresh_token)||a?.refresh_token;return typeof t=="string"?t.trim():""}function Gu(a){var e;const t=a?.client_id||((e=a?.token_data)==null?void 0:e.client_id);return typeof t=="string"?t.trim():""}function rr(a){var e;const t=[(e=a?.token_data)==null?void 0:e.updated_at,a?.updated_at,a?.started_at];for(const o of t){const n=Number(o);if(Number.isFinite(n)&&n>0)return n}return 0}function hs(a){var e;const t=((e=a?.token_data)==null?void 0:e.expires_in)??a?.expires_in,o=Number(t);return Number.isFinite(o)&&o>0?o:fs}function Vu(a,e){if(a!==400&&a!==401)return!1;const t=String(e||"").trim();if(!t)return!1;try{const o=JSON.parse(t),n=String(o?.error||o?.code||"").toLowerCase(),r=String(o?.error_description||o?.message||"").toLowerCase();if(n==="invalid_grant"||r.includes("invalid_grant"))return!0}catch{}return t.toLowerCase().includes("invalid_grant")}function ir(a,e={}){const t=e.tokenUrl||ms,o=e.proactiveMarginSec??gs,n=e.timeoutMs??15e3,r=e.userAgent??"BuzzDesktop/NexusMindPlugin",i=e.now??(()=>Date.now());let l=null,d=null,s=!1,c=null;const m=new Set;async function p(){const b=await nr(a),w=b?.data??null;if(w&&d){const _=rr(w),A=rr(d),$=on(w),S=on(d);return(_>A||$&&$!==S&&!m.has($))&&(d=w),d}return w?(d=w,w):d}function u(b){if(!s||!b)return;const w=on(b);w&&w!==c&&!m.has(w)&&(s=!1,c=null)}async function g(b,w,_){var A,$;const S=bo(b);if(!((A=a?.host)!=null&&A.request))return{token:null,expired:!1,error:"ctx.host.request indispon\xEDvel para renovar sess\xE3o",transientError:!0,httpStatus:null,refreshed:!1,account:S};const L=new URLSearchParams({grant_type:"refresh_token",refresh_token:w,client_id:_}).toString();try{const R=await a.host.request({url:t,method:"POST",headers:{"Content-Type":"application/x-www-form-urlencoded",Accept:"application/json","User-Agent":r},body:L,timeoutMs:n});if(R.status>=200&&R.status<300&&R.body){let T=null;try{T=JSON.parse(R.body)}catch{return{token:null,expired:!1,error:"Resposta inv\xE1lida ao renovar token OAuth",transientError:!0,httpStatus:R.status,refreshed:!1,account:S}}const I=typeof T?.access_token=="string"?T.access_token.trim():"";if(!I)return{token:null,expired:!1,error:"Servidor OAuth n\xE3o retornou access_token",transientError:!0,httpStatus:R.status,refreshed:!1,account:S};const F=typeof T?.refresh_token=="string"&&T.refresh_token.trim().length>0?T.refresh_token.trim():w,k=typeof T?.expires_in=="number"&&T.expires_in>0?T.expires_in:hs(b),B=Math.floor(i()/1e3);F!==w&&m.add(w);const E={...b,status:"authorized",client_id:_,access_token:I,token:I,updated_at:B,token_data:{...b.token_data&&typeof b.token_data=="object"?b.token_data:{},access_token:I,refresh_token:F,expires_in:k,token_type:T?.token_type||(($=b?.token_data)==null?void 0:$.token_type)||"Bearer",updated_at:B},...S?{account:S}:{}};return await an(a,E),d=E,s=!1,c=null,{token:I,expired:!1,error:null,transientError:!1,httpStatus:R.status,refreshed:!0,account:S}}return Vu(R.status,R.body)?(m.add(w),s=!0,c=w,{token:null,expired:!0,error:ua,transientError:!1,httpStatus:R.status,refreshed:!1,account:S}):{token:null,expired:!1,error:`Falha tempor\xE1ria ao renovar sess\xE3o (HTTP ${R.status})`,transientError:!0,httpStatus:R.status,refreshed:!1,account:S}}catch(R){return{token:null,expired:!1,error:R!=null&&R.message?String(R.message):"Erro de rede ao renovar sess\xE3o",transientError:!0,httpStatus:null,refreshed:!1,account:S}}}async function y(b={}){if(l)return l;const w=await p();u(w);const _=bo(w);if(s)return{token:null,expired:!0,error:ua,transientError:!1,httpStatus:401,refreshed:!1,account:_};if(!w)return{token:null,expired:!1,error:null,transientError:!1,httpStatus:null,refreshed:!1,account:null};const A=Wu(w),$=on(w),S=Gu(w),L=rr(w),R=hs(w),T=Math.floor(i()/1e3),I=R-(T-L),F=typeof b.failedToken=="string"?b.failedToken.trim():"";if(b.force&&F&&A&&A!==F&&I>=o)return{token:A,expired:!1,error:null,transientError:!1,httpStatus:null,refreshed:!0,account:_};const k=!!($&&S),B=k&&I<o;if(!(b.force||B))return{token:A||null,expired:!1,error:null,transientError:!1,httpStatus:null,refreshed:!1,account:_};if(!k)return{token:b.force?null:A||null,expired:!1,error:null,transientError:!1,httpStatus:null,refreshed:!1,account:_};if(m.has($))return{token:null,expired:s,error:s?ua:"Refresh token j\xE1 utilizado",transientError:!s,httpStatus:s?401:null,refreshed:!1,account:_};if(l)return l;const E=g(w,$,S).finally(()=>{l===E&&(l=null)});return l=E,E}async function v(b={}){return(await y(b)).token}async function f(b){if(!b||typeof b!="object")return!1;const w=typeof b.id=="number"&&Number.isFinite(b.id)?b.id:void 0,_=typeof b.username=="string"&&b.username.trim().length>0?b.username.trim():void 0,A=typeof b.email=="string"&&b.email.trim().length>0?b.email.trim():void 0;if(w===void 0&&!_&&!A)return!1;if(l)try{await l}catch{}const $=await p();if(!$||typeof $!="object")return!1;const S=bo($),L={...S?.id!==void 0?{id:S.id}:{},...S!=null&&S.username?{username:S.username}:{},...S!=null&&S.email?{email:S.email}:{},...w!==void 0?{id:w}:{},..._?{username:_}:{},...A?{email:A}:{},updated_at:Math.floor(i()/1e3)};if(S&&S.id===L.id&&S.username===L.username&&S.email===L.email)return!0;const R={...$,account:L},T=await an(a,R);return T&&(d=R),T}async function x(){const b=await p();return bo(b)}async function C(b){var w;if(l)try{await l}catch{}const _=((w=await nr(a))==null?void 0:w.data)||{},A=Math.floor(i()/1e3),$={..._.token_data&&typeof _.token_data=="object"?_.token_data:{},access_token:b.access_token,...b.refresh_token?{refresh_token:b.refresh_token}:{},...b.expires_in?{expires_in:b.expires_in}:{},updated_at:A},S={..._,status:"authorized",access_token:b.access_token,token:b.access_token,...b.client_id?{client_id:b.client_id}:{},...b.source?{source:b.source}:{},updated_at:A,token_data:$};s=!1,c=null,m.clear();const L=await an(a,S);return d=S,L}function h(){l=null,d=null,s=!1,c=null,m.clear()}function N(){return{expired:s,error:s?ua:null,inFlight:!!l}}return{getAccessToken:v,getAccessTokenResult:y,saveAccountIdentity:f,getSavedAccount:x,syncAuthorizedSession:C,reset:h,getState:N}}const nn=new WeakMap;function Ut(a,e){if(a&&(typeof a=="object"||typeof a=="function")){let t=nn.get(a);return t||(t=ir(a,e),nn.set(a,t)),t}return ir(a,e)}function ys(a){if(a&&(typeof a=="object"||typeof a=="function")){const e=nn.get(a);e&&e.reset(),nn.delete(a)}}async function ta(a){return Ut(a).getAccessToken()}const bs="https://api.nexusmind.digital/api/v1/mcp",xo="nm_mcp_v1:",Hu="nm_mcp_day_v1:",Nt="Sess\xE3o expirada. Clique em Conectar conta",Qu="Sem medi\xE7\xE3o de sa\xFAde ainda",sr=6,Xu=5,rn=100;function ko(){try{if(typeof localStorage<"u"&&localStorage)return localStorage}catch{}return null}function Ba(a,e){if(!a)return null;try{const t=a.getItem(e);if(!t)return null;const o=JSON.parse(t);if(o&&typeof o=="object"&&typeof o.fetched_at=="string"&&"data"in o)return o}catch{}return null}function sn(a,e,t){if(a)try{a.setItem(e,JSON.stringify(t))}catch{}}function xs(a,e){const t=String(e||"").trim(),o=t.toLowerCase();return a===401||o.includes("invalid token")||o.includes("unauthorized")||o.includes("token expired")||o.includes("expired token")||o.includes("missing token")||o.includes("invalid_token")?Nt:a===403?"Sem permiss\xE3o para acessar este recurso na conta NexusMind.":a&&a>=500?`Servi\xE7o NexusMind temporariamente indispon\xEDvel (HTTP ${a}).`:t||(a?`Falha na consulta MCP (HTTP ${a}).`:"Falha ao consultar NexusMind via MCP.")}function Ma(a,e){if(a===401)return!0;const t=String(e||"").toLowerCase();return t.includes("invalid token")||t.includes("unauthorized")||t.includes("token expired")||t.includes("expired token")||t.includes("invalid_token")}function Ju(a,e){if(a===404||a===501)return!0;const t=String(e||"").toLowerCase();return t.includes("unknown tool")||t.includes("tool not found")||t.includes("method not found")||t.includes("not found: user_get_model_catalog")||t.includes("unrecognized tool")||t.includes("unsupported tool")}function zt(a,e){return typeof e=="boolean"?e:Yo(a)}function lr(a){var e,t;const o=String(a||"").trim();if(!o)return{ok:!1,message:"Resposta vazia do servidor MCP"};let n=null;try{n=JSON.parse(o)}catch{const l=o.split(/\r?\n/).map(d=>d.trim()).filter(d=>d.startsWith("data:")).map(d=>d.slice(5).trim()).filter(d=>d.length>0&&d!=="[DONE]");for(let d=l.length-1;d>=0;d--)try{n=JSON.parse(l[d]);break}catch{}}if(!n||typeof n!="object")return{ok:!1,message:"Resposta MCP fora do formato JSON-RPC esperado"};if(n.error){const l=String(((e=n.error)==null?void 0:e.message)||"Erro JSON-RPC no servidor MCP"),d=Number((t=n.error)==null?void 0:t.code)===401||Ma(null,l);return{ok:!1,message:d?Nt:l,isUnauthorized:d}}const r=n.result??n;if(r&&typeof r=="object"&&r.isError){const l=(Array.isArray(r.content)?r.content.map(s=>s?.text||"").join(" ").trim():"")||String(r.message||"Ferramenta MCP retornou erro"),d=Ma(null,l);return{ok:!1,message:d?Nt:l,isUnauthorized:d}}let i=null;if(r&&typeof r=="object"&&r.structuredContent!==void 0)i=r.structuredContent;else if(Array.isArray(r?.content)){const l=r.content.find(d=>typeof d?.text=="string"&&d.text.trim().length>0);if(l)try{i=JSON.parse(l.text)}catch{i=l.text}}else i=r;if(i&&typeof i=="object"){if("code"in i&&typeof i.code=="number"&&i.code!==0){const l=String(i.message||i.error||`Erro c\xF3digo ${i.code}`),d=i.code===401||Ma(null,l);return{ok:!1,message:d?Nt:l,isUnauthorized:d}}if("result"in i&&i.result&&typeof i.result=="object"&&"data"in i.result)return{ok:!0,data:i.result.data};if("data"in i&&i.data!==void 0&&("code"in i||"message"in i||Object.keys(i).length<=3))return{ok:!0,data:i.data}}return{ok:!0,data:i}}function dr(a,e){const t=/^(\d{4})-(\d{2})-(\d{2})$/.exec(String(a||"").trim()),o=/^(\d{4})-(\d{2})-(\d{2})$/.exec(String(e||"").trim());if(!t||!o)return[];const n=Date.UTC(Number(t[1]),Number(t[2])-1,Number(t[3])),r=Date.UTC(Number(o[1]),Number(o[2])-1,Number(o[3]));if(!Number.isFinite(n)||!Number.isFinite(r)||r<n)return[];const i=[],l=864e5,d=366;for(let s=n,c=0;s<=r&&c<d;s+=l,c++){const m=new Date(s),p=m.getUTCFullYear(),u=String(m.getUTCMonth()+1).padStart(2,"0"),g=String(m.getUTCDate()).padStart(2,"0");i.push(`${p}-${u}-${g}`)}return i}function Vt(a=Date.now()){const e=new Date(a);return`${e.getFullYear()}-${String(e.getMonth()+1).padStart(2,"0")}-${String(e.getDate()).padStart(2,"0")}`}function ur(){try{const a=Intl.DateTimeFormat().resolvedOptions().timeZone;if(a)return a}catch{}return"UTC"}function ln(a,e={}){const t=ur(),o=e.timezone&&e.timezone!==t?e.timezone:"",n=[e.api_key_id?`k${e.api_key_id}`:"",e.group_id?`g${e.group_id}`:"",e.model?`m${e.model}`:"",o?`tz${o}`:""].filter(Boolean).join("|");return`${Hu}${n?`${n}:`:""}${a}`}function ks(a,e){const t=a!==void 0?a:ko();if(!t)return null;const o=dr(e.start_date,e.end_date);if(o.length===0)return null;const n=[];let r=null;for(const i of o){const l=ln(i,e),d=Ba(t,l);d!=null&&d.data&&(n.push(d.data),(!r||d.fetched_at>r)&&(r=d.fetched_at))}return n.length===0||!r?null:{points:n,fetched_at:r,hitCount:n.length,totalDays:o.length,complete:n.length===o.length}}function cr(a,e,t={},o=new Date().toISOString(),n="shared:daily_curve"){const r=a!==void 0?a:ko();if(!(!r||!Array.isArray(e)))for(const i of e){const l=String(i?.date||"").slice(0,10);if(!/^\d{4}-\d{2}-\d{2}$/.test(l))continue;const d=ln(l,t);sn(r,d,{fetched_at:o,data:{...i,date:l},route:n})}}function ws(a,e){const t=a!==void 0?a:ko();return t?Ba(t,`${xo}${e}`):null}function pr(a,e,t,o=new Date().toISOString(),n="shared:cache"){const r=a!==void 0?a:ko();r&&sn(r,`${xo}${e}`,{fetched_at:o,data:t,route:n})}async function dn(a,e,t){const o=Math.max(1,Math.floor(e||1)),n=new Array(a.length);let r=0;const i=Array.from({length:Math.min(o,a.length)},async()=>{for(;;){const l=r++;if(l>=a.length)break;n[l]=await t(a[l],l)}});return await Promise.all(i),n}function pe(a,e=0){const t=Number(a);return Number.isFinite(t)?t:e}function _s(a){const e=new Map;for(const t of a||[]){const o=String(t?.model||"").trim()||"desconhecido";let n=e.get(o);n||(n={model:o,requests:0,input_tokens:0,output_tokens:0,cache_creation_tokens:0,cache_read_tokens:0,total_tokens:0,cost:0,actual_cost:0},e.set(o,n));const r=pe(t?.input_tokens),i=pe(t?.output_tokens),l=pe(t?.cache_read_tokens),d=pe(t?.cache_creation_tokens),s=pe(t?.total_tokens,r+i+l+d),c=pe(t?.total_cost??t?.cost),m=pe(t?.actual_cost,c);n.requests+=1,n.input_tokens+=r,n.output_tokens+=i,n.cache_creation_tokens+=d,n.cache_read_tokens+=l,n.total_tokens+=s,n.cost+=c,n.actual_cost+=m}return Array.from(e.values()).sort((t,o)=>o.actual_cost!==t.actual_cost?o.actual_cost-t.actual_cost:o.requests!==t.requests?o.requests-t.requests:t.model.localeCompare(o.model))}function Ss(a,e={}){var t;const o=new Map;for(const n of a||[]){const r=n?.group_id,i=typeof r=="number"&&Number.isFinite(r)?r:null,l=String(n?.group_name||((t=n?.group)==null?void 0:t.name)||"").trim()||(i!==null&&e[i]?e[i]:"")||String(n?.platform||"").trim()||(i!==null?`Grupo #${i}`:"Sem grupo"),d=i!==null?`id:${i}`:`name:${l.toLowerCase()}`;let s=o.get(d);s||(s={group_id:i,group_name:l,requests:0,total_tokens:0,cost:0,actual_cost:0},o.set(d,s));const c=pe(n?.input_tokens),m=pe(n?.output_tokens),p=pe(n?.cache_read_tokens),u=pe(n?.cache_creation_tokens),g=pe(n?.total_tokens,c+m+p+u),y=pe(n?.total_cost??n?.cost),v=pe(n?.actual_cost,y);s.requests+=1,s.total_tokens+=g,s.cost+=y,s.actual_cost+=v}return Array.from(o.values()).sort((n,r)=>r.actual_cost!==n.actual_cost?r.actual_cost-n.actual_cost:r.requests!==n.requests?r.requests-n.requests:n.group_name.localeCompare(r.group_name))}function Cs(a,e=Vt()){const t={};for(const o of a||[]){const n=Number(o?.api_key_id);if(!Number.isFinite(n)||n<=0)continue;t[n]||(t[n]={requests:0,tokens:0,cost:0,actual_cost:0,today_requests:0,today_actual_cost:0});const r=pe(o?.input_tokens),i=pe(o?.output_tokens),l=pe(o?.total_tokens,r+i),d=pe(o?.total_cost??o?.cost),s=pe(o?.actual_cost,d);t[n].requests+=1,t[n].tokens+=l,t[n].cost+=d,t[n].actual_cost+=s;const c=String(o?.created_at||"").trim();if(c&&e){const m=Date.parse(c);(Number.isFinite(m)?Vt(m):c.slice(0,10))===e&&(t[n].today_requests+=1,t[n].today_actual_cost+=s)}}return t}function Ns(a){return`amostra das \xFAltimas ${Math.max(0,Math.floor(a))} requisi\xE7\xF5es`}function Aa(a){const e={};for(const[t,o]of Object.entries(a))o==null||o===""||(e[t]=o);return e}function $t(a,e){const t=(e.mcpUrl||bs).replace(/\/+$/,""),o=e.storage!==void 0?e.storage:ko(),n=e.timeoutMs??15e3,r=e.userAgent??"BuzzDesktop/2.3",i=e.now??(()=>Date.now()),l=e.sessionManager??Ut(a);let d=1;const s=async()=>{var m;const p=await e.getToken();if(typeof p=="string"&&p.trim().length>0)return p.trim();if((m=a?.host)!=null&&m.readFile){const u=await l.getAccessToken().catch(()=>null);if(typeof u=="string"&&u.trim().length>0)return u.trim()}return""};async function c(m,p={},u={}){var g,y;const v=`mcp:${m}`,f=u.cacheKey?`${xo}${u.cacheKey}`:null,x=f&&!u.bypassCache?Ba(o,f):null,C=(b,w)=>{const _=xs(b,w),A=Ma(b,w);return!A&&x?{status:"stale",data:x.data,fetched_at:x.fetched_at,source:"cache",route:v,error:{http_status:b,message:_}}:{status:"error",data:null,fetched_at:null,source:"none",route:v,error:{http_status:A?401:b,message:_}}};if(!((g=a?.host)!=null&&g.request))return C(null,"ctx.host.request indispon\xEDvel neste runtime");const h=async b=>{const w=d++;return a.host.request({url:t,method:"POST",headers:{Authorization:`Bearer ${b}`,"Content-Type":"application/json",Accept:"application/json, text/event-stream","User-Agent":r},body:JSON.stringify({jsonrpc:"2.0",id:w,method:"tools/call",params:{name:m,arguments:p}}),timeoutMs:n})};let N=await s();if(!N)return C(401,Nt);try{let b=!1,w=await h(N);if((S=>{if(S.status===401)return!0;if(S.status>=200&&S.status<300){const L=lr(S.body);if(!L.ok&&L.isUnauthorized)return!0}return!1})(w)&&!b)if(b=!0,e.refreshToken){const S=await e.refreshToken(N).catch(()=>null);if(typeof S=="string"&&S.trim().length>0&&S.trim()!==N)N=S.trim(),w=await h(N);else return C(401,Nt)}else{const S=await l.getAccessTokenResult({force:!0,failedToken:N}).catch(()=>null);if(S!=null&&S.expired)return C(401,Nt);if(S!=null&&S.transientError)return C(S.httpStatus,S.error||"Falha tempor\xE1ria ao renovar sess\xE3o");if(S!=null&&S.token&&S.token!==N)N=S.token,w=await h(N);else return C(401,Nt)}if(w.status===401)return C(401,Nt);if(w.status<200||w.status>=300){let S=`HTTP ${w.status}`;try{const L=w.body?JSON.parse(w.body):null;S=((y=L?.error)==null?void 0:y.message)||L?.message||L?.error||S}catch{}return C(w.status,String(S))}const _=lr(w.body);if(!_.ok)return C(_.isUnauthorized?401:w.status,_.message);const A=u.transform?u.transform(_.data):_.data,$=new Date(i()).toISOString();return f&&sn(o,f,{fetched_at:$,data:A,route:v}),u.isEmpty&&u.isEmpty(A)?{status:"empty",data:A,fetched_at:$,source:"mcp",route:v}:{status:"live",data:A,fetched_at:$,source:"mcp",route:v}}catch(b){return C(null,b!=null&&b.message?String(b.message):"Erro de rede ao consultar MCP")}}return{mcpUrl:t,callTool:c,getProfile:async m=>{const p=await c("user_get_profile",{},{cacheKey:"user_profile",bypassCache:m?.bypassCache,transform:u=>{const g=u!=null&&u.user&&typeof u.user=="object"?u.user:u||{};return{id:typeof g.id=="number"?g.id:void 0,username:g.username||g.name||void 0,email:g.email||void 0,balance:typeof g.balance=="number"?g.balance:void 0,role:g.role||void 0,status:g.status||void 0,allowed_groups:Array.isArray(g.allowed_groups)?g.allowed_groups:void 0,concurrency:typeof g.concurrency=="number"?g.concurrency:void 0}}});return p.status==="live"&&p.data&&l.saveAccountIdentity(p.data).catch(()=>{}),p},getDashboard:m=>c("user_get_dashboard",{},{cacheKey:"user_dashboard",bypassCache:m?.bypassCache,transform:p=>{const u=p&&typeof p=="object"?p:{};return{total_api_keys:pe(u.total_api_keys),active_api_keys:pe(u.active_api_keys),total_requests:pe(u.total_requests),total_input_tokens:pe(u.total_input_tokens),total_output_tokens:pe(u.total_output_tokens),total_cache_creation_tokens:pe(u.total_cache_creation_tokens),total_cache_read_tokens:pe(u.total_cache_read_tokens),total_cache_tokens:pe(u.total_cache_tokens),total_tokens:pe(u.total_tokens),total_cost:pe(u.total_cost),total_actual_cost:pe(u.total_actual_cost,pe(u.total_cost)),today_requests:pe(u.today_requests),today_input_tokens:pe(u.today_input_tokens),today_output_tokens:pe(u.today_output_tokens),today_cache_creation_tokens:pe(u.today_cache_creation_tokens),today_cache_read_tokens:pe(u.today_cache_read_tokens),today_cache_tokens:pe(u.today_cache_tokens),today_tokens:pe(u.today_tokens),today_cost:pe(u.today_cost),today_actual_cost:pe(u.today_actual_cost,pe(u.today_cost)),average_duration_ms:pe(u.average_duration_ms),rpm:pe(u.rpm),tpm:pe(u.tpm)}}}),getUsageStats:async(m={},p)=>{const u=Aa({api_key_id:m.api_key_id,group_id:m.group_id,model:m.model,start_date:m.start_date,end_date:m.end_date,timezone:m.timezone,period:m.period,stream:m.stream}),g=ur(),y=Aa({...u,timezone:m.timezone&&m.timezone!==g?m.timezone:void 0}),v=`usage_stats:${JSON.stringify(y)}`,f=m.todayDateKey||Vt(i());if(m.end_date&&m.end_date<f&&!(p!=null&&p.bypassCache)){const x=Ba(o,`${xo}${v}`);if(x!=null&&x.data){const C=x.data;return{status:pe(C.total_requests)===0&&pe(C.total_tokens)===0&&pe(C.total_actual_cost)===0?"empty":"live",data:C,fetched_at:x.fetched_at,source:"cache",route:"mcp:user_get_usage_stats"}}}return c("user_get_usage_stats",Object.keys(u).length>0?{query:u}:{},{cacheKey:v,bypassCache:p?.bypassCache,transform:x=>{const C=x&&typeof x=="object"?x:{},h=pe(C.total_cost??C.cost),N=pe(C.total_actual_cost??C.actual_cost,h);return{...C,total_requests:pe(C.total_requests??C.requests),total_input_tokens:pe(C.total_input_tokens??C.input_tokens),total_output_tokens:pe(C.total_output_tokens??C.output_tokens),total_cache_tokens:pe(C.total_cache_tokens??C.cache_tokens),total_tokens:pe(C.total_tokens??C.tokens),total_cost:h,total_actual_cost:N,average_duration_ms:pe(C.average_duration_ms??C.avg_duration_ms)}},isEmpty:x=>pe(x.total_requests)===0&&pe(x.total_tokens)===0&&pe(x.total_actual_cost)===0})},listUsage:(m={},p)=>{const u=Math.min(rn,Math.max(1,Number(m.page_size||100))),g=Aa({page:m.page??1,page_size:u,api_key_id:m.api_key_id,group_id:m.group_id,model:m.model,start_date:m.start_date,end_date:m.end_date,timezone:m.timezone,period:m.period,stream:m.stream});return c("user_list_usage",{query:g},{cacheKey:`usage_list:${JSON.stringify(g)}`,bypassCache:p?.bypassCache,transform:y=>{const v=Array.isArray(y)?y:Array.isArray(y?.items)?y.items:Array.isArray(y?.data)?y.data:[],f=pe(y?.total,v.length),x=pe(y?.page_size,u)||u;return{items:v,total:f,page:pe(y?.page,Number(m.page||1)),page_size:x,pages:y?.pages!==void 0?pe(y.pages):Math.max(1,Math.ceil(f/x))}},isEmpty:y=>!Array.isArray(y.items)||y.items.length===0})},listApiKeys:(m={},p)=>{const u=Math.min(rn,Math.max(1,Number(m.page_size||100))),g=Aa({page:m.page??1,page_size:u,search:m.search,status:m.status,group_id:m.group_id});return c("user_list_api_keys",{query:g},{cacheKey:`api_keys:${JSON.stringify(g)}`,bypassCache:p?.bypassCache,transform:y=>{const v=Array.isArray(y)?y:Array.isArray(y?.items)?y.items:Array.isArray(y?.keys)?y.keys:Array.isArray(y?.data)?y.data:[],f=pe(y?.total,v.length),x=pe(y?.page_size,u)||u;return{items:v,total:f,page:pe(y?.page,Number(m.page||1)),page_size:x,pages:y?.pages!==void 0?pe(y.pages):Math.max(1,Math.ceil(f/x))}},isEmpty:y=>!Array.isArray(y.items)||y.items.length===0})},listGroups:m=>c("user_list_groups",{},{cacheKey:"user_groups",bypassCache:m?.bypassCache,transform:p=>Array.isArray(p)?p:Array.isArray(p?.groups)?p.groups:Array.isArray(p?.items)?p.items:Array.isArray(p?.data)?p.data:[],isEmpty:p=>!Array.isArray(p)||p.length===0}),getPlatformQuotas:m=>c("user_get_platform_quotas",{},{cacheKey:"platform_quotas",bypassCache:m?.bypassCache,transform:p=>{if(Array.isArray(p))return{platform_quotas:p,quotas:p};const u=p&&typeof p=="object"?p:{},g=Array.isArray(u.platform_quotas)?u.platform_quotas:Array.isArray(u.quotas)?u.quotas:Array.isArray(u.items)?u.items:[];return{...u,platform_quotas:g}}}),getModelCatalog:(m={},p)=>{const u=Aa({if_none_match:m.if_none_match});return c("user_get_model_catalog",Object.keys(u).length>0?{query:u}:{},{bypassCache:p?.bypassCache??!0})},fetchDailyUsageCurve:async m=>{const p="mcp:user_get_usage_stats(daily_curve)",u=dr(m.start_date,m.end_date);if(u.length===0)return{status:"empty",data:{trend:[],start_date:m.start_date,end_date:m.end_date,granularity:"day"},fetched_at:new Date(i()).toISOString(),source:"mcp",route:p};const g=m.todayDateKey||Vt(i()),y=Math.min(sr,Math.max(1,Number(m.concurrency??sr)));let v=null,f=!1,x=!1,C=null,h=null;const N=await dn(u,y,async S=>{var L,R;const T=S<g,I=ln(S,m);if(T&&!m.bypassCache){const M=Ba(o,I);if(M!=null&&M.data)return x=!0,(!h||M.fetched_at>h)&&(h=M.fetched_at),{ok:!0,point:M.data}}if(v)return{ok:!1,error:v};const F=Aa({start_date:S,end_date:S,timezone:m.timezone,api_key_id:m.api_key_id,group_id:m.group_id,model:m.model}),k=await c("user_get_usage_stats",{query:F},{bypassCache:!0});if(k.status==="error"){if(((L=k.error)==null?void 0:L.http_status)===401?v=k.error:!C&&k.error&&(C=k.error),((R=k.error)==null?void 0:R.http_status)!==401){const M=Ba(o,I);if(M!=null&&M.data)return x=!0,{ok:!0,point:M.data}}return{ok:!1,error:k.error||{http_status:null,message:"Erro ao consultar dia"}}}const B=k.data||{},E={date:S,requests:pe(B.total_requests),input_tokens:pe(B.total_input_tokens),output_tokens:pe(B.total_output_tokens),cache_creation_tokens:pe(B.total_cache_creation_tokens),cache_read_tokens:pe(B.total_cache_read_tokens,pe(B.total_cache_tokens)),total_tokens:pe(B.total_tokens),cost:pe(B.total_cost),actual_cost:pe(B.total_actual_cost,pe(B.total_cost))},Q=k.fetched_at||new Date(i()).toISOString();return f=!0,(!h||Q>h)&&(h=Q),sn(o,I,{fetched_at:Q,data:E,route:p}),{ok:!0,point:E}});if(v)return{status:"error",data:null,fetched_at:null,source:"none",route:p,error:v};const b=[];let w=0;for(const S of N)S.ok?b.push(S.point):w+=1;if(b.length===0)return{status:"error",data:null,fetched_at:null,source:"none",route:p,error:C||{http_status:null,message:"N\xE3o foi poss\xEDvel carregar a curva de uso via MCP."}};const _={trend:b,start_date:m.start_date,end_date:m.end_date,granularity:"day"},A=b.some(S=>S.requests>0||S.total_tokens>0||S.actual_cost>0),$=h||new Date(i()).toISOString();return w>0&&!f?{status:"stale",data:_,fetched_at:$,source:"cache",route:p,error:C||void 0}:{status:A?"live":"empty",data:_,fetched_at:$,source:f?"mcp":x?"cache":"mcp",route:p,...C&&w>0?{error:C}:{}}},fetchPaginatedUsageLogs:async(m={},p={})=>{var u,g,y,v,f,x;const C="mcp:user_list_usage(paginated)",h=Math.min(rn,Math.max(1,Number(m.pageSize??rn))),N=Math.max(1,Number(m.maxPages??Xu)),b=E=>c("user_list_usage",{query:Aa({page:E,page_size:h,start_date:m.start_date,end_date:m.end_date,timezone:m.timezone,period:m.period,api_key_id:m.api_key_id,group_id:m.group_id,model:m.model,stream:m.stream})},{cacheKey:`usage_list_p${E}_${h}_${m.start_date||""}_${m.end_date||""}_${m.model||""}_${m.api_key_id||""}_${m.group_id||""}`,bypassCache:m.bypassCache,transform:Q=>{const M=Array.isArray(Q)?Q:Array.isArray(Q?.items)?Q.items:Array.isArray(Q?.data)?Q.data:[],P=pe(Q?.total,M.length),H=pe(Q?.page_size,h)||h;return{items:M,total:P,page:pe(Q?.page,E),page_size:H,pages:Q?.pages!==void 0?pe(Q.pages):Math.max(1,Math.ceil(P/H))}}}),w=[];let _=0,A=0,$=!1,S=null,L=!1;const R=await b(1);if(R.status==="error")return{status:"error",data:null,fetched_at:null,source:"none",route:C,error:R.error};R.status==="stale"&&(L=!0),R.fetched_at&&(S=R.fetched_at);const T=Array.isArray((u=R.data)==null?void 0:u.items)?R.data.items:[];w.push(...T),A=1,typeof((g=R.data)==null?void 0:g.total)=="number"&&R.data.total>_&&(_=R.data.total);const I=typeof((y=R.data)==null?void 0:y.pages)=="number"&&R.data.pages>0?R.data.pages:_>0?Math.ceil(_/h):null;if(T.length>=h&&N>1&&(I===null||I>1)){const E=I!==null?Math.min(N,I):N,Q=[];for(let M=2;M<=E;M++)Q.push(M);if(Q.length>0){const M=await dn(Q,sr,P=>b(P));for(let P=0;P<M.length;P++){const H=M[P];if(H.status==="error"){if(((v=H.error)==null?void 0:v.http_status)===401)return{status:"error",data:null,fetched_at:null,source:"none",route:C,error:H.error};$=!0;break}H.status==="stale"&&(L=!0),H.fetched_at&&(!S||H.fetched_at>S)&&(S=H.fetched_at);const ne=Array.isArray((f=H.data)==null?void 0:f.items)?H.data.items:[];if(w.push(...ne),A+=1,typeof((x=H.data)==null?void 0:x.total)=="number"&&H.data.total>_&&(_=H.data.total),ne.length<h)break}}}(_>w.length||I!==null&&I>N||A===N&&w.length>=N*h)&&($=!0);const F=Math.max(_,w.length);F>w.length&&($=!0);const k={items:w,total:F,pagesFetched:A,maxPages:N,pageSize:h,truncated:$,sampleSize:w.length,notice:$&&w.length>0?Ns(w.length):null,byModel:_s(w),byGroup:Ss(w,p),byApiKey:Cs(w,Vt(i())),byAgent:vo(w)},B=S||new Date(i()).toISOString();return w.length===0?{status:"empty",data:k,fetched_at:B,source:L?"cache":"mcp",route:C}:{status:L?"stale":"live",data:k,fetched_at:B,source:L?"cache":"mcp",route:C}}}}function Ms(a){const e=String(a||"").trim().toLowerCase();return e?e.includes("openai")?"OpenAI":e.includes("anthropic")||e.includes("claude")?"Claude":e.includes("antigravity")?"Antigravity":e.includes("gemini")?"Gemini":e.includes("grok")?"Grok":a.replace(/^nexusmind_/,""):"Roteador local"}function Yu(a){if(a.length===0)return null;const e=[...a].sort((t,o)=>t-o);return e[Math.floor(e.length/2)]}async function As(a,e={}){const t=e.now??(()=>Date.now()),o="local:router-telemetry",n=new Map;try{const l=await po(a),d=Array.isArray(l?.recent_events)?l.recent_events:[];for(const s of d){const c=String(s.provider||"nexusmind_router").trim()||"nexusmind_router";let m=n.get(c);m||(m={id:c,label:Ms(c),ok:0,total:0,latencies:[],source:"local_router"},n.set(c,m)),m.total+=1,Number(s.status)>=200&&Number(s.status)<300&&(m.ok+=1);const p=Number(s.latency_ms);Number.isFinite(p)&&p>0&&m.latencies.push(p)}}catch{}try{const l=e.qualityBench??qa();for(const d of Object.values(l||{})){if(!d||typeof d!="object")continue;const s=String(d.group||"quality_bench").trim()||"quality_bench";let c=n.get(s);c||(c={id:s,label:Ms(s),ok:0,total:0,latencies:[],source:"quality_bench"},n.set(s,c)),c.total+=1,d.online&&d.toolCallOk!==!1&&(c.ok+=1),typeof d.latencyMs=="number"&&Number.isFinite(d.latencyMs)&&d.latencyMs>0&&c.latencies.push(d.latencyMs)}}catch{}const r=Array.from(n.values()).filter(l=>l.total>0).map(l=>({id:l.id,label:l.label,availabilityPct:Math.round(l.ok/l.total*1e3)/10,p50Ms:Yu(l.latencies),requests:l.total,source:l.source})).sort((l,d)=>d.requests-l.requests),i=new Date(t()).toISOString();return r.length===0?{status:"empty",data:[],fetched_at:i,source:"none",route:o}:{status:"live",data:r,fetched_at:i,source:"mcp",route:o}}function aa(a){if(typeof a!="string")return!1;const e=a.trim();return!(e.length<8||e.includes("***")||e.includes("...")||e.includes("\u2022\u2022"))}function Zu(){try{const a=new URL(Jo),e=a.hostname.startsWith("api.")?a.hostname:`api.${a.hostname}`;return`${a.protocol}//${e}`}catch{return"https://api.nexusmind.digital"}}const vt=Zu(),lt=`${vt}/v1`,ja=`${vt}/v1beta`,Is=`${vt}/antigravity/v1beta`;function Ka(a){return`${a}_API_KEY`}const mr=Object.freeze({openai:{platformKey:"openai",label:"OpenAI",logoKey:"openai",accentToken:"var(--accent-9)",accentSoftToken:"var(--accent-3)",accentBorderToken:"var(--accent-7)",engine:"openai",baseUrl:lt,piApi:"openai-responses",piBaseUrl:lt,apiKeyEnv:Ka("OPENAI"),defaultModel:"gpt-6.1-terra",defaultCtx:131072,defaultOut:8192,isGeneric:!1},anthropic:{platformKey:"anthropic",label:"Anthropic",logoKey:"claude",accentToken:"var(--accent-9)",accentSoftToken:"var(--accent-3)",accentBorderToken:"var(--accent-7)",engine:"anthropic",baseUrl:vt,piApi:"anthropic-messages",piBaseUrl:vt,apiKeyEnv:Ka("ANTHROPIC"),defaultModel:"claude-sonnet-4-6",defaultCtx:2e5,defaultOut:8192,isGeneric:!1},gemini:{platformKey:"gemini",label:"Gemini",logoKey:"gemini",accentToken:"var(--accent-9)",accentSoftToken:"var(--accent-3)",accentBorderToken:"var(--accent-7)",engine:"openai",baseUrl:lt,nativeBaseUrl:ja,piApi:"google-generative-ai",piBaseUrl:ja,apiKeyEnv:Ka("GEMINI"),defaultModel:"gemini-2.5-flash",defaultCtx:1048576,defaultOut:65536,isGeneric:!1},antigravity:{platformKey:"antigravity",label:"Antigravity",logoKey:"gemini",accentToken:"var(--accent-9)",accentSoftToken:"var(--accent-3)",accentBorderToken:"var(--accent-7)",engine:"openai",baseUrl:lt,nativeBaseUrl:Is,piApi:"google-generative-ai",piBaseUrl:Is,apiKeyEnv:Ka("ANTIGRAVITY"),defaultModel:"gemini-2.5-flash",defaultCtx:1048576,defaultOut:65536,isGeneric:!1},grok:{platformKey:"grok",label:"Grok",logoKey:"grok",accentToken:"var(--accent-9)",accentSoftToken:"var(--accent-3)",accentBorderToken:"var(--accent-7)",engine:"openai",baseUrl:lt,piApi:"openai-completions",piBaseUrl:lt,apiKeyEnv:Ka("GROK"),defaultModel:"grok-4.5",defaultCtx:131072,defaultOut:8192,isGeneric:!1}}),ec=Object.freeze({openai:"nexusmind_openai",anthropic:"nexusmind_anthropic",gemini:"nexusmind_gemini",antigravity:"nexusmind_antigravity",grok:"nexusmind_grok"});function Dt(a,e){const t=String(a||"").trim().toLowerCase();if(t==="claude")return"anthropic";if(t==="xai")return"grok";if(t==="google"||t==="google-ai"||t==="vertex-gemini")return"gemini";if(t)return t;const o=String(e||"").trim().toLowerCase();return o.includes("antigravity")?"antigravity":o.includes("gemini")?"gemini":o.includes("claude")||o.includes("anthropic")?"anthropic":o.includes("grok")||o.includes("xai")?"grok":o.includes("openai")||o.includes("gpt")?"openai":"custom"}function gr(a){return String(a||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]+/g,"_").replace(/^_+|_+$/g,"").slice(0,40)||"group"}function wo(a,e){const t=Dt(a,e),o=mr[t];if(o)return o;const n=t==="custom"?String(e||"").trim()||"Grupo":t.charAt(0).toUpperCase()+t.slice(1),r=gr(t==="custom"?e||"custom":t).toUpperCase();return{platformKey:t,label:n,logoKey:"generic",accentToken:"var(--accent-9)",accentSoftToken:"var(--accent-3)",accentBorderToken:"var(--accent-7)",engine:"openai",baseUrl:lt,piApi:"openai-completions",piBaseUrl:lt,apiKeyEnv:Ka(`NEXUSMIND_${r}`),defaultModel:"",defaultCtx:131072,defaultOut:8192,isGeneric:!0}}function _o(a,e){const t=Dt(a.platform,a.name),o=ec[t];if(o&&!e.has(o))return e.add(o),o;const n=gr(a.name||t),r=n.startsWith("nexusmind_")?n:`nexusmind_${n}`;if(!e.has(r))return e.add(r),r;const i=`${r}_${a.id}`;return e.add(i),i}function tc(a){return typeof a!="number"||!Number.isFinite(a)||a<=0?"1x":`${Number(a.toFixed(2))}x`}function zs(a){const e=Array.isArray(a.keys)?a.keys:[],t=a.rates&&typeof a.rates=="object"?a.rates:{},o=a.localKeys&&typeof a.localKeys=="object"?a.localKeys:{},n=new Map;for(const m of e)!m||typeof m.group_id!="number"||String(m.status||"active").toLowerCase()!=="active"||n.has(m.group_id)||n.set(m.group_id,m);const r=!!a.onlyKeyedGroups&&n.size>0,i=new Map;for(const m of Array.isArray(a.groups)?a.groups:[])if(m&&typeof m.id=="number"){if(r&&!n.has(m.id))continue;i.set(m.id,m)}for(const m of e)if(m!=null&&m.group&&typeof m.group.id=="number"){if(r&&!n.has(m.group.id))continue;i.has(m.group.id)||i.set(m.group.id,m.group)}const l={openai:1,anthropic:2,antigravity:3,grok:4,gemini:5},d=Array.from(i.values()).sort((m,p)=>{const u=l[Dt(m.platform,m.name)]??99,g=l[Dt(p.platform,p.name)]??99;return u!==g?u-g:String(m.name||"").localeCompare(String(p.name||""))}),s=new Set,c=[];for(const m of d){const p=_o(m,s),u=wo(m.platform,m.name),g=n.get(m.id)||null,y=typeof o[p]=="string"?o[p].trim():"",v=typeof g?.key=="string"?g.key.trim():"",f=aa(v)?v:aa(y)?y:"",x=!!f,C=!!(g||x),h=String(m.name||u.label).trim()||u.label,N=C&&!x?`chave ${h} sem segredo neste computador`:null,b=String(m.status||"active").toLowerCase(),w=b==="active",_=w&&C;let A=null;w?C?N&&(A=N):A="Sem chave ativa vinculada a este grupo":A=`Grupo inativo na conta (${b})`;const $=t[String(m.id)],S=typeof $=="number"&&Number.isFinite($)&&$>0?$:typeof m.rate_multiplier=="number"&&Number.isFinite(m.rate_multiplier)&&m.rate_multiplier>0?m.rate_multiplier:1,L=h.toLowerCase().startsWith("nexusmind")?h:`NexusMind ${h}`;c.push({id:p,groupId:m.id,platformKey:u.platformKey,platformLabel:u.label,groupName:h,displayName:L,description:String(m.description||"").trim()||`Grupo ${h} (${u.label}) via NexusMind Gateway`,logoKey:u.logoKey,accentToken:u.accentToken,accentSoftToken:u.accentSoftToken,accentBorderToken:u.accentBorderToken,rateMultiplier:S,subscriptionType:String(m.subscription_type||"standard"),isExclusive:!!m.is_exclusive,status:b,hasActiveKey:C,hasLocalSecret:x,missingSecretWarning:N,enabled:_,disabledReason:A,activeKeyId:g?.id??null,activeKeyName:g?.name??null,defaultKey:f,defaultModel:u.defaultModel,defaultCtx:u.defaultCtx,defaultOut:u.defaultOut,engine:u.engine,baseUrl:u.baseUrl,nativeBaseUrl:u.nativeBaseUrl,piApi:u.piApi,piBaseUrl:u.piBaseUrl,apiKeyEnv:u.apiKeyEnv,isGenericPlatform:u.isGeneric,isOfflineFallback:!1})}return c}function fr(a={}){return[{id:"nexusmind_openai",platform:"openai",name:"Saldo OpenAI"},{id:"nexusmind_anthropic",platform:"anthropic",name:"Saldo Claude"},{id:"nexusmind_antigravity",platform:"antigravity",name:"Antigravity-Saldo"},{id:"nexusmind_grok",platform:"grok",name:"Grok"},{id:"nexusmind_gemini",platform:"gemini",name:"Gemini-Saldo"}].map(e=>{const t=wo(e.platform,e.name),o=typeof a[e.id]=="string"?a[e.id].trim():"",n=aa(o);return{id:e.id,groupId:null,platformKey:t.platformKey,platformLabel:t.label,groupName:e.name,displayName:`NexusMind ${e.name}`,description:`${e.name} (modo offline \u2014 sem conex\xE3o)`,logoKey:t.logoKey,accentToken:t.accentToken,accentSoftToken:t.accentSoftToken,accentBorderToken:t.accentBorderToken,rateMultiplier:1,subscriptionType:"standard",isExclusive:!1,status:"offline",hasActiveKey:n,hasLocalSecret:n,missingSecretWarning:n?null:`chave ${e.name} sem segredo neste computador`,enabled:n,disabledReason:n?null:"Sem conex\xE3o e sem chave local em auth.json",activeKeyId:null,activeKeyName:null,defaultKey:n?o:"",defaultModel:t.defaultModel,defaultCtx:t.defaultCtx,defaultOut:t.defaultOut,engine:t.engine,baseUrl:t.baseUrl,nativeBaseUrl:t.nativeBaseUrl,piApi:t.piApi,piBaseUrl:t.piBaseUrl,apiKeyEnv:t.apiKeyEnv,isGenericPlatform:t.isGeneric,isOfflineFallback:!0}})}function vr(a){const e={};for(const t of a)t!=null&&t.id&&(e[t.id]=t);return e}async function hr(a,e){var t;const o=await e.getToken(),n=zt(o,e.preferMcp);let r,i,l=null;if(n){const g=$t(a,{mcpUrl:e.mcpUrl,getToken:()=>o,storage:e.storage,timeoutMs:e.timeoutMs,now:e.now?()=>e.now().getTime():void 0}),[y,v]=await Promise.all([g.listGroups(),g.listApiKeys({page:1,page_size:100})]);r=y,i=v}else{const g=Gt(a,{baseUrl:e.baseUrl,getToken:()=>o,storage:e.storage,timeoutMs:e.timeoutMs,now:e.now}),[y,v,f]=await Promise.all([g.listAvailableGroups(),g.listApiKeys({page:1,page_size:100}),g.getUserGroupRates()]);r=y,i=v,l=f}const d=Array.isArray(r.data)?r.data:[],s=Array.isArray((t=i.data)==null?void 0:t.items)?i.data.items:[],c=l!=null&&l.data&&typeof l.data=="object"?l.data:null;if((r.status==="error"||r.status==="empty")&&d.length===0&&s.length===0)return{status:r.status==="error"?"error":"empty",data:null,fetched_at:r.fetched_at||i.fetched_at||null,source:r.source,route:n?"mcp:user_list_api_keys":"/groups/available",error:r.error||i.error};const m=e.onlyKeyedGroups!==void 0?e.onlyKeyedGroups:s.length>0,p=zs({groups:d,keys:s,rates:c,localKeys:e.localKeys,onlyKeyedGroups:m}),u=r.status==="stale"||i.status==="stale";return{status:p.length===0?"empty":u?"stale":"live",data:p,fetched_at:r.fetched_at||i.fetched_at||(e.now?e.now():new Date).toISOString(),source:r.source!=="none"?r.source:i.source,route:n?"mcp:user_list_api_keys":"/groups/available",...r.error||i.error?{error:r.error||i.error}:{}}}function $s(a){const e={};for(const t of a)t!=null&&t.id&&(e[t.id]={id:t.id,groupName:t.groupName,platform:t.platformKey,engine:t.engine,api_key_env:t.apiKeyEnv,base_url:t.baseUrl,...t.nativeBaseUrl?{native_base_url:t.nativeBaseUrl}:{},display_name:t.displayName,description:t.description,default_ctx:t.defaultCtx,default_out:t.defaultOut,default_model:t.defaultModel,pi_api:t.piApi,pi_baseUrl:t.piBaseUrl,rate_multiplier:t.rateMultiplier,enabled:t.enabled,has_active_key:t.hasActiveKey,has_local_secret:t.hasLocalSecret,missing_secret_warning:t.missingSecretWarning});return e}const Ts=`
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
`;function Fs(a,e){const t={};if(!Array.isArray(a)||!Array.isArray(e))return t;const o=new Map;for(const n of e)if(n&&typeof n.id=="number"&&Number.isFinite(n.id)&&typeof n.provider_id=="string"){const r=n.provider_id.trim();r&&o.set(n.id,r)}for(const n of a){if(!n||typeof n!="object"||String(n.status??"active").trim().toLowerCase()!=="active")continue;const r=typeof n.group_id=="number"&&Number.isFinite(n.group_id)?n.group_id:null;if(r===null)continue;const i=o.get(r);if(!i)continue;const l=typeof n.key=="string"?n.key.trim():"";l&&(t[i]||(t[i]=l))}return t}function yr(a,e){const t={};if(!e)return t;const o=a||{};for(const[n,r]of Object.entries(e)){const i=typeof r=="string"?r.trim():"";!n||!i||o[n]!==i&&(t[n]=i)}return t}async function So(a,e){var t;const o={};for(const[i,l]of Object.entries(e||{})){const d=String(i||"").trim(),s=typeof l=="string"?l.trim():"";d&&s&&(o[d]=s)}const n=Object.keys(o);if(n.length===0)return{written:0,providers:[]};if(!((t=a?.host)!=null&&t.spawn))throw new Error("ctx.host.spawn indispon\xEDvel para gravar segredos locais com 0600");const r=await a.host.spawn("python",{args:[Ts,JSON.stringify(o)]});return r&&r.exited&&await r.exited,{written:n.length,providers:n}}async function Ls(a){var e;const{apiClient:t,group:o,saveLocalKeys:n}=a,r=String(a.keyName||`Buzz ${o.name}`).trim()||`Buzz Grupo ${o.id}`,i=await t.createApiKey({name:r,group_id:o.id});if(i.status!=="live"||!i.data)return{ok:!1,providerId:o.provider_id,groupId:o.id,error:((e=i.error)==null?void 0:e.message)||`Falha ao criar chave para ${o.name}`};const l=typeof i.data.key=="string"?i.data.key.trim():"";return l?(await n({[o.provider_id]:l}),{ok:!0,keyId:i.data.id,keyName:i.data.name||r,providerId:o.provider_id,groupId:o.id}):{ok:!1,providerId:o.provider_id,groupId:o.id,error:"A API criou a chave, mas n\xE3o retornou o segredo."}}const br="nm_model_catalog_snapshot_v1",Os=5*60*1e3,Es=10*60*1e3,Wa="chave sem segredo neste computador",Ps="o Pi v\xEA as mudan\xE7as depois de reiniciar o Buzz";let xr=null;function Co(a){xr=a}function kr(){return xr}const ac=new Uint32Array([1116352408,1899447441,3049323471,3921009573,961987163,1508970993,2453635748,2870763221,3624381080,310598401,607225278,1426881987,1925078388,2162078206,2614888103,3248222580,3835390401,4022224774,264347078,604807628,770255983,1249150122,1555081692,1996064986,2554220882,2821834349,2952996808,3210313671,3336571891,3584528711,113926993,338241895,666307205,773529912,1294757372,1396182291,1695183700,1986661051,2177026350,2456956037,2730485921,2820302411,3259730800,3345764771,3516065817,3600352804,4094571909,275423344,430227734,506948616,659060556,883997877,958139571,1322822218,1537002063,1747873779,1955562222,2024104815,2227730452,2361852424,2428436474,2756734187,3204031479,3329325298]);function oc(a){if(typeof TextEncoder<"u")return new TextEncoder().encode(a);const e=[];for(let t=0;t<a.length;t++){let o=a.charCodeAt(t);o<128?e.push(o):o<2048?e.push(192|o>>6,128|o&63):e.push(224|o>>12,128|o>>6&63,128|o&63)}return new Uint8Array(e)}function nc(a){const e=oc(a),t=e.length*8,o=Math.ceil((e.length+9)/64)*64,n=new Uint8Array(o);n.set(e),n[e.length]=128;const r=new DataView(n.buffer);r.setUint32(o-8,Math.floor(t/4294967296),!1),r.setUint32(o-4,t>>>0,!1);let i=1779033703,l=3144134277,d=1013904242,s=2773480762,c=1359893119,m=2600822924,p=528734635,u=1541459225;const g=new Uint32Array(64);for(let y=0;y<o;y+=64){for(let _=0;_<16;_++)g[_]=r.getUint32(y+_*4,!1);for(let _=16;_<64;_++){const A=(g[_-15]>>>7|g[_-15]<<25)^(g[_-15]>>>18|g[_-15]<<14)^g[_-15]>>>3,$=(g[_-2]>>>17|g[_-2]<<15)^(g[_-2]>>>19|g[_-2]<<13)^g[_-2]>>>10;g[_]=g[_-16]+A+g[_-7]+$>>>0}let v=i,f=l,x=d,C=s,h=c,N=m,b=p,w=u;for(let _=0;_<64;_++){const A=(h>>>6|h<<26)^(h>>>11|h<<21)^(h>>>25|h<<7),$=h&N^~h&b,S=w+A+$+ac[_]+g[_]>>>0,L=(v>>>2|v<<30)^(v>>>13|v<<19)^(v>>>22|v<<10),R=v&f^v&x^f&x,T=L+R>>>0;w=b,b=N,N=h,h=C+S>>>0,C=x,x=f,f=v,v=S+T>>>0}i=i+v>>>0,l=l+f>>>0,d=d+x>>>0,s=s+C>>>0,c=c+h>>>0,m=m+N>>>0,p=p+b>>>0,u=u+w>>>0}return[i,l,d,s,c,m,p,u].map(y=>y.toString(16).padStart(8,"0")).join("")}function wr(a){if(a===null||typeof a!="object")return JSON.stringify(a);if(Array.isArray(a))return`[${a.map(t=>wr(t)).join(",")}]`;const e=a;return`{${Object.keys(e).sort().map(t=>`${JSON.stringify(t)}:${wr(e[t])}`).join(",")}}`}function _r(a){const e={keys:[...a.keys].sort((t,o)=>t.id-o.id).map(t=>({id:t.id,name:t.name,status:t.status,group_id:t.group_id,expires_at:t.expires_at})),groups:[...a.groups].sort((t,o)=>t.id-o.id||t.provider_id.localeCompare(o.provider_id)).map(t=>({id:t.id,provider_id:t.provider_id,name:t.name,platform:t.platform,rate_multiplier:t.rate_multiplier,has_key:t.has_key,has_local_secret:t.has_local_secret,accounts:t.accounts,models:[...t.models].sort((o,n)=>o.id.localeCompare(n.id)).map(o=>({id:o.id,price:o.price,context_window:o.context_window,max_output:o.max_output,input:[...o.input].sort(),reasoning:o.reasoning,available:o.available}))}))};return nc(wr(e))}function ca(a){if(a==null||a==="")return null;const e=Number(a);return Number.isFinite(e)?e:null}function Sr(a,e=1){const t=Number(a);return Number.isFinite(t)&&t>0?t:e}function rc(a){const e=String(a||"").trim().toLowerCase();return e==="litellm"||e==="models.dev"||e==="openrouter"||e==="override"||e==="channel"||e==="none"?e:"none"}function ic(a,e){if(!a||typeof a!="object")return{input_per_mtok:null,output_per_mtok:null,cache_read_per_mtok:null,cache_write_per_mtok:null,source:"none",effective_multiplier:e};const t=rc(a.source),o=ca(a.input_per_mtok),n=ca(a.output_per_mtok),r=ca(a.cache_read_per_mtok),i=ca(a.cache_write_per_mtok),l=Sr(a.effective_multiplier,e);return t==="none"||o===null&&n===null?{input_per_mtok:null,output_per_mtok:null,cache_read_per_mtok:null,cache_write_per_mtok:null,source:"none",effective_multiplier:l}:{input_per_mtok:o,output_per_mtok:n,cache_read_per_mtok:r,cache_write_per_mtok:i,source:t,effective_multiplier:l}}function sc(a,e){const t=String(typeof a=="string"?a:a?.id||"").trim();if(!t)return null;const o=typeof a=="object"&&a!==null?a:{},n=Array.isArray(o.input)?o.input.map(i=>String(i||"").trim()).filter(Boolean):[],r=Array.isArray(o.thinking_levels)?o.thinking_levels.map(i=>String(i||"").trim()).filter(Boolean):void 0;return{id:t,...typeof o.name=="string"&&o.name.trim()?{name:o.name.trim()}:{},price:ic(o.price,e),context_window:ca(o.context_window??o.contextWindow),max_output:ca(o.max_output??o.maxTokens),input:n,reasoning:typeof o.reasoning=="boolean"?o.reasoning:null,available:typeof o.available=="boolean"?o.available:!0,...r&&r.length>0?{thinking_levels:r}:{},...typeof o.tier=="string"&&o.tier.trim()?{tier:o.tier.trim()}:{}}}function Us(a){const e=new Map,t=new Map,o=new Map;if(!a)return{byProviderId:e,byGroupId:t,byKeyId:o};if(Array.isArray(a)){for(const n of a){const r=String(n?.secret||"").trim();r&&(n.providerId&&e.set(String(n.providerId).trim(),r),typeof n.groupId=="number"&&Number.isFinite(n.groupId)&&t.set(n.groupId,r),typeof n.keyId=="number"&&Number.isFinite(n.keyId)&&o.set(n.keyId,r))}return{byProviderId:e,byGroupId:t,byKeyId:o}}for(const[n,r]of Object.entries(a)){const i=String(r||"").trim();i&&e.set(n.trim(),i)}return{byProviderId:e,byGroupId:t,byKeyId:o}}function Ds(a,e){if(e&&String(e).trim())return String(e).trim();const t=String(a||"").trim();return t?t.length<=10?`${t.slice(0,3)}\u2026`:`${t.slice(0,6)}\u2026${t.slice(-4)}`:""}function Cr(a,e={}){const t=e.nowIso||new Date().toISOString(),o=Us(e.localKeys),n=Array.isArray(a?.keys)?a.keys:[],r=Array.isArray(a?.groups)?a.groups:[],i=new Set,l=new Map,d=[...r].sort((u,g)=>Number(u?.id??0)-Number(g?.id??0));for(const u of d){const g=Number(u?.id);if(!Number.isFinite(g))continue;const y=typeof u?.provider_id=="string"&&u.provider_id.trim()?u.provider_id.trim():null;if(y&&!i.has(y))i.add(y),l.set(g,y);else{const v=_o({id:g,name:String(u?.name||""),platform:String(u?.platform||"")},i);l.set(g,v)}}const s=n.filter(u=>u&&typeof u=="object").map(u=>{const g=Number(u.id),y=typeof u.group_id=="number"&&Number.isFinite(u.group_id)?u.group_id:null,v=y!==null?l.get(y):void 0,f=!!(o.byKeyId.has(g)||y!==null&&o.byGroupId.has(y)||v&&o.byProviderId.has(v));return{id:Number.isFinite(g)?g:0,name:String(u.name||"").trim()||`Chave #${g}`,status:String(u.status||"active").trim().toLowerCase(),key_hint:Ds(null,u.key_hint),group_id:y,expires_at:typeof u.expires_at=="string"?u.expires_at:null,has_local_secret:f}}),c=new Map;for(const u of s){if(u.group_id===null)continue;const g=c.get(u.group_id)||[];g.push(u),c.set(u.group_id,g)}const m=d.filter(u=>u&&typeof u=="object").map(u=>{const g=Number(u.id),y=String(u.name||"").trim()||`Grupo #${g}`,v=Dt(u.platform,y),f=l.get(g)||_o({id:g,name:y,platform:v},i),x=Sr(u.rate_multiplier,1),C=c.get(g)||[],h=C.some(I=>I.status==="active"),N=typeof u.has_key=="boolean"?u.has_key:h,b=!!(o.byProviderId.has(f)||o.byGroupId.has(g)||C.some(I=>I.has_local_secret)),w=N&&!b,_=w?Wa:null,A=Array.isArray(u.models)?u.models:[],$=new Map;for(const I of A){const F=sc(I,x);F&&!$.has(F.id)&&$.set(F.id,F)}const S=u.endpoints&&typeof u.endpoints=="object"?u.endpoints:{},L={openai:typeof S.openai=="string"&&S.openai.trim()?S.openai.trim():lt,anthropic:typeof S.anthropic=="string"&&S.anthropic.trim()?S.anthropic.trim():vt,...typeof S.gemini=="string"&&S.gemini.trim()?{gemini:S.gemini.trim()}:v==="gemini"?{gemini:ja}:{}},R=u.accounts&&typeof u.accounts=="object"?u.accounts:null,T=R?{active:Math.max(0,Number(R.active)||0),rate_limited:Math.max(0,Number(R.rate_limited)||0),error:Math.max(0,Number(R.error)||0)}:null;return{id:Number.isFinite(g)?g:0,provider_id:f,name:y,platform:v,rate_multiplier:x,has_key:N,has_local_secret:b,warning:_,needs_key_paste:w,endpoints:L,accounts:T,models:Array.from($.values()).sort((I,F)=>I.id.localeCompare(F.id)),keys:C}}),p=(typeof a?.hash=="string"&&a.hash.trim()?a.hash.trim():"")||_r({keys:s,groups:m});return{generated_at:typeof a?.generated_at=="string"&&a.generated_at.trim()?a.generated_at.trim():t,synced_at:t,hash:p,source:e.source??"mcp",keys:s,groups:m}}function Ga(){return{hasChanges:!1,affectsPi:!1,groupsAdded:[],groupsRemoved:[],keysAdded:[],keysRemoved:[],groupDiffs:[],totalModelsAdded:0,totalModelsRemoved:0,totalPriceChanges:0,totalUnavailable:0}}function lc(a,e){return a.input_per_mtok!==e.input_per_mtok||a.output_per_mtok!==e.output_per_mtok||a.cache_read_per_mtok!==e.cache_read_per_mtok||a.cache_write_per_mtok!==e.cache_write_per_mtok||a.source!==e.source}function Rs(a,e){if(!a){const f=e.groups.map(N=>({id:N.id,providerId:N.provider_id,name:N.name,modelCount:N.models.length})),x=e.keys.map(N=>({id:N.id,name:N.name,groupId:N.group_id})),C=e.groups.reduce((N,b)=>N+b.models.length,0),h=e.groups.reduce((N,b)=>N+b.models.filter(w=>!w.available).length,0);return{hasChanges:f.length>0||x.length>0||C>0,affectsPi:C>0||f.length>0,groupsAdded:f,groupsRemoved:[],keysAdded:x,keysRemoved:[],groupDiffs:[],totalModelsAdded:C,totalModelsRemoved:0,totalPriceChanges:0,totalUnavailable:h}}const t=new Map;for(const f of a.groups)t.set(f.id,f);const o=new Map;for(const f of e.groups)o.set(f.id,f);const n=new Map;for(const f of a.keys)n.set(f.id,f);const r=new Map;for(const f of e.keys)r.set(f.id,f);const i=[],l=[],d=[],s=[],c=[];for(const f of e.keys)n.has(f.id)||d.push({id:f.id,name:f.name,groupId:f.group_id});for(const f of a.keys)r.has(f.id)||s.push({id:f.id,name:f.name,groupId:f.group_id});let m=0,p=0,u=0,g=0;for(const f of e.groups){const x=t.get(f.id);if(!x){i.push({id:f.id,providerId:f.provider_id,name:f.name,modelCount:f.models.length}),m+=f.models.length,g+=f.models.filter($=>!$.available).length;continue}const C=new Map;for(const $ of x.models)C.set($.id,$);const h=new Map;for(const $ of f.models)h.set($.id,$);const N=[],b=[],w=[],_=[],A=[];for(const $ of f.models){const S=C.get($.id);S?(lc(S.price,$.price)&&w.push({modelId:$.id,beforeInput:S.price.input_per_mtok,afterInput:$.price.input_per_mtok,beforeOutput:S.price.output_per_mtok,afterOutput:$.price.output_per_mtok}),S.available&&!$.available?_.push($.id):!S.available&&$.available&&A.push($.id)):(N.push($.id),$.available||_.push($.id))}for(const $ of x.models)h.has($.id)||b.push($.id);(N.length>0||b.length>0||w.length>0||_.length>0||A.length>0)&&(c.push({groupId:f.id,providerId:f.provider_id,groupName:f.name,modelsAdded:N,modelsRemoved:b,priceChanges:w,becameUnavailable:_,becameAvailable:A}),m+=N.length,p+=b.length,u+=w.length,g+=_.length)}for(const f of a.groups)o.has(f.id)||(l.push({id:f.id,providerId:f.provider_id,name:f.name}),p+=f.models.length);const y=i.length>0||l.length>0||d.length>0||s.length>0||c.length>0,v=i.length>0||l.length>0||m>0||p>0||u>0||c.some(f=>f.becameUnavailable.length>0||f.becameAvailable.length>0);return{hasChanges:y,affectsPi:v,groupsAdded:i,groupsRemoved:l,keysAdded:d,keysRemoved:s,groupDiffs:c,totalModelsAdded:m,totalModelsRemoved:p,totalPriceChanges:u,totalUnavailable:g}}function qs(a){if(!a.hasChanges)return null;const e=[];for(const o of a.groupsAdded)e.push(o.modelCount>0?`+grupo ${o.name} (${o.modelCount} ${o.modelCount===1?"modelo":"modelos"})`:`+grupo ${o.name}`);for(const o of a.groupsRemoved)e.push(`-grupo ${o.name}`);for(const o of a.groupDiffs){const n=[];o.modelsAdded.length>0&&n.push(`+${o.modelsAdded.length} ${o.modelsAdded.length===1?"modelo":"modelos"}`),o.modelsRemoved.length>0&&n.push(`-${o.modelsRemoved.length} ${o.modelsRemoved.length===1?"modelo":"modelos"}`),o.priceChanges.length>0&&n.push(`${o.priceChanges.length} ${o.priceChanges.length===1?"pre\xE7o atualizado":"pre\xE7os atualizados"}`),o.becameUnavailable.length>0&&n.push(`${o.becameUnavailable.length} ${o.becameUnavailable.length===1?"indispon\xEDvel":"indispon\xEDveis"}`),o.becameAvailable.length>0&&n.push(`${o.becameAvailable.length} ${o.becameAvailable.length===1?"reativado":"reativados"}`),n.length>0&&e.push(`${o.groupName}: ${n.join(", ")}`)}if(e.length===0&&(a.keysAdded.length>0&&e.push(`+${a.keysAdded.length} ${a.keysAdded.length===1?"chave":"chaves"}`),a.keysRemoved.length>0&&e.push(`-${a.keysRemoved.length} ${a.keysRemoved.length===1?"chave":"chaves"}`)),e.length===0)return null;const t=e.slice(0,3).join(" \xB7 ")+(e.length>3?` (+${e.length-3})`:"");return a.affectsPi?`${t} \u2014 ${Ps}`:t}function Bs(a,e={}){const t=[];for(const o of a.groups){if(!o.models||o.models.length===0)continue;const n=Dt(o.platform,o.name)==="anthropic",r=n?"anthropic-messages":"openai-completions",i=n?o.endpoints.anthropic||vt:o.endpoints.openai||lt,l=o.models.filter(s=>s.available!==!1).map(s=>{const c={id:s.id,name:s.name||s.id};return typeof s.context_window=="number"&&Number.isFinite(s.context_window)&&s.context_window>0&&(c.contextWindow=s.context_window),typeof s.max_output=="number"&&Number.isFinite(s.max_output)&&s.max_output>0&&(c.maxTokens=s.max_output),typeof s.reasoning=="boolean"&&(c.reasoning=s.reasoning),Array.isArray(s.thinking_levels)&&s.thinking_levels.length>0&&(c.thinkingLevels=[...s.thinking_levels]),Array.isArray(s.input)&&s.input.length>0&&(c.input=[...s.input]),s.price.source!=="none"&&s.price.input_per_mtok!==null&&s.price.output_per_mtok!==null&&(c.cost={input:s.price.input_per_mtok,output:s.price.output_per_mtok,...s.price.cache_read_per_mtok!==null?{cacheRead:s.price.cache_read_per_mtok}:{},...s.price.cache_write_per_mtok!==null?{cacheWrite:s.price.cache_write_per_mtok}:{}}),typeof s.tier=="string"&&s.tier.trim()&&(c.tier=s.tier.trim()),c});if(l.length===0)continue;const d=o.name.toLowerCase().startsWith("nexusmind")?o.name:`NexusMind ${o.name}`;t.push({id:o.provider_id,name:d,api:r,baseUrl:i,models:l})}return{version:1,generatedAt:a.generated_at,source:e.sourceVersion||"nexusmind-buzz-plugin",providers:t}}function js(a){const e={};for(const t of a.groups){if(!t.models||t.models.length===0)continue;const o=wo(t.platform,t.name),n=o.engine,r=n==="anthropic"?t.endpoints.anthropic||vt:t.endpoints.openai||lt,i=t.models.filter(d=>d.available!==!1).map(d=>{const s={name:d.id};return typeof d.context_window=="number"&&Number.isFinite(d.context_window)&&d.context_window>0&&(s.context_limit=d.context_window),d.price.source!=="none"&&d.price.input_per_mtok!==null&&d.price.output_per_mtok!==null&&(s.input_token_cost=d.price.input_per_mtok/1e6,s.output_token_cost=d.price.output_per_mtok/1e6),s});if(i.length===0)continue;const l=t.name.toLowerCase().startsWith("nexusmind")?t.name:`NexusMind ${t.name}`;e[`custom_${t.provider_id}`]={name:`custom_${t.provider_id}`,engine:n,display_name:l,description:`Grupo ${t.name} (${o.label}) via NexusMind Gateway`,api_key_env:o.apiKeyEnv,base_url:r,models:i,supports_streaming:!0,requires_auth:!0}}return e}function dc(a,e={}){return async({piCatalog:t,gooseProviders:o})=>{var n;if(!((n=a?.host)!=null&&n.writeFile))return{piWritten:!1,gooseWritten:!1,piPath:null,goosePaths:[]};const r=`${(e.piAgentDir||"~/.pi/agent/extensions/nexusmind").replace(/\/+$/,"")}/catalog.json`,i=e.gooseConfigDir||"~/.config/goose/custom_providers";let l=!1,d=!1;const s=[];try{await a.host.writeFile(r,`${JSON.stringify(t,null,2)}
`),l=!0}catch(c){return{piWritten:!1,gooseWritten:!1,piPath:r,goosePaths:s,error:c!=null&&c.message?String(c.message):"Falha ao gravar catalog.json do Pi"}}try{for(const[c,m]of Object.entries(o)){const p=`${i.replace(/\/+$/,"")}/${c}.json`;await a.host.writeFile(p,`${JSON.stringify(m,null,2)}
`),s.push(p)}d=s.length>0}catch(c){return{piWritten:l,gooseWritten:!1,piPath:r,goosePaths:s,error:c!=null&&c.message?String(c.message):"Falha ao gravar provedores Goose"}}return{piWritten:l,gooseWritten:d,piPath:r,goosePaths:s}}}function uc(){try{if(typeof localStorage<"u"&&localStorage)return localStorage}catch{}return null}function cc(a){if(!a)return null;try{const e=a.getItem(br);if(!e)return null;const t=JSON.parse(e);if(t&&typeof t=="object"&&typeof t.hash=="string"&&Array.isArray(t.groups))return t}catch{}return null}function Nr(a,e){if(a)try{a.setItem(br,JSON.stringify(e))}catch{}}async function pc(a,e,t,o){var n,r,i,l;const[d,s]=await Promise.all([e.listApiKeys({page:1,page_size:100},{bypassCache:!0}),e.listGroups({bypassCache:!0})]),c=Array.isArray((n=d.data)==null?void 0:n.items)?d.data.items:[],m=Array.isArray(s.data)?s.data:[];if(d.status==="error"&&s.status==="error"&&c.length===0&&m.length===0)return{ok:!1,error:((r=d.error)==null?void 0:r.message)||((i=s.error)==null?void 0:i.message)||"Falha ao carregar chaves e grupos no fallback"};const p=new Map;for(const h of m)h&&typeof h.id=="number"&&p.set(h.id,h);for(const h of c)h!=null&&h.group&&typeof h.group.id=="number"&&!p.has(h.group.id)?p.set(h.group.id,h.group):typeof h?.group_id=="number"&&!p.has(h.group_id)&&p.set(h.group_id,{id:h.group_id,name:h.name||`Grupo #${h.group_id}`,description:"",platform:"",rate_multiplier:1,is_exclusive:!1,status:"active",subscription_type:"standard",daily_limit_usd:null,weekly_limit_usd:null,monthly_limit_usd:null});const u=Us(t),g=new Set,y=Array.from(p.values()).sort((h,N)=>h.id-N.id),v=[],f=[],x={};for(const h of y){const N=Dt(h.platform,h.name),b=_o(h,g),w=Sr(h.rate_multiplier,1),_=c.filter(F=>F&&F.group_id===h.id);let A=u.byProviderId.get(b)||u.byGroupId.get(h.id)||"";const $=_.map(F=>{const k=String(F.status||"active").toLowerCase()==="active"&&typeof F.key=="string"&&F.key.trim()?F.key.trim():"",B=u.byKeyId.get(F.id)||k||A;k&&!x[b]&&(x[b]=k),!A&&B&&(A=B);const E={id:F.id,name:String(F.name||`Chave #${F.id}`),status:String(F.status||"active").toLowerCase(),key_hint:Ds(F.key,F.key_hint),group_id:h.id,expires_at:typeof F.expires_at=="string"?F.expires_at:null,has_local_secret:!!B};return v.push(E),E}),S=$.some(F=>F.status==="active")||!!A,L=!!A,R=S&&!L,T=R?Wa:null;let I=[];if(L&&(l=a?.host)!=null&&l.request)try{const F=await a.host.request({url:`${lt}/models`,method:"GET",headers:{Authorization:`Bearer ${A}`,Accept:"application/json","User-Agent":"BuzzDesktop/2.3"},timeoutMs:12e3});if(F.status>=200&&F.status<300&&F.body){const k=JSON.parse(F.body),B=Array.isArray(k?.data)?k.data:Array.isArray(k)?k:[],E=new Set;for(const Q of B){const M=String(typeof Q=="string"?Q:Q?.id||"").trim();!M||E.has(M)||(E.add(M),I.push({id:M,price:{input_per_mtok:null,output_per_mtok:null,cache_read_per_mtok:null,cache_write_per_mtok:null,source:"none",effective_multiplier:w},context_window:ca(Q?.context_window??Q?.context_length),max_output:ca(Q?.max_output??Q?.max_completion_tokens),input:Array.isArray(Q?.input)?Q.input:[],reasoning:typeof Q?.reasoning=="boolean"?Q.reasoning:null,available:!0}))}I.sort((Q,M)=>Q.id.localeCompare(M.id))}}catch{}f.push({id:h.id,provider_id:b,name:String(h.name||`Grupo #${h.id}`).trim(),platform:N,rate_multiplier:w,has_key:S,has_local_secret:L,warning:T,needs_key_paste:R,endpoints:{openai:lt,anthropic:vt,...N==="gemini"?{gemini:ja}:{}},accounts:null,models:I,keys:$})}const C=_r({keys:v,groups:f});return{ok:!0,snapshot:{generated_at:o,synced_at:o,hash:C,source:"fallback",keys:v,groups:f},discoveredSecrets:x}}function pa(a){const e=a!==void 0?a:xr;return!e||!Array.isArray(e.groups)?[]:e.groups}function No(a,e){const t=pa(e).find(o=>{if(typeof a=="number")return o.id===a;const n=String(a||"").trim().toLowerCase();return o.provider_id.toLowerCase()===n||o.name.toLowerCase()===n||String(o.id)===n});return t?t.models:[]}function Mr(a,e,t){const o=String(a||"").trim();if(!o)return null;if(e!=null&&e!==""){const n=No(e,t).find(r=>r.id===o);return n?n.price:null}for(const n of pa(t)){const r=n.models.find(i=>i.id===o);if(r)return r.price}return null}function Mo(a,e={}){return(a||[]).map(t=>{var o,n,r;const i=wo(t.platform,t.name),l=t.keys.find(p=>p.status==="active")||t.keys[0]||null,d=typeof e[t.provider_id]=="string"?e[t.provider_id].trim():"",s=t.has_key,c=t.has_key?t.warning||null:"Sem chave ativa vinculada a este grupo",m=t.name.toLowerCase().startsWith("nexusmind")?t.name:`NexusMind ${t.name}`;return{id:t.provider_id,groupId:t.id,platformKey:i.platformKey,platformLabel:i.label,groupName:t.name,displayName:m,description:`Grupo ${t.name} (${i.label}) \xB7 ${t.models.length} modelos`,logoKey:i.logoKey,accentToken:i.accentToken,accentSoftToken:i.accentSoftToken,accentBorderToken:i.accentBorderToken,rateMultiplier:t.rate_multiplier,subscriptionType:"standard",isExclusive:!1,status:"active",hasActiveKey:t.has_key,enabled:s,disabledReason:c,activeKeyId:l?.id??null,activeKeyName:l?.name??null,defaultKey:d,defaultModel:((o=t.models[0])==null?void 0:o.id)||i.defaultModel,defaultCtx:((n=t.models[0])==null?void 0:n.context_window)||i.defaultCtx,defaultOut:((r=t.models[0])==null?void 0:r.max_output)||i.defaultOut,engine:i.engine,baseUrl:t.endpoints.openai||i.baseUrl,nativeBaseUrl:t.endpoints.gemini||i.nativeBaseUrl,piApi:i.piApi,piBaseUrl:i.piApi==="anthropic-messages"?t.endpoints.anthropic||i.piBaseUrl:t.endpoints.openai||i.piBaseUrl,apiKeyEnv:i.apiKeyEnv,isGenericPlatform:i.isGeneric,isOfflineFallback:!1,hasLocalSecret:!!d,missingSecretWarning:t.needs_key_paste?t.warning||`chave ${t.name} sem segredo neste computador`:null}})}function Ks(a,e={}){const t=e.storage!==void 0?e.storage:uc(),o=e.staleMs??Os,n=e.pollIntervalMs??Es,r=e.now??(()=>Date.now()),i=e.targetWriter??dc(a,{piAgentDir:e.piAgentDir,gooseConfigDir:e.gooseConfigDir}),l=e.mcpClient??$t(a,{mcpUrl:e.mcpUrl,getToken:e.getToken??(()=>null),storage:t,now:r});let d=cc(t);d&&Co(d);let s=null,c=null;const m=new Set,p=h=>{for(const N of m)try{N(h)}catch{}},u=()=>{if(!(d!=null&&d.synced_at))return!0;const h=Date.parse(d.synced_at);return Number.isFinite(h)?r()-h>=o:!0};async function g(h={}){var N,b,w;const _=!!h.force,A=h.reason??(_?"manual":"open");if(A==="open"&&!_&&d&&!u())return{status:"fresh",reason:A,source:"cache",unchanged:!0,filesWritten:!1,snapshot:d,diff:Ga(),banner:null,writeResult:null};const $=new Date(r()).toISOString(),S=e.getLocalKeys?await Promise.resolve(e.getLocalKeys()).catch(()=>({})):{},L=Array.isArray(S)?Object.fromEntries(S.filter(U=>U?.providerId&&U?.secret).map(U=>[String(U.providerId).trim(),String(U.secret).trim()])):{...S||{}},R=async U=>{var q;const ie=yr(L,U);if(Object.keys(ie).length===0)return L;try{e.saveLocalKeys?await e.saveLocalKeys(ie):(q=a?.host)!=null&&q.spawn&&await So(a,ie),Object.assign(L,ie)}catch{}return L},T=async U=>{if(!e.fetchAccountKeys||!Array.isArray(U)||U.length===0)return!1;const q=await e.fetchAccountKeys().catch(()=>null);if(!Array.isArray(q)||q.length===0)return!1;const ie=Fs(q,U);return Object.keys(yr(L,ie)).length===0?!1:(await R(ie),!0)},I=d,F=!_&&I!=null&&I.hash?I.hash:void 0;let k=null,B=!1;if(e.forceFallback)B=!0;else{const U=await l.getModelCatalog(F?{if_none_match:F}:{},{bypassCache:!0});if(U.status==="live"&&U.data){const q=U.data;if(q&&typeof q=="object"&&q.unchanged===!0&&I){const D=await T(I.groups)?I.groups.map(de=>{const _e=de.has_local_secret||!!L[de.provider_id],j=de.has_key&&!_e;return{...de,has_local_secret:_e,needs_key_paste:j,warning:j?Wa:null}}):I.groups,Y={...I,groups:D,synced_at:$};d=Y,Co(Y),Nr(t,Y);const te={status:"unchanged",reason:A,source:"mcp",unchanged:!0,filesWritten:!1,snapshot:Y,diff:Ga(),banner:null,writeResult:null};return p(te),te}const ie=Cr(q,{localKeys:S,nowIso:$,source:"mcp"});k=await T(ie.groups)?Cr(q,{localKeys:L,nowIso:$,source:"mcp"}):ie}else if(U.status==="error"&&Ju((N=U.error)==null?void 0:N.http_status,(b=U.error)==null?void 0:b.message))B=!0;else{const q={status:"error",reason:A,source:"none",unchanged:!0,filesWritten:!1,snapshot:I,diff:Ga(),banner:null,writeResult:null,error:((w=U.error)==null?void 0:w.message)||"Falha ao sincronizar cat\xE1logo via MCP"};return p(q),q}}if(B){const U=await pc(a,l,S,$);if(!U.ok){const q={status:"error",reason:A,source:"none",unchanged:!0,filesWritten:!1,snapshot:I,diff:Ga(),banner:null,writeResult:null,error:U.error};return p(q),q}await R(U.discoveredSecrets),await T(U.snapshot.groups)||Object.keys(U.discoveredSecrets).length>0?k={...U.snapshot,groups:U.snapshot.groups.map(q=>{const ie=q.has_local_secret||!!L[q.provider_id],D=q.has_key&&!ie;return{...q,has_local_secret:ie,needs_key_paste:D,warning:D?Wa:null}})}:k=U.snapshot}if(!k){const U={status:"error",reason:A,source:"none",unchanged:!0,filesWritten:!1,snapshot:I,diff:Ga(),banner:null,writeResult:null,error:"Cat\xE1logo vazio ou inv\xE1lido"};return p(U),U}if(I&&I.hash===k.hash){const U={...I,synced_at:$};d=U,Co(U),Nr(t,U);const q={status:"unchanged",reason:A,source:k.source,unchanged:!0,filesWritten:!1,snapshot:U,diff:Ga(),banner:null,writeResult:null};return p(q),q}const E=Rs(I,k),Q=Bs(k,{sourceVersion:e.sourceVersion}),M=js(k),P=await i({snapshot:k,piCatalog:Q,gooseProviders:M});d=k,Co(k),Nr(t,k);const H=qs(E),ne={status:"updated",reason:A,source:k.source,unchanged:!1,filesWritten:!!(P!=null&&P.piWritten||P!=null&&P.gooseWritten),snapshot:k,diff:E,banner:H,writeResult:P,...P!=null&&P.error?{error:P.error}:{}};return p(ne),ne}function y(h={}){return s||(s=g(h).finally(()=>{s=null}),s)}function v(){return f(),y({force:!1,reason:"open"}),c=setInterval(()=>{y({force:!1,reason:"interval"})},n),()=>f()}function f(){c!==null&&(clearInterval(c),c=null)}function x(){return y({force:!0,reason:"key_change"})}function C(h){return m.add(h),()=>{m.delete(h)}}return{sync:y,startAutoRefresh:v,stopAutoRefresh:f,notifyKeyChanged:x,subscribe:C,isStale:u,getSnapshot:()=>d,groupsWithModels:()=>pa(d),modelsByGroup:h=>No(h,d),priceOf:(h,N)=>Mr(h,N,d)}}const Ws="https://nexusmind.digital/api/v1",Gs="nexusmind_channel_monitor_v2_cache:",Vs=[{value:"90m",label:"90 min"},{value:"24h",label:"24 h"},{value:"7d",label:"7 dias"},{value:"30d",label:"30 dias"}];function Va(a,e){const t=new URLSearchParams;if(a!=null&&a.range&&t.set("range",a.range),a!=null&&a.platforms&&a.platforms.length>0){const n=a.platforms.map(r=>r.trim()).filter(Boolean);n.length>0&&t.set("platform",n.join(","))}if(a!=null&&a.models&&a.models.length>0){const n=a.models.map(r=>r.trim()).filter(Boolean);n.length>0&&t.set("model",n.join(","))}if(a!=null&&a.group_ids&&a.group_ids.length>0){const n=a.group_ids.filter(r=>Number.isInteger(r)&&r>0);n.length>0&&t.set("group_id",n.join(","))}e&&t.set("group_by",e);const o=t.toString();return o?`?${o}`:""}function mc(a){var e,t;try{const o=(t=(e=globalThis?.localStorage)==null?void 0:e.getItem)==null?void 0:t.call(e,a);if(!o)return null;const n=JSON.parse(o);return n&&typeof n=="object"&&"data"in n&&typeof n.fetched_at=="string"?n:null}catch{return null}}function gc(a,e,t){var o,n;try{(n=(o=globalThis?.localStorage)==null?void 0:o.setItem)==null||n.call(o,a,JSON.stringify({data:e,fetched_at:t}))}catch{}}function fc(a){if(!a||!a.trim())return{ok:!1,error:"Resposta vazia do gateway"};let e;try{e=JSON.parse(a)}catch{return{ok:!1,error:"JSON inv\xE1lido retornado pelo gateway"}}if(e&&typeof e=="object"&&"code"in e){if(e.code!==0){const t=e.message||e.reason||`Erro API (code=${e.code})`;return{ok:!1,error:String(t)}}return{ok:!0,data:e.data}}return{ok:!0,data:e}}async function Ao(a,e,t,o,n,r){var i;const l=(r!=null&&r.now?r.now():new Date).toISOString(),d=`${(r?.baseUrl||Ws).replace(/\/+$/,"")}/channel-monitor-v2/${t}${o}`,s=r?.useCache!==!1,c=`${Gs}${t}${o}`,m=(g,y)=>{if(s){const v=mc(c);if(v&&v.data!==null&&v.data!==void 0)return{status:"stale",data:v.data,fetched_at:v.fetched_at,http_status:y,error:g,source:"cache"}}return{status:"error",data:null,fetched_at:l,http_status:y,error:g,source:"none"}},p=String(e||"").trim();if(!p)return m("Token de autentica\xE7\xE3o ausente");const u=a?.host;if(!u||typeof u.request!="function")return m("ctx.host.request indispon\xEDvel neste runtime");try{const g=await u.request({url:d,method:"GET",headers:{Authorization:`Bearer ${p}`,Accept:"application/json","User-Agent":"BuzzDesktop/NexusMindQualityV2"},timeoutMs:r?.timeoutMs??12e3}),y=Number(g?.status||0),v=typeof g?.body=="string"?g.body:"";if(y<200||y>=300){let C=`HTTP ${y||"ERR"}`;try{const h=v?JSON.parse(v):null,N=h?.message||((i=h?.error)==null?void 0:i.message)||h?.reason;N&&(C=`HTTP ${y}: ${String(N)}`)}catch{}return m(C,y||void 0)}const f=fc(v);if(!f.ok)return m(f.error,y);const x=f.data;return x==null||n(x)?{status:"empty",data:x??null,fetched_at:l,http_status:y,source:"channel-monitor-v2"}:(s&&gc(c,x,l),{status:"live",data:x,fetched_at:l,http_status:y,source:"channel-monitor-v2"})}catch(g){const y=g!=null&&g.message?String(g.message):String(g||"Falha de rede");return m(y)}}function vc(a){var e,t,o,n,r,i;if(!a||typeof a!="object")return!0;const l=Array.isArray(a.trend)&&a.trend.length>0,d=a.metrics,s=typeof d?.success_rate=="number"&&(d.success_rate>0||typeof d.error_rate=="number"&&d.error_rate>0),c=((e=d?.ttft)==null?void 0:e.p50_ms)!==null&&((t=d?.ttft)==null?void 0:t.p50_ms)!==void 0||((o=d?.duration)==null?void 0:o.p50_ms)!==null&&((n=d?.duration)==null?void 0:n.p50_ms)!==void 0,m=((r=a.health)==null?void 0:r.score)!==null&&((i=a.health)==null?void 0:i.score)!==void 0;return!l&&!s&&!c&&!m}async function Hs(a,e,t,o){const n=Va(t);return Ao(a,e,"dimensions",n,r=>(!Array.isArray(r?.platforms)||r.platforms.length===0)&&(!Array.isArray(r?.groups)||r.groups.length===0)&&(!Array.isArray(r?.models)||r.models.length===0),o)}async function Qs(a,e,t,o){const n=Va(t);return Ao(a,e,"snapshot",n,vc,o)}async function Ar(a,e,t,o){const n=Va(t);return Ao(a,e,"models",n,r=>!Array.isArray(r?.items)||r.items.length===0,o)}async function Xs(a,e,t,o="platform_model",n){const r=Va(t,o);return Ao(a,e,"matrix",r,i=>!Array.isArray(i?.items)||i.items.length===0,n)}async function Js(a,e,t,o){const n=Va(t);return Ao(a,e,"errors",n,r=>!Array.isArray(r?.items)||r.items.length===0,o)}async function Ir(a,e,t,o="platform_model",n){if(Yo(e)){const c={status:"empty",data:null,fetched_at:(n!=null&&n.now?n.now():new Date).toISOString(),source:"none"};return{dimensions:c,snapshot:c,models:c,matrix:c,errors:c}}const[r,i,l,d,s]=await Promise.all([Hs(a,e,t,n),Qs(a,e,t,n),Ar(a,e,t,n),Xs(a,e,t,o,n),Js(a,e,t,n)]);return{dimensions:r,snapshot:i,models:l,matrix:d,errors:s}}function ma(a){if(typeof a!="number"||!Number.isFinite(a))return null;const e=a<=1&&a>=0?a*100:a;return Math.max(0,Math.min(100,e))}function zr(a){const e=ma(a);return e===null?"\u2014":`${e.toFixed(1)}%`}function $r(a){const e=ma(a);return e===null?"\u2014":`${e.toFixed(2)}%`}function ht(a){return typeof a!="number"||!Number.isFinite(a)?"\u2014":a>=1e3?`${(a/1e3).toFixed(2)}s`:`${Math.round(a)}ms`}function un(a,e=Date.now()){if(!a)return"\u2014";const t=Date.parse(a);if(!Number.isFinite(t))return"\u2014";const o=Math.max(0,Math.floor((e-t)/1e3));if(o<10)return"agora";if(o<60)return`h\xE1 ${o}s`;const n=Math.floor(o/60);if(n<60)return`h\xE1 ${n}min`;const r=Math.floor(n/60);return r<24?`h\xE1 ${r}h`:`h\xE1 ${Math.floor(r/24)}d`}function Ys(a,e){var t,o,n,r,i,l;const d=e||{},s=new Map;for(const[p,u]of Object.entries(d))u&&u.model&&(s.set(p.toLowerCase(),u),s.set(u.model.toLowerCase(),u));const c=new Set,m=[];for(const p of a||[]){if(!(p!=null&&p.model))continue;const u=d[p.model]||s.get(p.model.toLowerCase())||null;u!=null&&u.model&&c.add(u.model.toLowerCase());const g=p.metrics,y=typeof g?.success_rate=="number"&&(g.success_rate>0||typeof g.error_rate=="number"&&g.error_rate>0||g.request_count>0);m.push({key:`${p.platform||"unknown"}::${p.model}`,platform:p.platform||"\u2014",model:p.model,availabilityPct:y?ma(g.success_rate):null,errorRatePct:y?ma(g.error_rate):null,ttftP50Ms:typeof((t=g?.ttft)==null?void 0:t.p50_ms)=="number"?g.ttft.p50_ms:null,ttftP95Ms:typeof((o=g?.ttft)==null?void 0:o.p95_ms)=="number"?g.ttft.p95_ms:null,durationP50Ms:typeof((n=g?.duration)==null?void 0:n.p50_ms)=="number"?g.duration.p50_ms:null,durationP95Ms:typeof((r=g?.duration)==null?void 0:r.p95_ms)=="number"?g.duration.p95_ms:null,healthBand:((i=p.health)==null?void 0:i.overall)||"unknown",healthScore:typeof((l=p.health)==null?void 0:l.score)=="number"?p.health.score:null,hasGatewayData:!0,bench:u})}for(const p of Object.values(d))p!=null&&p.model&&(c.has(p.model.toLowerCase())||m.push({key:`bench::${p.model}`,platform:p.group?p.group.replace(/^nexusmind_/,""):"local",model:p.model,availabilityPct:null,errorRatePct:null,ttftP50Ms:null,ttftP95Ms:null,durationP50Ms:null,durationP95Ms:null,healthBand:"unknown",healthScore:null,hasGatewayData:!1,bench:p}));return m}function Zs(a){const e=a.platform||"unknown";return a.group_name?`${e} \xB7 ${a.group_name}`:a.group_id?`${e} #${a.group_id}`:e}function el(a){const e=new Set,t=new Set,o={};for(const n of a?.items||[]){const r=Zs(n),i=n.model||"(todos)";e.add(r),t.add(i),o[r]||(o[r]={}),o[r][i]=n}return{channels:Array.from(e).sort((n,r)=>n.localeCompare(r)),models:Array.from(t).sort((n,r)=>n.localeCompare(r)),cells:o}}const tl="overview_snapshot_v1";function al(a){const e=ws(a,tl);return e!=null&&e.data?{snapshot:e.data,fetched_at:e.fetched_at}:null}function Tr(a,e){pr(a,tl,e,e.generatedAt,"overview:snapshot")}const hc=["janeiro","fevereiro","mar\xE7o","abril","maio","junho","julho","agosto","setembro","outubro","novembro","dezembro"],yc=["jan","fev","mar","abr","mai","jun","jul","ago","set","out","nov","dez"];function Ke(a){if(typeof a=="number"&&Number.isFinite(a))return a;if(typeof a=="string"&&a.trim()!==""){const e=Number(a);if(Number.isFinite(e))return e}return null}function Ia(a){const e=Ke(a);if(e===null)return"\u2014";const t=Math.abs(e),o=new Intl.NumberFormat("pt-BR",{minimumFractionDigits:2,maximumFractionDigits:2}).format(t);return e<0?`-US$ ${o}`:`US$ ${o}`}function oa(a){const e=Ke(a);return e===null?"\u2014":new Intl.NumberFormat("pt-BR",{maximumFractionDigits:0}).format(Math.round(e))}function cn(a){const e=Ke(a);if(e===null)return"\u2014";const t=Math.abs(e),o=e<0?"-":"";return t>=1e9?`${o}${new Intl.NumberFormat("pt-BR",{maximumFractionDigits:2}).format(t/1e9)}B`:t>=1e6?`${o}${new Intl.NumberFormat("pt-BR",{maximumFractionDigits:1}).format(t/1e6)}M`:t>=1e3?`${o}${new Intl.NumberFormat("pt-BR",{maximumFractionDigits:1}).format(t/1e3)}k`:oa(e)}function pn(a){const e=Ke(a);return e===null||e<0?"\u2014":e>=1e3?`${new Intl.NumberFormat("pt-BR",{minimumFractionDigits:1,maximumFractionDigits:1}).format(e/1e3)} s`:`${Math.round(e)} ms`}function Io(a,e=1){const t=Ke(a);return t===null?"\u2014":`${new Intl.NumberFormat("pt-BR",{minimumFractionDigits:e,maximumFractionDigits:e}).format(t)}%`}function Fr(a){const e=a.getUTCDate(),t=hc[a.getUTCMonth()]??"";return`${e} de ${t}`}function bc(a){const e=/^(\d{4})-(\d{2})-(\d{2})/.exec(String(a||"").trim());if(!e)return String(a||"");const t=Number(e[3]),o=Number(e[2])-1,n=yc[o]??e[2];return`${t} ${n}`}function ol(a){const e=new Date(a),t=e.getUTCFullYear(),o=String(e.getUTCMonth()+1).padStart(2,"0"),n=String(e.getUTCDate()).padStart(2,"0");return`${t}-${o}-${n}`}function xc(a,e){const t=/^(\d{4})-(\d{2})-(\d{2})/.exec(a);if(!t)return a;const o=Date.UTC(Number(t[1]),Number(t[2])-1,Number(t[3]));return ol(o+e*864e5)}function za(a,e){const t=e?.http_status??null,o=String(e?.message||"").trim();return Ma(t,o)||o===Nt?Nt:t===403?`N\xE3o foi poss\xEDvel carregar ${a}: sem permiss\xE3o (HTTP 403).`:typeof t=="number"&&t>0?`N\xE3o foi poss\xEDvel carregar ${a}: HTTP ${t}.`:o?`N\xE3o foi poss\xEDvel carregar ${a}: ${o}.`:`N\xE3o foi poss\xEDvel carregar ${a}.`}function Lr(a,e){if(!Array.isArray(a)||a.length===0)return[];const t=new Map;for(const o of a){const n=String(o?.date||"").slice(0,10);if(!/^\d{4}-\d{2}-\d{2}$/.test(n)||n>e)continue;const r=Math.max(0,Ke(o.actual_cost)??Ke(o.cost)??0),i=Math.max(0,Ke(o.total_tokens)??(Ke(o.input_tokens)??0)+(Ke(o.output_tokens)??0)),l=Math.max(0,Ke(o.requests)??0),d=t.get(n);d?(d.cost+=r,d.tokens+=i,d.requests+=l):t.set(n,{date:n,labelShort:bc(n),cost:r,tokens:i,requests:l,isPartialToday:n===e})}return Array.from(t.values()).sort((o,n)=>o.date.localeCompare(n.date))}function Or(a,e,t=7){const o=a.filter(p=>!p.isPartialToday&&p.date<e).sort((p,u)=>p.date.localeCompare(u.date));if(o.length===0)return{avgDailyCost:null,avgDailyTokens:null,avgDailyRequests:null,completeDaysUsed:0,hasHistory:!1};const n=o.slice(-Math.max(1,t)),r=n.length,i=n.reduce((p,u)=>p+u.cost,0),l=n.reduce((p,u)=>p+u.tokens,0),d=n.reduce((p,u)=>p+u.requests,0),s=i/r,c=l/r,m=d/r;return{avgDailyCost:s,avgDailyTokens:c,avgDailyRequests:m,completeDaysUsed:r,hasHistory:s>0}}function Er(a,e,t=Date.now()){if(a===null||!Number.isFinite(a))return{days:null,avgDailyCost:e,estimatedDateLabel:null,sentence:"Ainda sem hist\xF3rico para estimar a dura\xE7\xE3o do saldo",hasHistory:!1};if(e===null||!Number.isFinite(e)||e<=0)return{days:null,avgDailyCost:null,estimatedDateLabel:null,sentence:"Ainda sem hist\xF3rico para estimar a dura\xE7\xE3o do saldo",hasHistory:!1};const o=Math.max(0,a)/e,n=Math.floor(o),r=Ia(e);if(n<=0)return{days:0,avgDailyCost:e,estimatedDateLabel:Fr(new Date(t)),sentence:`No ritmo dos \xFAltimos 7 dias (${r}/dia), o saldo deve se esgotar hoje.`,hasHistory:!0};const i=new Date(t+n*864e5),l=Fr(i),d=n===1?"dia":"dias";return{days:n,avgDailyCost:e,estimatedDateLabel:l,sentence:`No ritmo dos \xFAltimos 7 dias (${r}/dia), dura cerca de ${oa(n)} ${d} \u2014 at\xE9 ${l}.`,hasHistory:!0}}const kc=2*60*60*1e3,wc=24*60*60*1e3;function $a(a,e,t=!0,o=new Date){const n=o instanceof Date?o:new Date(o);if(!Number.isFinite(n.getTime()))return{pct:null,label:"",tone:"neutral"};const r=((n.getHours()*60+n.getMinutes())*60+n.getSeconds())*1e3+n.getMilliseconds();if(r<kc)return{pct:null,label:"",tone:"neutral"};if(a===null||e===null||!Number.isFinite(a)||!Number.isFinite(e)||e<=0)return{pct:null,label:"",tone:"neutral"};const i=Math.min(1,r/wc),l=e*i;if(l<=0)return{pct:null,label:"",tone:"neutral"};const d=(a-l)/l*100,s=Math.round(d),c=`${s>0?"+":s<0?"\u2212":""}${Math.abs(s)}% contra o mesmo hor\xE1rio`;let m="neutral";return t?m=s<=0?"ok":"warn":m=s>=0?"ok":"warn",{pct:d,label:c,tone:m}}function Pr(a){var e,t,o;const n=new Map,r=(u,g)=>{const y=String(g||u).trim()||u,v=y.toLowerCase();let f=n.get(v);return f||(f={id:u,name:y,costUsd:0,requests:0,tokens:0},n.set(v,f)),f};if(Array.isArray(a.snapshotGroups)&&a.snapshotGroups.length>0)for(const u of a.snapshotGroups){const g=String(u.group_name||(u.group_id?`Grupo #${u.group_id}`:"Sem grupo")).trim(),y=r(String(u.group_id??g),g);y.costUsd+=Math.max(0,Ke(u.actual_cost)??Ke(u.cost)??0),y.requests+=Math.max(0,Ke(u.requests)??0),y.tokens+=Math.max(0,Ke(u.total_tokens)??0)}else if(Array.isArray(a.apiKeys)&&a.apiKeys.length>0&&(e=a.apiKeysUsage)!=null&&e.stats)for(const u of a.apiKeys){const g=String(((t=u.group)==null?void 0:t.name)||(u.group_id?`Grupo #${u.group_id}`:u.name||`Chave #${u.id}`)),y=r(String(u.group_id??u.id),g),v=a.apiKeysUsage.stats[String(u.id)];v&&(y.costUsd+=Math.max(0,Ke(v.total_actual_cost)??0))}if(Array.isArray(a.catalogGroups))for(const u of a.catalogGroups){const g=String(u?.name||"").trim();g&&r(String(u.id??u.provider_id??g),g)}if(Array.isArray(a.apiKeys))for(const u of a.apiKeys)(o=u.group)!=null&&o.name&&r(String(u.group_id??u.group.id??u.group.name),u.group.name);if(Array.isArray(a.availableChannels))for(const u of a.availableChannels){const g=String(u.name||u.platform||"").trim();g&&r(String(u.id??g),g)}const i=Array.from(n.values()).sort((u,g)=>g.costUsd!==u.costUsd?g.costUsd-u.costUsd:u.name.localeCompare(g.name)),l=i.reduce((u,g)=>u+g.costUsd,0),d=i.map(u=>{const g=u.costUsd<=0&&u.requests<=0,y=l>0?u.costUsd/l*100:0;return{id:u.id,name:u.name,costUsd:u.costUsd,requests:u.requests,tokens:u.tokens,sharePct:y,unused:g,subtitle:g?"sem uso":u.requests>0?`${oa(u.requests)} ${u.requests===1?"requisi\xE7\xE3o":"requisi\xE7\xF5es"}`:""}}),s=new Map;if(Array.isArray(a.snapshotModels))for(const u of a.snapshotModels){const g=String(u.model||"").trim();if(!g)continue;const y=g.toLowerCase();let v=s.get(y);v||(v={id:g,name:g,costUsd:0,requests:0,tokens:0},s.set(y,v)),v.costUsd+=Math.max(0,Ke(u.actual_cost)??Ke(u.cost)??0),v.requests+=Math.max(0,Ke(u.requests)??0),v.tokens+=Math.max(0,Ke(u.total_tokens)??0)}const c=Array.from(s.values()).sort((u,g)=>g.costUsd!==u.costUsd?g.costUsd-u.costUsd:u.name.localeCompare(g.name)),m=c.reduce((u,g)=>u+g.costUsd,0),p=c.map(u=>{const g=u.costUsd<=0&&u.requests<=0,y=m>0?u.costUsd/m*100:0;return{id:u.id,name:u.name,costUsd:u.costUsd,requests:u.requests,tokens:u.tokens,sharePct:y,unused:g,subtitle:g?"sem uso":u.requests>0?`${oa(u.requests)} ${u.requests===1?"requisi\xE7\xE3o":"requisi\xE7\xF5es"}`:""}});return{groups:d,models:p,totalGroupCostUsd:l,totalModelCostUsd:m}}function _c(a,e){const t=String(a||"").toLowerCase();return t==="critical"||t==="error"?"err":t==="warning"||t==="degraded"?"warn":t==="healthy"||t==="ok"?"ok":typeof e=="number"?e<95?"err":e<99?"warn":"ok":"ok"}function nl(a){return a==="err"?"Cr\xEDtico":a==="warn"?"Inst\xE1vel":"Est\xE1vel"}function Sc(a,e,t,o){const n=a.toLowerCase();if(Array.isArray(e)&&e.length>0){for(const i of e){if(i.ignored)continue;const l=(i.details||[]).find(d=>d.platform&&d.platform.toLowerCase()===n);if(l){const d=l.status_code?`HTTP ${l.status_code}`:"",s=i.category||"erro upstream";return d?`${s} (${d})`:s}}const r=e.find(i=>!i.ignored);if(r&&t!==null&&t>0)return`${r.category} (${Io(ma(r.rate),1)})`}return t!==null&&t>=1?`Taxa de erro elevada (${Io(t,1)})`:o!==null&&o>=2500?`Lat\xEAncia inicial alta (TTFT p50 ${pn(o)})`:null}function rl(a){var e,t,o,n,r,i,l,d,s,c,m,p,u,g,y,v,f,x;if(!a)return[];const C=((t=(e=a.errors)==null?void 0:e.data)==null?void 0:t.items)||[],h=((n=(o=a.matrix)==null?void 0:o.data)==null?void 0:n.items)||[],N=((i=(r=a.models)==null?void 0:r.data)==null?void 0:i.items)||[],b=new Map,w={ok:0,warn:1,err:2},_=(A,$,S,L,R,T,I,F)=>{const k=$.toLowerCase(),B=Math.max(1,L||1),E=ma(R),Q=ma(T),M=_c(F,E);let P=b.get(k);P||(P={id:A,name:$,platform:S,weightSum:0,successWeighted:0,errorWeighted:0,ttftValues:[],worstTone:M},b.set(k,P)),P.weightSum+=B,E!==null&&(P.successWeighted+=E*B),Q!==null&&(P.errorWeighted+=Q*B),typeof I=="number"&&Number.isFinite(I)&&P.ttftValues.push(I),w[M]>w[P.worstTone]&&(P.worstTone=M)};if(h.length>0)for(const A of h){const $=A.group_name||A.platform||"Grupo";_(String(A.group_id??A.platform??$),$,A.platform||$,((l=A.metrics)==null?void 0:l.request_count)||0,(d=A.metrics)==null?void 0:d.success_rate,(s=A.metrics)==null?void 0:s.error_rate,(m=(c=A.metrics)==null?void 0:c.ttft)==null?void 0:m.p50_ms,(p=A.health)==null?void 0:p.overall)}else if(N.length>0)for(const A of N){const $=A.platform||"Gateway";_($,$,$,((u=A.metrics)==null?void 0:u.request_count)||0,(g=A.metrics)==null?void 0:g.success_rate,(y=A.metrics)==null?void 0:y.error_rate,(f=(v=A.metrics)==null?void 0:v.ttft)==null?void 0:f.p50_ms,(x=A.health)==null?void 0:x.overall)}return Array.from(b.values()).map(A=>{const $=A.weightSum>0?A.successWeighted/A.weightSum:null,S=A.weightSum>0?A.errorWeighted/A.weightSum:null,L=A.ttftValues.length>0?A.ttftValues.reduce((T,I)=>T+I,0)/A.ttftValues.length:null,R=A.worstTone!=="ok"?Sc(A.platform,C,S,L):null;return{id:A.id,name:A.name,tone:A.worstTone,statusLabel:nl(A.worstTone),availabilityPct:$,ttftP50Ms:L,errorRatePct:S,cause:R}}).sort((A,$)=>w[$.tone]!==w[A.tone]?w[$.tone]-w[A.tone]:A.name.localeCompare($.name))}function Ur(a){if(!a||typeof a!="object")return a;const e=a.host;return!e||typeof e.request!="function"?a:{...a,host:{...e,request:t=>e.request(t)}}}function yt(a,e){const t=e instanceof Error?e.message:String(e||"Erro inesperado");return{status:"error",data:null,fetched_at:null,source:"none",route:a,error:{http_status:null,message:t}}}function Dr(a,e){return{status:a.status,data:a.data?e(a.data):null,fetched_at:a.fetched_at,source:a.source,route:a.route,error:a.error}}function Cc(a){return a.map(e=>{const t=e.availabilityPct,o=t===null?"ok":t<95?"err":t<99?"warn":"ok",n=t!==null?Math.max(0,Math.round((100-t)*10)/10):null;return{id:e.id,name:e.label,tone:o,statusLabel:nl(o),availabilityPct:t,ttftP50Ms:e.p50Ms,errorRatePct:n,cause:o!=="ok"&&n!==null?`Taxa de erro local de ${Io(n,1)}`:null}})}async function Nc(a,e,t,o,n,r){var i,l,d,s;const c=$t(a,{mcpUrl:e.mcpUrl,getToken:()=>r,storage:e.storage,now:()=>t,userAgent:"BuzzDesktop/3.0"}),m=ur(),[p,u,g,y,v,f,x]=await Promise.all([c.getProfile().catch(q=>yt("mcp:user_get_profile",q)),c.getDashboard().catch(q=>yt("mcp:user_get_dashboard",q)),c.fetchDailyUsageCurve({start_date:n,end_date:o,timezone:m,todayDateKey:o}).catch(q=>yt("mcp:user_get_usage_stats",q)),c.listGroups().catch(q=>yt("mcp:user_list_groups",q)),c.listApiKeys({page:1,page_size:100}).catch(q=>yt("mcp:user_list_api_keys",q)),c.fetchPaginatedUsageLogs({start_date:n,end_date:o,timezone:m,maxPages:e.usageMaxPages??5,pageSize:100}).catch(q=>yt("mcp:user_list_usage",q)),As(a,{now:()=>t}).catch(q=>yt("local:router-telemetry",q))]),C=Ke((i=p.data)==null?void 0:i.balance),h=C!==null&&p.data?Dr(p,q=>{var ie;return{balanceUsd:C,username:q.username??null,email:q.email??null,activeApiKeys:Ke(((ie=u.data)==null?void 0:ie.active_api_keys)??q.active_api_keys)}}):p.status==="error"?{status:"error",data:null,fetched_at:p.fetched_at,source:p.source,route:p.route,error:p.error}:{status:"empty",data:{balanceUsd:null,username:null,email:null,activeApiKeys:null},fetched_at:p.fetched_at,source:p.source,route:"mcp:user_get_profile"},N=Lr((l=g.data)==null?void 0:l.trend,o),b=Or(N,o,7),w=Er(((d=h.data)==null?void 0:d.balanceUsd)??null,b.avgDailyCost,t),_=g.status==="error"&&N.length===0?{status:"error",data:null,fetched_at:g.fetched_at,source:g.source,route:g.route,error:g.error}:{status:N.length===0&&g.status==="live"?"empty":g.status,data:{points:N,average7d:b,runway:w},fetched_at:g.fetched_at,source:g.source,route:g.route,error:g.error},A=N.find(q=>q.isPartialToday)??null,$=u.status==="error"&&!A?{status:"error",data:null,fetched_at:u.fetched_at,source:u.source,route:u.route,error:u.error}:(()=>{const q=u.data,ie=Ke(q?.today_actual_cost)??Ke(q?.today_cost)??(A?A.cost:null),D=Ke(q?.today_tokens)??(A?A.tokens:null),Y=Ke(q?.today_requests)??(A?A.requests:null),te=Ke(q?.average_duration_ms);return{status:u.status==="error"?"stale":u.status,data:{costUsd:ie,tokens:D,requests:Y,ttftMs:te,costDelta:$a(ie,b.avgDailyCost,!0,t),tokensDelta:$a(D,b.avgDailyTokens,!0,t),requestsDelta:$a(Y,b.avgDailyRequests,!0,t)},fetched_at:u.fetched_at??_.fetched_at,source:u.source,route:u.route,error:u.error}})(),S=pa(e.catalogSnapshot??kr()),L={},R=[];for(const q of S)typeof q.id=="number"&&q.name&&(L[q.id]=q.name);for(const q of Array.isArray(y.data)?y.data:[])q&&typeof q.id=="number"&&q.name&&!L[q.id]&&(L[q.id]=String(q.name)),q&&(q.name||q.platform)&&R.push({name:String(q.name||q.platform),description:String(q.description||""),platforms:[]});const T=Array.isArray((s=v.data)==null?void 0:s.items)?v.data.items:[],I=f.data,F=(I?.byGroup||[]).map(q=>({group_id:q.group_id??0,group_name:q.group_id&&L[q.group_id]||q.group_name,requests:q.requests,total_tokens:q.total_tokens,cost:q.cost,actual_cost:q.actual_cost})),k=I?.byModel||[],B={...Pr({snapshotGroups:F,snapshotModels:k,apiKeys:T,availableChannels:R,catalogGroups:S}),sampleNotice:I?.notice??null},E=B.groups.length>0||B.models.length>0,Q=f.status==="error"&&!E?{status:"error",data:null,fetched_at:f.fetched_at,source:f.source,route:f.route,error:f.error}:{status:E?f.status==="error"?"stale":f.status:"empty",data:B,fetched_at:f.fetched_at??y.fetched_at,source:f.source!=="none"?f.source:y.source,route:"mcp:user_list_usage",error:f.error},M=Array.isArray(x.data)?x.data:[],P=Cc(M),H={status:P.length>0?"live":"empty",data:P,fetched_at:x.fetched_at,source:P.length>0?"mcp":"none",route:"local:router-telemetry"};let ne;if(f.status==="error"&&!I)ne={status:"error",data:null,fetched_at:f.fetched_at,source:f.source,route:f.route,error:f.error};else{const q=I?.byAgent??vo([]),ie=q.totals.attributed_requests>0;ne={status:ie?f.status==="stale"?"stale":"live":"empty",data:{report:q,hasAttributedAgents:ie,sampleNotice:I?.notice??null},fetched_at:f.fetched_at,source:f.source,route:"mcp:user_list_usage",error:f.error}}const U={generatedAt:new Date(t).toISOString(),todayDateKey:o,balance:h,trend:_,today:$,money:Q,health:H,agents:ne};return Tr(e.storage,U),U}async function il(a,e){var t,o,n,r,i,l,d,s,c,m,p,u,g,y;const v=e.nowMs??Date.now(),f=ol(v),x=xc(f,-29),C=String(e.token||"").trim();if(!e.client&&zt(C,e.preferMcp))return Nc(a,e,v,f,x,C);const h=e.client??Gt(a,{getToken:()=>C,baseUrl:e.baseUrl,storage:e.storage,now:()=>new Date(v),userAgent:"BuzzDesktop/3.0"}),N=Ur(a),b=e.channelMonitorFetcher??Ir,[w,_,A,$,S,L,R,T]=await Promise.all([h.getUserProfile().catch(oe=>yt("/user/profile",oe)),h.getWalletBalance().catch(oe=>yt("/wallet/balance",oe)),h.getDashboardStats().catch(oe=>yt("/usage/dashboard/stats",oe)),h.getDashboardSnapshotV2({start_date:x,end_date:f,granularity:"day",include_trend:!0,include_model_stats:!0,include_group_stats:!0}).catch(oe=>yt("/usage/dashboard/snapshot-v2",oe)),h.listApiKeys({page:1,page_size:100}).catch(oe=>yt("/keys",oe)),h.listAvailableChannels().catch(oe=>yt("/groups/available",oe)),h.listUsage({start_date:x,end_date:f,page:1,page_size:200}).catch(oe=>yt("/usage",oe)),b(N,C,{range:"24h"},"platform_group_model").catch(oe=>({__error:oe}))]);let I=null;($.status==="error"||!$.data||!Array.isArray($.data.trend))&&(I=await h.getDashboardTrend({start_date:x,end_date:f,granularity:"day"}).catch(()=>null));const F=Array.isArray((t=S.data)==null?void 0:t.items)?S.data.items:[];let k=null;if((!((o=$.data)!=null&&o.groups)||$.data.groups.length===0)&&F.length>0){const oe=F.map(ee=>ee.id).filter(ee=>typeof ee=="number"&&ee>0).slice(0,100);if(oe.length>0){const ee=await h.getApiKeysUsage(oe).catch(()=>null);ee!=null&&ee.data&&(k=ee.data)}}let B;const E=Ke((n=w.data)==null?void 0:n.balance),Q=Ke((r=_.data)==null?void 0:r.balance_usd);E!==null&&w.data?B=Dr(w,oe=>({balanceUsd:E,username:oe.username??null,email:oe.email??null,activeApiKeys:Ke(oe.active_api_keys)})):Q!==null&&_.data?B=Dr(_,()=>{var oe,ee,ue;return{balanceUsd:Q,username:((oe=w.data)==null?void 0:oe.username)??null,email:((ee=w.data)==null?void 0:ee.email)??null,activeApiKeys:Ke((ue=w.data)==null?void 0:ue.active_api_keys)}}):w.status==="error"?B={status:"error",data:null,fetched_at:w.fetched_at,source:w.source,route:w.route,error:w.error}:_.status==="error"?B={status:"error",data:null,fetched_at:_.fetched_at,source:_.source,route:_.route,error:_.error}:B={status:"empty",data:{balanceUsd:null,username:null,email:null,activeApiKeys:null},fetched_at:w.fetched_at??_.fetched_at,source:w.source,route:"/user/profile"};const M=(i=$.data)!=null&&i.trend&&$.data.trend.length>0?$.data.trend:((l=I?.data)==null?void 0:l.trend)??null,P=(d=$.data)!=null&&d.trend&&$.data.trend.length>0?$:I??$;Array.isArray(M)&&M.length>0&&cr(e.storage,M,{},P.fetched_at||new Date(v).toISOString(),P.route);const H=Lr(M,f),ne=Or(H,f,7),U=Er(((s=B.data)==null?void 0:s.balanceUsd)??null,ne.avgDailyCost,v),q=P.status==="error"&&H.length===0?{status:"error",data:null,fetched_at:P.fetched_at,source:P.source,route:P.route,error:P.error}:{status:H.length===0&&P.status==="live"?"empty":P.status,data:{points:H,average7d:ne,runway:U},fetched_at:P.fetched_at,source:P.source,route:P.route,error:P.error},ie=H.find(oe=>oe.isPartialToday)??null,D=A.status==="error"&&!ie?{status:"error",data:null,fetched_at:A.fetched_at,source:A.source,route:A.route,error:A.error}:(()=>{var oe,ee,ue,ke;const xe=A.data,Fe=Ke(xe?.today_actual_cost)??Ke(xe?.today_cost)??(ie?ie.cost:null),We=Ke(xe?.today_tokens)??(ie?ie.tokens:null),Pe=Ke(xe?.today_requests)??(ie?ie.requests:null),G=(T&&!T.__error?Ke((ke=(ue=(ee=(oe=T.snapshot)==null?void 0:oe.data)==null?void 0:ee.metrics)==null?void 0:ue.ttft)==null?void 0:ke.p50_ms):null)??Ke(xe?.average_duration_ms);return{status:A.status==="error"?"stale":A.status,data:{costUsd:Fe,tokens:We,requests:Pe,ttftMs:G,costDelta:$a(Fe,ne.avgDailyCost,!0,v),tokensDelta:$a(We,ne.avgDailyTokens,!0,v),requestsDelta:$a(Pe,ne.avgDailyRequests,!0,v)},fetched_at:A.fetched_at??q.fetched_at,source:A.source,route:A.route,error:A.error}})(),Y=Pr({snapshotGroups:(c=$.data)==null?void 0:c.groups,snapshotModels:(m=$.data)==null?void 0:m.models,apiKeys:F,apiKeysUsage:k,availableChannels:L.data??void 0}),te=Y.groups.length>0||Y.models.length>0,de=$.status==="error"&&!te?{status:"error",data:null,fetched_at:$.fetched_at,source:$.source,route:$.route,error:$.error}:{status:te?$.status:"empty",data:Y,fetched_at:$.fetched_at??S.fetched_at,source:$.source,route:$.route,error:$.error};let _e;if(T&&T.__error)_e=yt("/channel-monitor-v2/matrix",T.__error);else{const oe=T,ee=rl(oe),ue=((p=oe.matrix)==null?void 0:p.status)!=="empty"?oe.matrix:oe.models,ke=((u=oe.matrix)==null?void 0:u.status)!=="empty"?"/channel-monitor-v2/matrix":"/channel-monitor-v2/models";ee.length===0&&ue?.status==="error"?_e={status:"error",data:null,fetched_at:ue.fetched_at,source:"none",route:ke,error:{http_status:ue.http_status??null,message:ue.error||"Falha ao carregar sa\xFAde dos grupos"}}:_e={status:ee.length===0?"empty":ue?.status==="stale"?"stale":"live",data:ee,fetched_at:ue?.fetched_at??((g=oe.snapshot)==null?void 0:g.fetched_at)??null,source:ue?.status==="stale"?"cache":"channel-monitor-v2",route:ke,error:ue!=null&&ue.error?{http_status:ue.http_status??null,message:ue.error}:void 0}}let j;if(R.status==="error"&&!R.data)j={status:"error",data:null,fetched_at:R.fetched_at,source:R.source,route:R.route,error:R.error};else{const oe=Array.isArray((y=R.data)==null?void 0:y.items)?R.data.items:[],ee=vo(oe),ue=ee.totals.attributed_requests>0;j={status:ue?R.status==="stale"?"stale":"live":"empty",data:{report:ee,hasAttributedAgents:ue},fetched_at:R.fetched_at,source:R.source,route:R.route,error:R.error}}const le={generatedAt:new Date(v).toISOString(),todayDateKey:f,balance:B,trend:q,today:D,money:de,health:_e,agents:j};return Tr(e.storage,le),le}const Rr={strategy:"balanced",forceFree:!1,maxCostPerReqUsd:null,autoAssignBlocked:[],tierPins:{}},sl="/Users/heltonfraga/.buzz/.scratch/nexusmind-model-ranking.json",Mc=["/Users/heltonfraga/.buzz/.scratch/nm_usage_summary.json","~/.buzz/.scratch/nm_usage_summary.json"],Ac=["/Users/heltonfraga/.buzz/.scratch/nm_usage.json","~/.buzz/.scratch/nm_usage.json"],Ic="nexusmind_model_ranking",ll="nexusmind_routing_policy";function Ta(){var a,e;try{const t=(e=(a=globalThis?.localStorage)==null?void 0:a.getItem)==null?void 0:e.call(a,ll);if(!t)return{...Rr};const o=JSON.parse(t);return{strategy:["balanced","speed","quality","cost"].includes(o?.strategy)?o.strategy:"balanced",forceFree:!!(o!=null&&o.forceFree),maxCostPerReqUsd:typeof o?.maxCostPerReqUsd=="number"&&o.maxCostPerReqUsd>0?o.maxCostPerReqUsd:null,autoAssignBlocked:Array.isArray(o?.autoAssignBlocked)?o.autoAssignBlocked.map(String):[],tierPins:o!=null&&o.tierPins&&typeof o.tierPins=="object"?{...o.tierPins}:{}}}catch{return{...Rr}}}function zc(a){var e,t;try{(t=(e=globalThis?.localStorage)==null?void 0:e.setItem)==null||t.call(e,ll,JSON.stringify(a))}catch{}}function dl(a){return typeof a=="string"?a:a instanceof Uint8Array?new TextDecoder("utf-8").decode(a):a instanceof ArrayBuffer?new TextDecoder("utf-8").decode(new Uint8Array(a)):ArrayBuffer.isView(a)?new TextDecoder("utf-8").decode(new Uint8Array(a.buffer,a.byteOffset,a.byteLength)):String(a??"")}function mn(a){const e=String(a||"").trim();if(!e)return"";const t=e.split("/").filter(n=>n.length>0);if(t.length<=1)return e;const o=[];for(const n of t){const r=o[o.length-1];r&&r.toLowerCase()===n.toLowerCase()||o.push(n)}return o.join("/")}function it(a){const e=mn(a).toLowerCase();if(!e)return"";const t=e.split("/").filter(Boolean);return t.length<=1?e:t[0]==="tier"||t[0]==="vip"||t[0]==="group"?t.join("/"):t[t.length-1]||e}function qr(a,e){const t=it(a);if(!t)return"";const o=String(e||"").trim().toLowerCase();return o?`${o}::${t}`:t}function Mt(a,e){const t=String(a||"").toLowerCase(),o=Object.values(e),n=r=>o.find(i=>i.platformKey===r&&i.defaultKey)||o.find(i=>i.platformKey===r);if(t.includes("grok")){const r=e.nexusmind_grok||n("grok");if(r)return r}if(t.includes("/")||t.includes(":free")){const r=e.nexusmind_openai||n("openai");if(r)return r}if(t.includes("antigravity")||t.includes("thinking")||t.includes("-high")||t.includes("-medium")||t.includes("-low")){const r=e.nexusmind_antigravity||n("antigravity");if(r)return r}if(t.includes("gemini")){const r=e.nexusmind_gemini||n("gemini")||e.nexusmind_antigravity||n("antigravity");if(r)return r}if(t.includes("claude")){const r=e.nexusmind_anthropic||n("anthropic");if(r)return r}return e.nexusmind_openai?e.nexusmind_openai:o.find(r=>!!r.defaultKey)||o[0]}async function ga(a){var e,t,o,n;try{const i=al(),l=(o=(t=(e=i?.snapshot)==null?void 0:e.money)==null?void 0:t.data)==null?void 0:o.models;if(Array.isArray(l)&&l.length>0){const d={};let s=0;for(const c of l){const m=String(c?.id||c?.name||"").trim(),p=Number(c?.requests||0),u=Number(c?.costUsd||0);if(!m||p<=0)continue;s+=p;const g=d[m];if(g){const y=g.calls+p,v=g.totalCostUsd+u;g.calls=y,g.totalCostUsd=Number(v.toFixed(4)),g.avgCostUsd=y>0?Number((v/y).toFixed(6)):0}else d[m]={calls:p,avgDurationMs:null,avgFirstTokenMs:null,totalCostUsd:Number(u.toFixed(4)),avgCostUsd:p>0?Number((u/p).toFixed(6)):0,cacheHitPct:null,lastSeenAt:i?.fetched_at||null}}if(s>0)return{sampleSize:s,byModel:d,source:"overview_30d"}}}catch{}const r=a?.host;if(typeof r?.readFile!="function")return{sampleSize:0,byModel:{}};for(const i of Mc)try{const l=await r.readFile(i);if(!l)continue;const d=JSON.parse(dl(l));if(d&&typeof d.byModel=="object"&&d.sampleSize>0)return{sampleSize:Number(d.sampleSize||0),byModel:d.byModel,source:"summary"}}catch{}for(const i of Ac)try{const l=await r.readFile(i);if(!l||(typeof l=="string"?l.length:l?.byteLength??0)>12e6)continue;const d=JSON.parse(dl(l)),s=Array.isArray((n=d?.data)==null?void 0:n.items)?d.data.items:Array.isArray(d?.items)?d.items:Array.isArray(d)?d:[];if(s.length===0)continue;const c=new Map;for(const p of s){const u=String(p?.model||"").trim();if(!u)continue;let g=c.get(u);g||(g={calls:0,durSum:0,durN:0,ttftSum:0,ttftN:0,cost:0,inputTok:0,cacheReadTok:0,lastSeen:null},c.set(u,g)),g.calls+=1;const y=Number(p?.actual_cost??p?.total_cost??0);Number.isFinite(y)&&y>=0&&(g.cost+=y);const v=Number(p?.duration_ms);Number.isFinite(v)&&v>0&&v<6e5&&(g.durSum+=v,g.durN+=1);const f=Number(p?.first_token_ms);Number.isFinite(f)&&f>0&&f<12e4&&(g.ttftSum+=f,g.ttftN+=1);const x=Number(p?.input_tokens??0),C=Number(p?.cache_read_tokens??0);Number.isFinite(x)&&x>0&&(g.inputTok+=x),Number.isFinite(C)&&C>0&&(g.cacheReadTok+=C),typeof p?.created_at=="string"&&(!g.lastSeen||p.created_at>g.lastSeen)&&(g.lastSeen=p.created_at)}const m={};for(const[p,u]of c.entries()){const g=u.inputTok+u.cacheReadTok;m[p]={calls:u.calls,avgDurationMs:u.durN>0?Math.round(u.durSum/u.durN):null,avgFirstTokenMs:u.ttftN>0?Math.round(u.ttftSum/u.ttftN):null,totalCostUsd:Number(u.cost.toFixed(4)),avgCostUsd:u.calls>0?Number((u.cost/u.calls).toFixed(6)):0,cacheHitPct:g>0?Number((u.cacheReadTok/g*100).toFixed(1)):null,lastSeenAt:u.lastSeen}}return{sampleSize:s.length,byModel:m}}catch{}return{sampleSize:0,byModel:{}}}function $c(a,e,t,o,n){const r=e==="geral"?"tier2_balanced":e,{capability:i,tierMatch:l}=Xo(a,r),d=t?.calls??0,s=d>0?Math.min(100,Math.round(Math.log10(d+1)*26)):0;let c=60;o?.status==="ok"&&typeof o.latency=="number"?c=Math.max(15,Math.min(100,Math.round(100-o.latency/1e3*12))):t!=null&&t.avgFirstTokenMs&&t.avgFirstTokenMs>0?c=Math.max(20,Math.min(98,Math.round(100-t.avgFirstTokenMs/1e3*8))):t!=null&&t.avgDurationMs&&t.avgDurationMs>0&&(c=Math.max(20,Math.min(95,Math.round(100-t.avgDurationMs/1e3*1.4))));const m=t?.avgCostUsd??0,p=m<=0?100:Math.max(10,Math.round(100-Math.min(90,m*1800)));let u;n.strategy==="speed"||e==="tier1_fast"||e==="decision"?u=c*.4+l*.3+s*.15+i*.15:n.strategy==="quality"||e==="tier3_frontier"||e==="reasoning"?u=i*.48+l*.32+s*.1+c*.1:n.strategy==="cost"?u=p*.4+l*.25+s*.2+i*.15:u=i*.32+l*.28+s*.22+c*.18,t!=null&&t.cacheHitPct&&t.cacheHitPct>=50&&(u+=Math.min(5,(t.cacheHitPct-40)/12));const g=Wt(a);return n.forceFree?u+=g?18:-25:g&&(u-=20),o?.status==="ok"?u+=8:o?.status==="error"&&(u-=60),{score:Number(Math.max(0,Math.min(100,u)).toFixed(1)),capabilityScore:i,tierMatchScore:l,adoptionScore:s,speedScore:c}}const Tc=["group/frontier","group/reasoning","group/code","group/fast"],Fc={tier1_fast:"group/fast",decision:"group/fast",tier2_balanced:"group/code",tier3_frontier:"group/frontier",reasoning:"group/reasoning"};function Lc(a){const{modelId:e,targetTier:t,isDisabled:o,accessMode:n,cpRow:r,qEntry:i,controlPlaneTierLadders:l}=a,d=e.toLowerCase(),s=l,c=[];if(s&&typeof s=="object")for(const m of Tc){const p=s[m];Array.isArray(p)&&p.some(u=>String(u?.model||"").trim().toLowerCase()===d)&&c.push(m)}if(o||n==="blocked"||r?.policyState==="blocked")return{inLadder:!1,ladderTiers:c,ladderExclusionReason:"bloqueado"};if(r!=null&&r.quarantined||r!=null&&r.quarantineReason||i){const m=String(r?.quarantineReason||i?.reason||"quarentena ativa").trim();return{inLadder:!1,ladderTiers:c,ladderExclusionReason:`quarentena: ${m}`}}if(n==="vip"||r?.policyState==="vip")return{inLadder:!1,ladderTiers:c,ladderExclusionReason:"VIP"};if(!r)return{inLadder:!1,ladderTiers:c,ladderExclusionReason:"eval reprovado: sem eval no Control Plane"};if(r.evalApproved===!1){const m=String(r.error||(r.toolCallOk===!1?"tool-calling falhou":r.online===!1?"offline no eval":"nota abaixo do corte")).trim();return{inLadder:!1,ladderTiers:c,ladderExclusionReason:`eval reprovado: ${m}`}}if(r.online===!1){const m=String(r.error||"offline no eval").trim();return{inLadder:!1,ladderTiers:c,ladderExclusionReason:`eval reprovado: ${m}`}}if(s&&typeof s=="object"){const m=Fc[t];if(m?c.includes(m):c.length>0)return{inLadder:!0,ladderTiers:c,ladderExclusionReason:null};if(c.length>0){const p=c.map(u=>u.replace("group/","tier/")).join(", ");return{inLadder:!1,ladderTiers:c,ladderExclusionReason:`fora deste tier (em ${p})`}}return{inLadder:!1,ladderTiers:c,ladderExclusionReason:"fora da escada do Control Plane"}}return{inLadder:r.evalApproved===!0,ladderTiers:c,ladderExclusionReason:r.evalApproved===!0?null:"eval reprovado: sem aprova\xE7\xE3o no Control Plane"}}function fa(a){var e,t,o,n;const r=a.tier||"geral",i={...Rr,...a.policy||{},forceFree:((e=a.policy)==null?void 0:e.forceFree)??a.avoidFree===!1,autoAssignBlocked:Array.isArray((t=a.policy)==null?void 0:t.autoAssignBlocked)?a.policy.autoAssignBlocked:[],tierPins:(o=a.policy)!=null&&o.tierPins?{...a.policy.tierPins}:{}},l=new Set(a.disabledModels||[]),d=new Set((a.disabledModels||[]).map(T=>it(T)).filter(Boolean)),s=new Set(i.autoAssignBlocked.map(T=>T.toLowerCase())),c=new Set(i.autoAssignBlocked.map(T=>it(T)).filter(Boolean)),m=a.liveProbes||{},p=a.qualityBench||{},u=a.quarantines||{},g=(T,I)=>{if(!T)return{...I};const F=!!(T.quarantined||I.quarantined||T.quarantineReason||I.quarantineReason),k=T.quarantineReason||I.quarantineReason,B=T.policyState==="blocked"||I.policyState==="blocked"?"blocked":T.policyState==="vip"||I.policyState==="vip"?"vip":T.policyState||I.policyState,E=F?!1:T.online===!0||I.online===!0?!0:T.online??I.online,Q=F?!1:T.evalApproved===!0||I.evalApproved===!0?!0:T.evalApproved??I.evalApproved,M=T.toolCallOk===!0||I.toolCallOk===!0?!0:T.toolCallOk===!1||I.toolCallOk===!1?!1:T.toolCallOk??I.toolCallOk,P=typeof T.evalScore=="number"&&typeof I.evalScore=="number"?Math.max(T.evalScore,I.evalScore):T.evalScore??I.evalScore,H=typeof T.qualityScore=="number"&&typeof I.qualityScore=="number"?Math.max(T.qualityScore,I.qualityScore):T.qualityScore??I.qualityScore,ne=typeof T.latencyMs=="number"&&typeof I.latencyMs=="number"?Math.min(T.latencyMs,I.latencyMs):T.latencyMs??I.latencyMs,U=Math.max(Number(T.calls||0),Number(I.calls||0)),q=typeof T.avgCostUsd=="number"&&T.avgCostUsd>0?T.avgCostUsd:I.avgCostUsd;return{...T,...I,model:T.model||I.model,provider:T.provider||I.provider,online:E,evalApproved:Q,evalScore:P,qualityScore:H,toolCallOk:M,latencyMs:ne,calls:U,avgCostUsd:q,policyState:B,quarantined:F,quarantineReason:k,tierScores:{...T.tierScores||{},...I.tierScores||{}}}},y=new Map,v=new Map,f=new Map,x=(T,I)=>{if(!T||ft(T))return;const F=it(T);if(!F)return;const k=qr(T,I?.id),B=f.get(k);if(B){B.aliases.add(T),B.aliases.add(mn(T));return}const E=new Set([T,mn(T)]);f.set(k,{id:T,canonicalKey:k,slug:F,aliases:E,group:I})};for(const T of a.controlPlaneModels||[]){const I=String(T?.model||"").trim();if(!I||ft(I))continue;const F=T.provider&&a.groups[T.provider]||Mt(I,a.groups),k=qr(I,F?.id),B=it(I);y.set(k,g(y.get(k),T)),B&&v.set(B,g(v.get(B),T)),x(I,F)}if(a.catalogSnapshot){const T=pa(a.catalogSnapshot);for(const I of T){const F=Mo([I])[0],k=a.groups[I.provider_id]||{id:I.provider_id,platformKey:F?.platformKey||I.platform||"openai",groupName:F?.groupName||I.name,displayName:F?.displayName||I.name,defaultKey:F?.defaultKey||"",defaultModel:((n=I.models[0])==null?void 0:n.id)||"",defaultCtx:F?.defaultCtx||128e3,defaultOut:F?.defaultOut||8192};for(const B of No(I.provider_id,a.catalogSnapshot)){const E=String(B?.id||"").trim();x(E,k)}}}for(const T of a.catalogModels||[]){const I=String(T?.id||"").trim();if(!I||ft(I))continue;const F=T.primaryGroup&&a.groups[T.primaryGroup]||Array.isArray(T.groups)&&T.groups[0]&&a.groups[T.groups[0]]||Mt(I,a.groups);x(I,F)}for(const T of Object.keys(a.usageByModel||{}))ft(T)||x(T,Mt(T,a.groups));for(const T of Object.values(a.groups))T.defaultModel&&!ft(T.defaultModel)&&x(T.defaultModel,T);const C=new Map;for(const[T,I]of Object.entries(a.usageByModel||{})){if(!I)continue;const F=it(T);if(!F)continue;const k=C.get(F);if(!k)C.set(F,{...I});else{const B=(k.calls||0)+(I.calls||0),E=Number(((k.totalCostUsd||0)+(I.totalCostUsd||0)).toFixed(4));C.set(F,{calls:B,avgDurationMs:k.avgDurationMs??I.avgDurationMs??null,avgFirstTokenMs:k.avgFirstTokenMs??I.avgFirstTokenMs??null,totalCostUsd:E,avgCostUsd:B>0?Number((E/B).toFixed(6)):k.avgCostUsd||I.avgCostUsd||0,cacheHitPct:k.cacheHitPct??I.cacheHitPct??null,lastSeenAt:k.lastSeenAt&&I.lastSeenAt?k.lastSeenAt>I.lastSeenAt?k.lastSeenAt:I.lastSeenAt:k.lastSeenAt??I.lastSeenAt??null})}}const h=new Map;for(const[T,I]of Object.entries(m)){if(!I)continue;const F=it(T);if(!F)continue;const k=h.get(F);(!k||I.status==="testing"||k.status!=="ok")&&h.set(F,I)}const N=new Map;for(const[T,I]of Object.entries(p)){if(!I)continue;const F=it(T);F&&(N.has(F)||N.set(F,I))}const b=new Map;for(const[T,I]of Object.entries(u)){if(!I)continue;const F=it(T);F&&(b.has(F)||b.set(F,I))}const w=T=>{var I,F;const k=i.tierPins[T],B=k?it(k):"",E=[];for(const M of f.values()){const P=((I=a.usageByModel)==null?void 0:I[M.id])??C.get(M.slug),H=m[M.id]??h.get(M.slug),ne=p[M.id]??N.get(M.slug),U=y.get(M.canonicalKey)??v.get(M.slug),q=u[M.id]??b.get(M.slug),ie=l.has(M.id)||d.has(M.slug),D=ft(M.id);if(D)continue;const Y=U?.policyState==="blocked",te=s.has(M.id.toLowerCase())||c.has(M.slug),de=a.vipPolicy?Da(M.id,M.group.id,a.vipPolicy,a.disabledModels):ie||Y||te?"blocked":U?.policyState==="vip"?"vip":"auto",_e=D||Y||te||de!=="auto",j=!!(U!=null&&U.quarantined)||!!(U!=null&&U.quarantineReason),le=!!q||j,oe=U?.quarantineReason||q?.reason,ee=Lc({modelId:M.id,targetTier:T,isDisabled:ie,accessMode:de,cpRow:U,qEntry:q,controlPlaneTierLadders:a.controlPlaneTierLadders}),ue=Wt(M.id),ke=P?.avgCostUsd??U?.avgCostUsd??0,xe=i.maxCostPerReqUsd!==null&&ke>0&&ke>i.maxCostPerReqUsd,Fe=i.forceFree?!ue:!1,We=H?.status==="ok"?!0:H?.status==="error"?!1:typeof U?.online=="boolean"?U.online:ne?ne.online:null,Pe=typeof U?.toolCallOk=="boolean"?U.toolCallOk:ne?ne.toolCallOk:null,G=!ie&&!_e&&!le&&We!==!1&&Pe!==!1&&!xe&&!Fe,fe=$c(M.id,T,P,H,i);let Te=fe.score;if(U&&typeof U.evalScore=="number"){const Ye=(F=U.tierScores)==null?void 0:F[T];Te=Number(Math.max(0,Math.min(100,typeof Ye=="number"?Ye:U.evalScore)).toFixed(1))}else ne&&(Te=ne.online?Number(Math.max(0,Math.min(100,fe.score*.55+ne.qualityScore*.45+(ne.toolCallOk?6:-10))).toFixed(1)):Math.max(0,Number((fe.score-50).toFixed(1))));le&&(Te=Math.max(0,Number((Te-45).toFixed(1)))),de==="blocked"&&(Te=0),E.push({rank:0,model:M.id,canonicalKey:M.canonicalKey,group:M.group.id,platform:M.group.platformKey,isFree:ue,isDisabled:ie,autoAssignBlocked:_e,accessMode:de,quarantined:le,quarantineReason:oe,inLadder:ee.inLadder,ladderTiers:ee.ladderTiers,ladderExclusionReason:ee.ladderExclusionReason,qualityScore:typeof U?.qualityScore=="number"?U.qualityScore:ne?ne.qualityScore:null,toolCallOk:Pe,eligibleForAuto:G,score:ie?-1:Te,capabilityScore:fe.capabilityScore,tierMatchScore:fe.tierMatchScore,adoptionScore:fe.adoptionScore,speedScore:fe.speedScore,online:We,probeStatus:H?.status??null,pingLatencyMs:typeof H?.latency=="number"?H.latency:U?.latencyMs??ne?.latencyMs??null,pingError:H?.errorMsg||(ne!=null&&ne.online||ne==null?void 0:ne.errorMsg),calls:P?.calls??U?.calls??0,avgDurationMs:P?.avgDurationMs??null,avgFirstTokenMs:P?.avgFirstTokenMs??null,cacheHitPct:P?.cacheHitPct??null,avgCostUsd:ke,totalCostUsd:P?.totalCostUsd??0})}const Q=M=>M.isDisabled?6:M.accessMode==="blocked"?5:B&&it(M.model)===B&&!M.autoAssignBlocked&&M.online!==!1&&!M.quarantined?0:M.eligibleForAuto?1:M.accessMode==="vip"&&!M.quarantined&&M.online!==!1?2:!M.quarantined&&M.online!==!1?3:4;return E.sort((M,P)=>{const H=Q(M),ne=Q(P);if(H!==ne)return H-ne;const U=M.toolCallOk===!0,q=P.toolCallOk===!0;return U!==q?U?-1:1:P.score!==M.score?P.score-M.score:P.calls!==M.calls?P.calls-M.calls:(M.pingLatencyMs??999999)-(P.pingLatencyMs??999999)}),E.forEach((M,P)=>{M.rank=P+1}),E},_=["geral","tier1_fast","tier2_balanced","tier3_frontier","reasoning","decision"],A={};let $=[];for(const T of _){const I=w(T);T===r&&($=I);const F=i.tierPins[T],k=F?it(F):"",B=k?I.find(Q=>it(Q.model)===k&&!Q.isDisabled&&!Q.autoAssignBlocked&&!Q.quarantined&&Q.online!==!1):void 0,E=B||I.find(Q=>Q.eligibleForAuto)||I.find(Q=>!Q.isDisabled&&!Q.autoAssignBlocked&&!Q.quarantined&&Q.online!==!1)||null;A[T]=E?{model:E.model,group:E.group,platform:E.platform,score:E.score,pingLatencyMs:E.pingLatencyMs,calls:E.calls,online:E.online,avgCostUsd:E.avgCostUsd,cacheHitPct:E.cacheHitPct,pinned:!!B}:null}const S=a.usageSampleSize>0,L=Object.values(m).some(T=>T.status==="ok"||T.status==="error"),R=S&&L?"gateway_usage+live_probe":S?"gateway_usage":L?"live_probe":"catalog";return{version:2,generatedAt:new Date().toISOString(),source:R,usageSampleSize:a.usageSampleSize,tier:r,policy:i,bestByTier:A,models:$}}async function Br(a,e){var t,o;const n=JSON.stringify({...e,models:e.models.slice(0,80)},null,2);try{(o=(t=globalThis?.localStorage)==null?void 0:t.setItem)==null||o.call(t,Ic,n)}catch{}const r=a?.host;if(typeof r?.writeFile=="function")try{return await r.writeFile(sl,n),!0}catch{}if(typeof r?.spawn=="function")try{const i=btoa(unescape(encodeURIComponent(n))),l=`import base64, os; p=${JSON.stringify(sl)}; os.makedirs(os.path.dirname(p), exist_ok=True); open(p, 'wb').write(base64.b64decode(${JSON.stringify(i)}))`;return await(await r.spawn("python",{args:[l]})).exited,!0}catch{}return!1}const Oc=[{brand:"claude",keys:["ClaudeLogoArtwork","ClaudeLogoIcon","ClaudeIcon","claude"]},{brand:"openai",keys:["CodexLogoArtwork","OpenAILogoArtwork","OpenAILogoIcon","openai","codex"]},{brand:"grok",keys:["GrokLogoIcon","GrokLogoArtwork","GrokIcon","grok"]},{brand:"deepseek",keys:["DeepSeekLogoIcon","DeepSeekLogoArtwork","DeepSeekIcon","deepseek"]},{brand:"glm",keys:["ZaiLogoIcon","ZaiLogoArtwork","ZaiIcon","glm","zai"]},{brand:"kimi",keys:["KimiLogoIcon","KimiLogoArtwork","KimiIcon","kimi"]},{brand:"goose",keys:["GooseLogoIcon","GooseLogoArtwork","goose"]},{brand:"pi",keys:["PiLogoIcon","PiLogoArtwork","pi"]},{brand:"hermes",keys:["HermesLogoArtwork","HermesLogoIcon","hermes"]},{brand:"builderlab",keys:["BuilderlabLogoIcon","BuilderlabLogoArtwork","builderlab"]}];let ul=!1;function Ha(a,e){if(!(!a||typeof a!="object"&&typeof a!="function"))try{return a[e]}catch{return}}function Qa(a){var e,t;const o={foundNames:[]};if(!a||typeof a!="object")return o;const n=[];try{const l=typeof((e=a.reflect)==null?void 0:e.get)=="function"?a.reflect.get("icons"):null;l&&typeof l=="object"&&n.push(l)}catch{}try{const l=typeof((t=a.reflect)==null?void 0:t.get)=="function"?a.reflect.get("ui"):null;if(l&&typeof l=="object"){n.push(l);const d=Ha(l,"icons");d&&typeof d=="object"&&n.push(d)}}catch{}const r=Ha(a,"ui");if(r&&typeof r=="object"){n.push(r);const l=Ha(r,"icons");l&&typeof l=="object"&&n.push(l)}const i=Ha(a,"icons");i&&typeof i=="object"&&n.push(i),!r&&!Ha(a,"reflect")&&!i&&n.push(a);for(const{brand:l,keys:d}of Oc)for(const s of n){let c=!1;for(const m of d){const p=Ha(s,m);if(typeof p=="function"){o[l]=p,o.foundNames.includes(m)||o.foundNames.push(m),c=!0;break}}if(c)break}if(!ul&&n.length>0){ul=!0;try{console.info("[NEXUSMIND] Probe de \xEDcones do host:",o.foundNames.length>0?o.foundNames.join(", "):"nenhum logo exposto; usando artworks oficiais locais")}catch{}}return o}function Fa(a){const e=String(a.model||"").trim().toLowerCase(),t=String(a.platform||"").trim().toLowerCase(),o=String(a.groupId||"").trim().toLowerCase(),n=String(a.groupLabel||"").trim().toLowerCase();if(e){if(e.includes("claude")||e.startsWith("anthropic/"))return"claude";if(e.startsWith("gpt-")||e.includes("/gpt-")||/^o[134]($|[-_])/.test(e)||e.includes("codex")||e.startsWith("openai/")||e.includes("chatgpt"))return"openai";if(e.includes("gemma"))return"google";if(e.includes("gemini")||e.includes("imagen"))return"gemini";if(e.startsWith("google/"))return"google";if(e.includes("antigravity"))return"antigravity";if(e.includes("grok")||e.startsWith("xai/")||e.startsWith("x-ai/"))return"grok";if(e.includes("nemotron")||e.startsWith("nvidia/")||e.includes("nvidia-"))return"nvidia";if(e.includes("deepseek"))return"deepseek";if(e.includes("glm")||e.includes("zhipu")||e.startsWith("zai/")||e.startsWith("z-ai/"))return"glm";if(e.includes("kimi")||e.includes("moonshot"))return"kimi";if(e.includes("qwen")||e.includes("qwq"))return"qwen";if(e.includes("minimax"))return"minimax";if(e.includes("mistral")||e.includes("mixtral")||e.includes("codestral")||e.includes("magistral")||e.includes("pixtral"))return"mistral";if(e.includes("llama")||e.startsWith("meta-llama/")||e.startsWith("meta/"))return"llama"}const r=`${t} ${o} ${n}`.trim();return r.includes("anthropic")||r.includes("claude")?"claude":r.includes("openai")||r.includes("codex")?"openai":r.includes("gemini")||r.includes("google")?"gemini":r.includes("grok")||r.includes("xai")?"grok":r.includes("deepseek")?"deepseek":r.includes("glm")||r.includes("zai")||r.includes("zhipu")?"glm":r.includes("kimi")||r.includes("moonshot")?"kimi":r.includes("nvidia")||r.includes("nemotron")?"nvidia":r.includes("minimax")?"minimax":r.includes("qwen")?"qwen":r.includes("mistral")?"mistral":r.includes("llama")||r.includes("meta")?"llama":r.includes("antigravity")?"antigravity":r.includes("goose")?"goose":r==="pi"||r.includes("pi-")?"pi":"unknown"}const Ht=Object.freeze({claude:"Claude",openai:"OpenAI",gemini:"Gemini",google:"Google",grok:"Grok",deepseek:"DeepSeek",glm:"GLM",kimi:"Kimi",nvidia:"NVIDIA",minimax:"MiniMax",qwen:"Qwen",mistral:"Mistral",llama:"Meta",antigravity:"Antigravity",goose:"Goose",pi:"Pi",unknown:"Modelo"}),Ec=Object.freeze({claude:"C",openai:"O",gemini:"G",google:"G",grok:"X",deepseek:"D",glm:"Z",kimi:"K",nvidia:"N",minimax:"M",qwen:"Q",mistral:"M",llama:"M",antigravity:"A",goose:"G",pi:"P",unknown:"\u2022"}),At="#",Pc="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAHgAAAB4CAYAAAA5ZDbSAAAACXBIWXMAABYlAAAWJQFJUiTwAAAAAXNSR0IArs4c6QAAAARnQU1BAACxjwv8YQUAAAAOdEVYdFNvZnR3YXJlAEZpZ21hnrGWYwAALItJREFUeAHtXQd8VFXWv69M7zOZ9E5IIAGMRkGkGFBBUFBZsK0iNsDFgqKiawN7r7i6KLiK2BBdQUCqgaX3YkiAhPQyyfRMn1e+e18yIYSZTMkkAT///iLJzKv33Hv6OReAv/AX/sJfiBQY/ME7/O4POPgLEYMEfQt8Wl4e8eJ1eV9mx8gnNTu9LI/A6/ZW6ipsXvqozulc8+AP27bB43jwxwt6B2iisR3+vaCBgb4DRzTLO7PKjQZrhptm0MNgDPxQQOCAh+NArZaB8nrDu0PeXjEP9A6RuXu8O/6yPOv6fSULAECPQ8AfGlyg6CsCI7bLlD1z6wdCnHjY7oXUZdlzWDENWCpGIiKdFPtB2otfzQU9B6zthzn2xM2f9U/U3EcwjGflsYoXbv3PhtdBK6ejwAWIviAwN5g/3jnxkvGDEvfVGq0UDrCAogLySCYrXsXe9vn/xCuKi9EgMyC64FjxlzcNzb5l9KUHmw1Wid3rpRg44TRiIS7XKipFcz7KABcokftCgcELCwvxvxWk7qvVW+muiIsARx9vMNmIf1yW8A8QfeJyt/h7VpZ8+vWjTpyu0wsdXi8L70kSGIabnW7W0mxJL5k75VXQStwLTuHriwem37lEs7m80cziOEaEcoLd5WWG52YsbPsz2s/M3DsyY35lpQ4QBPc8HbkaZnS6qPTkmKcX/W1EHrgA0SczssHisBGQuqEej2EAt7tp+afTRlwDoqvZcu8/Mj/rEbfH65c7EJDDVDdbmDEZSctBz3CQHkWfEJhl6INh0JeD3uZgbsrN+hicMWGign9PvWKczeaSYF2MhZhH4qXN5t/BBYg+IfCRU7r1CqkQhAcWkylE/d8aPQQpPNEiMHNRYuyLBpuzS67AJwlQZ7XvBxcg+oLA2JFKwwExj6DD5LVYnc7Mjhs+8BMQRVaZGaOKgxpzlxNGIRGCfeXGI6Bv/QYRoS8IzK6orXU2trhKMDY8EkOqsrnxqvHzry5QgFYHRLdB4kAZ7Bh0I0bkrQYXoGerz9T+E6XVPwpFAhAeWLxObwVX94tHZku3vUt5eXl8IUFIgx0H3We25XvKrCA6wCL8LiL0lS8aX0xrX/5Bq3qmpLoRgzZnyM/hpGjmqtz0mTMLCuYuPnAAETlidp0toWU8HtG1HQ5V+MomUwOIDjhX6INQj2iwWJQkjnPPjuGs8JjLXlxc3OwEUXaL9hWBmRUrVmDfCsZPnpCXvK7JbEMvGhI3gQfhTaYWfHi2YvbiA2AR6AacTWZZcGWehf+RR0H3gcbau/PhG58eOiD1VdbhOnMHOIkAn2/mP/SRCkTZY9aXnhns9q/X/4a7PQcZLDzOZHS4mNsvy34ZtMrEiN/h6sE5WqvD3eUxYj4P7Kmq3wu6B45o9Qvu3JYTq3z1ZGUjdbrZAnw/FU1moNMZlcfmTUUKZFQ9Zn1JYLRqyaeLDl4Jnfs4w7Ahz1rkRrS4vPKvrh06HnRD8bF7nclsELGnhHrC8SZDdwjMEZf+4KFjbi81qrnFyfgTSTbo/x6QrJ390o1X9ANRRF/7Vul/FRXbio+dfkIiEaKXDplYJouNmXjlkMWgG6vY6/WkBmMeOAxb4kBSBiIDkrlUxcI791brDYM8FMsEcqggn/ypegP9xOghB0Db5AdRQF8TGBGHvOizdW8nqBVmmmHDUZgwEQ5SX580JmIf8YTc9FSD3dXlMXweQVUU7UFKVrgaLqdQNbx89xYhAy7zeGhk5XU53gT0zTebWhSH501dCqIkh8+H6Agncz4pOjYhJUbBmZwhnofVm2zslLxYn+MjbBPDZHen4l2MAJp9TVZ79YpWzTYcUcARt+nVe1cCLzXG4vKErETa3V46O1Z5M4gSzpvw18M/Fe32OpwH2SBepY5goIKbHqcatWD8cDWI4F2SVeJkpovpJCRwcLjRFK785bTlhmfvWkS7PVOsLg+NhfFsPAInDtYYloEoIVICB/Ii+TIjwgWXGvPh7vJr+sWrMTZkW5DFTzeY2BnD078CreeEde8khSyW7oLCfCEf6GuaNoHQgcaFOvr41FliCTHH4nJTIEyPm1YhAetP1n8OouT0iESQoxvTP9x9zZX95LLXD9QZjgl5eAOMuBgP1Bh3v/b7gT0gMluOWbB+l/GmQSmfy4XkfR4qNBpDJYlNlCmve7uwIObxogMmEIajwElRiq6+V/BJcMDBbAehgRuX/f+YPCYjXvNpdZOJIsNw4CDAic3KSJImNuw5BKKEcGcJd/zauycMvGZIenFlk5kRkwSOXAGQXQKNSgpcFF2imf95Hjhz7XAUJ2Ia/N+37z/ghBoljChiIc5+jOHzyKKMl7++CoSeDYm73rjPUWVsCegv7R+nZK/712bRurIyT5Brcpzro78VZs8ekVNS1mDywofngfDBYji2O/u1764AUUI4LJrLYX5oVFbMhPyM4hNQpWcYBrd5vMDuoYDTS4FaGBjXG1ty2I8eZL6cPGoQaCVuOC9KQ4WG2X20/G6lVISIG6Jiw4IktXTsgyMuTgz1ncYNiRMRJMEPfEXkUPHUQ+K6QfDnIKbl5ZEPjh1cUtpgpCMkLhOrlGJFpxs/BFFEOARmhycn8z+8bUJDcV0zxfOXbtOaGYkXV+uoW8bkHdk3d8qToDXVNRxWhY9cumE5DNE1hWE24RU6M/PYmNwfQCuLDvpeHqtIhnfh5YDOCFDWbD4MgoOzdb+aNaa6uEpH8XE8kigXC7kV5mXA7pnfF30HohQpQwhLyRqcrtB6nB6Ch+FdEoyH4yRUfrz9YhRv6F65Zzdolced850CgSPQ+5sOj8mMVYVjNoFktXzE3ML89FCOHZuboEXcJxAUAh7YXa3fDLoGpzHXv3bP+oZGQxwvZJFyNmiWpdO1cmfsM0uGt10zagGHsAh8cntxvcdDuUM5lsAAr7nFwbTYHEM978xyPnnNxXGgldWFNAj/XLfnuN7lKAIh6wksXtFkYp4YOWglaJ0UXb6bzmzJxLtwYwmgi9Kut2zt4v7oc6p43q2zhR56nLdVHQ9b84XEpXLi1OQrqw+kgR5IzQ2LwEXw5m6a1ofxFjhks1iZzkS+et3wuj0P3HgjaJ2dwWQU56p7/re9k7OSNRi0jUOb0XD6KGSCS5ZMG5MT7NBrB6bl6G3OgN9LSRKsbXKfAv7lL6dUfXXLuEGZ8bJPGu3OiAIE8CWpZJWM3FlWc82CogN60AMVFGE/VKPJfpINc6Ii5/qJOj2Vk6r+ufLZv0M9ql0ud3UheumOEy2Hy5veFKOkqJDA4rUGGzPl0vSgq1hvd+WQXaxgG+3V7zhxoiXA18SCwkL8jsv7HatostBEmOZQKzBGyidJndX58ahP1iBbOwylMnSETeDDjYbNaokQtJURhQwSx0g4OWgSB1Mdb9xXDbVOPMgzcH7qgvd/fCopQeNimdBWMTQzAI8l8t65fuRFXR03Nish2xnQ1sagRWA9HuBLTql6cmJ2xYkGA03gkcldZFqqNcri/q9982DbNXuk/ilcApN3LN/yCk/IK0EmGwgTcMEQduh0h7Zn4vczr3Qvv2vcJaBrU4qTR5t3FM9Uy8WhzXCoydcYW5j7RuT8BLpYxU4PnRToclIBCQ7V+FWwWt2QL9z1S5PVloyHm/vbBi/N0jmpWlYy92NkSqL36rGiunAJjAacp3zys9zs9LgWAi5HNtyZBwkAb0qU1jbTN+al7S9/6vYXQNemFD7umy3LpCKhiQnRbILDjsGVlfnGjcOHggBUTFZLNYFy/hRQwTrSaEB50GdVOcAfquyJW2fw+dhkl5em/RXMBQPNAm92Sgzx2Zq9uaAXKhcj8UVzxMAe+FAhEPB/TtLICZplwtb8CGgvVhkslERILGh67V6Uc+xTVDo/E2c2/bijdHKCSkpwvC04sBpDCzNrWO6PwE+8OCsrS0B2kWwn4BHAYnOVgDOTg1Oqvpw4NDs5Rf2FzuL0YpHZqky8Qsw7cLp25sy1e0+CXsjSjDTYgIhBpjz/5ZQVB8tHDEyOR6uPCVcuo7IQi8vLWCz2i5n3H2CW3DJmMAgQ7J7+c9F2L8uUMiEOSusqBilvXX95Ieh0zkgVpcK6WH1eFtgWHziJtFrfCubKXadfP6z0dLWeRiYgCB8sTmC4G+C/D/9g1Weg9R17vBSmO+FCbsXd892W3djDH2FyqfBgjEyII7surKvAgUalmqV1Bub2ywccPvn0LW+0Xbujls3J0iW/l43PjFXgbGgDg9XCVXzvyNxvQadVzOPx4pkucrKhDK/wPR1oU4AMr886XFrZ6CtQCxtwctJZWrU54ZklY0EvlqJ2Nx7MtP0QCc99eVlNk/Xh7AQNiQq3QZhA2mhFg4GSCwRPWt6ZecKflv3Upu3V5c2WDXAFhaTcIPcfH8PjX5s0FA1qO0XlLjbOG+ASPBhBqqtp+l+He3tL5t+y0OO0XwQfMSKWSjEMlZceR876ZVN/0Mt1xtEK+CM5SeZ/+NNHr/+8P7V/nMoNA9e+z0MGsidR9kNtoznrB6hlb50zZRQ4o2VzE+mTo5XTMhKR8yOkayNZTP/jisHfgA6reFheRoLZ5vB7ggKa3AdbPO2FZounFeZnxKufN7lgRAWwkYwXnaxRkL8fqrhhcdHJHnFmdIVoZnRwLPvZbfvqeY/9WyoQkb/FKKREJCwb2sx4aa2ezk9WbK18djoijk/LZj5at8d6tKTmI1GIzg8oiwnIHeJemXhpe+mp0elOJgNYOBKxEJTpmpHShy1YsADcXzjoUFk9lLsgEmcGAHwCJ6wuz69jP1uzCvSQM6MrRL2YGrS5IpOeWzahsrx+8sD0BJLBsLAVMFQc3mB2UBigbnO8M6thRn4+0nrR4AgeK1n9WGqckmJCFAVIo549YsjStvMRy0wMxOVJkqAZr6QOHfuUqPZ4aVUzw4ssQsSx5sRYtTFlwVeTQJSDCKGip3Ky0IojCpasW73w902CBAHvoFopCVsBQ60UoL0JqhrN2iV3DTftmTkJ+bLdRUWA3nSs5mG1SBBSqi1crLhCLEieVpDJZXCMH5CcCFeV32MbzC0nFh844NW/evdvjdCdGaEvA0AfPDUgOZacvXL9ANCH/T16MumOy5FasKKYVi5cdtnJ8tobB6ZoSQxEspqhY6TeQOVkxP5c//KMdfAj9prFqz7RSMQGKjS7GJgsdjAyLXEy+t3poeIDRZLsTk+KbuH0GofDM97l9jKRODOQ8ydeKSWPlFRP/eJ/Zc2gD9sw9Va9K+exmQb/ff/FGTukfGJYPVR+8DD9uEixEpA4EauSGues2Zg0UBw76P4r8vbBsGRIp4todkfq2z+M2j/3b+UKIS8zkKmECs5gBCviTgI8qB5ICGx93IvLrwV93GertwuauZdddc+ECZPyM9eeqtOjUQyrMgEdjAIPqSo5DQP2boPDISKCJCD4Ts2IV9H8Rz/l2d6e2VjXbIkDPQAvlLsDk+McxCOLkDjo89ZLfVGxzhF5ASTqzJfu2iomyJH1ppaIozLhQAhXVo3Z8X6cTHQvdGvLQJQBwy9UhlZBvrVmT/KzW47oQO8RN2CiYV+2JGhdzfdNGDtpcL/NZQ16AFlmyBUAkQCyC0rIJ0ho0rIYhkX93XHowxa6PZ+nvPXj/SD07M5gCHidR3OT1XKZWrxwz9Fa0DpubOdj+5LACL6cK7b25Ts3S3D+2AYjXM1Ez6/maIOCLCE3NRbHHlqExjSqcveenByZMpHMjBXKhg5NjxmeGaMYqhDw0qVioQR6DUGtwbLlzd/3z1y8s6wctPnNfef2NYF94AZk4z2TRl5dkL7tVHUzBpXjHl3NUQYbIxFh207VTb9p2cZwyk7OWp2FhenCRLMoZVhqTEGaWnxlboLmchh96ifmkzK32wsc0JkGPX2I0wH2jILIIIsgRavEbSxzaOqvG64oKqpsT/U9XwiM4CMmU/fy9M1Sgj+2zmjtFdncXUD7nklLUDZKHl2cBEJcvXcOGSJJiAWDB8eqx1+SEjs8RizKV4kFMVCFJ8x2J3BC+99NUVxBQUhEgs4ktUSIf7v/1OyHf9nx7/aPwfkHboB+m3ndmPGD0reU1RsYhpuL7Pm6mpnEGDn+8dYj+U/9uvcP0CZyOh5QUFDAG8ia00ZnpY0ZHCe7vl+scrhGLNI6vBQw21qJyeXHsN0T2ci0oxnsx7y3v2+vTjwfCYzQng9dv3DGdjGfuKLB1ELhWGT+4J4E9DUDt5f9fsBb393q+2zOVQM0iXzp0MGJ2klDU7SFKqkwE2NYgdHuAjbIZqELs0cGPkktB+9tPJD73KaDpeA8ZNH+wK3m1TPGTbr+kv6roDeLwVtn+XmzmlHUrMLUsvpkk+X30f3ib8rUKi8mcVyKen8gd6iHpnslvIBi5HEKSbXqn0szQAfZ7o/A0VLvo4VWu7mwkHzkqvQ9UKO4RGexU8T5spqh7EM9Q2QCHjA7Q6oJiCo4dxukWFyMAmzfe3LG9T8Ufdnx+84E5jwvc0cNTDhYbyGzSJk59bbb7DBs1tddVn2bd9A7H7rxtuFZSd+U1jUzqH9GJL7iCxmt/lMMyOGE0shESI45T+vNB0p15jVTWrvTBzSTuLYDR56Y+vag5Lh5LNXqhHG4KbeTouwCHm6rN9mtdRaHHvqDG2U8YeOqkvJaAUnqYkTihh3Fp00mMc8iIoU20tlsO85L9hyAURkQXXATEGmg790xbD/jdA8w2N1ePLIcqQsGKEFfBOPUMUIeoDFgr9K37NlV3bByv65pjXb0LTUdFuBZxEU4awWb3n9gv83QUmDzePy22Uf2li98xkBFASXAo74xNDRZ5VIRHP22+UUzoIWm4TWAg88n7X/U6VsgGzPyCEyvMzv0hxoNeomApxfhvObqFltzcYPRKCZ4VrFM1ryqrMFSW1uLOqMEEhNn9ld4bNrLiUrJM3q780KymbsG1tqbSyUTA+hkZ/UtzuaTxpa9J0/VrtzTYlu/+H8lDeeeEVikthMYRXr+8/r9nhqzlYFehqjJN67arINXkIRKiRi69JDpg/QlEfxdIuSjDThaNQX4IyAJR5XeahTwSN3BuqYqu5s6bXI6yw/Um06lK8S1q4816DUikQ3V7h59YtoGCUleQzF9LUXCAxdhgeMi4ZNcHjYfjoOHZvU1+paDB6saN5ZWNm/c49KXbTiqs7edEtF2P2et4Irnbl8JI7VT3BQdcagsWmgL2QFIZG5pQrEAZHAgECFFJA8pFhTACVCtN5FtlX3n9QrmEsugzgCdGUAB2S1Fec2lOuuhww36jX80GrZUNdHFK4qLbR1OiYqye44Mdr73QFNFg1FDYH8SltdHQAQVwkmphqJLClmuzeHWHdMZN+6oal55Ul+zbcmuWiPoBXRepcSTk0eIX7/mEmutzsB5WP5CcPiWmQRymxi5CNrGPMpoc5zeV9u8Znd148+VDdTBZUePdovVRgrM39/vTh7er79W+UhunHJskkqW7qFQUSAgeXxowre50xALbYHGPIyitGo9GJdkBp3h3rNkLgKDmrQw55Np3W2gt8GVAj5QycVI43ToDJbiXXWm/+6ravi1uMF1oq23B0KvErQz/MnZzqo2VlhYSFRWVpI3JyXxaqh6MesWiIxuu/Tq/kkKEgNqL8Wo3TSt0YqlysvTYuU2j0sOLyCHbyP3UqwsUS6UJKsVIopihAxghFDP5kOC86ECjsMoDLwf/I0FqGUG1vnpaIoGDshJOk4aBmrpRuhUQBq920vTqGoR9CKQ9wpO5J/XnKx7/bi57tQ326tNnQ45b5xFfalIcYVmMwsKsJMyA5FilBM1uJUnc/DJFp6HFBFeEmrPvCyZkj8kUSmwehiBh6FlMFgfK+MLtVdmxWrdFIvnaBVPQ6WwV/UFOEFZimVOGe3eJi9Du1RSQe2akpoqFY9foaeclfsqm3VaucAqwPjOdbUtzmDXmzFjhqennEnnuy86KFzvzGqpajIHbcvfE0BiisC4FFmggho+EkUoLUiMfm9r2QF90dDVhgVezRwFMC+PIGwnG40OeEmDWEg2/+9UfZ2HYRukQkHt6Yqm+jKa1mlIQt9obrEc0dns6oED3UVFRb7mNnSXl7/AwL3QDBgcf+TSoSs1QnLin0UZ9GURIfNQwudMQSiOWCCVCoEQiiMk+HnwXxbHWB6PZE83GjdkvfbdBNAhln7ONcGFg/aco/X3TXzimrzUN043mwE02VGzz/MujNgLYPjQa5QWq2R/31NaeNU3W7bBz1Bjt7My+i8EAre7Jr+4efTE24cN/N5gcUgtLjeNY72f7dEWvWH6aZW43UUBg90BPDTTZwNJ0wydEKsiaID9GvPkv30lMu3ZnOdzOowveY15aUJB5uqZkw/318r/UWuw4ZziDEN0oA+A3IsCnDSqn/tColEJfhOzpDVdI49JUUvVPOhsh1p9r25wCC0J3O70MCTL5Nw3PBt8vP347+AMtztvV3Br2LIwX/ng8IErU7SKsad1Ji65LEh4kCFgDJFGggtgPfJuaNRk0HdOuL174l//7nLf5xOysgQjMmSDL89MvTldJZycFqPM8lAMYYQrHJl53U3HCQZUiJcepyZX/O9w7vSfd58AbfL4fCMwt2KhyYBNNB/68JLM5Dmn6wxcDiEI4mtGhW3QKUOWN5k3iXnkCBRhAz0F6LfB+VD+xcfs4z/4IWr00rFykKMkysMaI/PmXJysvWlkpvZGjUiaxyNxgcnmBFa3t2NWZNSAqhmz0+Mo3pxF7e9+vhC4XQvccO/1912dn/ZJjc5EOqELDQsuZzl7JDtJi32/v/TGLcWmtR/fWuA5rbeAHgWGMahqMSVOfVg4918Xg3PLVDo7O7B7h+f2K0jQTBiVFT81LUaez8cIuR06bExOD6CjFA1Ty0Q67bP/ie/4EH2JdgXqzQmXj5h77aWrTSaLymh3h1SYhlpFJMilpBfQ257cuHX8FygfeNEcqriqCdX09rxmDYmM2vWnximPCR/9dAjouhbJN9btRL9v2JDkdI1ozJjM+KkDk2KukPHJGIvdBUxuD2Co8AgOGQIjFfNxKJz2pi1cNqzzTXsbPgWKemHCsOTHx+T/hrF0XqXeSkM7DwfBnosFNElgOJTN1K+Hqq+dsmzdFvSx7c1ZNTV6UyLuTwGDPJEkCIziem1FMc0HrWRI5OQ4VYno0U9Q76twCs7OWuXTsrK0V2ZrhxUkKm9NS40tjJeIkixwdZsdrtbkvTM+7XagiksYUyYStQrXgT9qnxr62SrUb5obWwD6hsDcAEAXpfjp6wZ8nSSX3HRKZ2RJnGRDGXjoNaLTYhVEo9W++qlS700rVqzgPra+PnOr3toy2osI2EkRQ328EhQSYlelbnVenAo1MQNRRSuRsSStvEE8rz35/Zz86GBX6Xz8iJwY2Q1Zmfl5SeqpeVrNxBSVLNPhpXCjwwmgy5YRQqGeEqP0FJVXPbtNc+k7be7OszxbvUng9pfeO++GhQVpyc+XQwUKUQMLJVgPZypB4kR6nNL1+baSUbNXFqE+Gqgdv7vsmds/gorVgy1O9zmB/7ZibGJdcdUYKNITr85OXm5ze0APgCuFzclI8iz87qBqQVGR7yaRCtdzolBIcZuoAgNyY9WTRvSLvbtCb//u97j8F/wRtuNFehrtcnbdnVdPGXtJ/691eqvI4fWGokAhsNCvy6TEqwmLybU86eUv7wCtRETXpI/cP/Fvqf2Tfmw0WPzlkbECxMtx7OfUl5ZP0b10V5XF5kphe/C9obJED0yLI+atKkp9d8MfNcBPIlw3cI4cB0G4RU87C1CWCLto0oiB1jfurbskO3nl6UYDz0lRIBTiIttOzONh6Ula+09b9uW2EdfXIQ5D8nvwRVk/NjRbvP6SBCmWpZM0chMi7vQBSZoYsTC18yhAmeyJl4mRAyNcluoXqEUjVPKot64rrN46e/LFbc8aLYfSOeWhIMimXT1FYF8es7f8hb8vu2d07h/QAxVvtrsYPLR2RCyStf3iNaTJ5VwkmvsvxfQ1B0+0XdMXQYEKWsHJ41WNFOFnEwy4kqgBSVry0ZV7UEdXoE3SZrYFJc5avfEyEX/xgRODxQKeMZQ9ItBIwklhT1JI0ATyq0xBRZEsrdNRl2cnHtww6/qJoK2PGOgD9ASBuc43L00amsa8O9uKUeCO6mYrzeV4hZCkDp0aqEgby0pQmz8rKk4d8vbKh8CZVevrY0kbF9y5o6zRJESD6ecyjFYpI4tLKu5etONQPfogTS7Od/jprCOXCMHnx09W7TpccX2iJvjWeijxgKGZJbct+k2Sm5nAcg1lsHObypAYTqLtda7IiFvT+PyMR0Bbp17Qy4gmgdtNn+NP3PzG/DEFp4/XG8VeClXTh8Si0KplstCqdXhf5D/2acycX7bVgTOr1ncPeP1b59AEcQU6IcCDYAyJ7xzy6dr/gLaVkyqXD3VQ5y44GKmlrpSmuab+sn0PTVG7aW6D0MCAlGRykjQPDxuk1mCzP+DHa+WVIm7vqHMnBokDXo3R7uXxwPuVz96JdkpFhQC9SuRoEZhbtR9OuFjten9Og0zEe/K0zkDxWiv1gyo0yM2oFAmw1Fhl7fO/HozPf2fFC+DsVesD9q/JI3L6J6sWNbU4/O6TAOPrdP9kLR03//MRoINNenGKNt+feWR1ehyLWyswyDeLjl6bkxKH0V3tEQG50CnoF39q/KiD6E/F44v7sRi7QSMRoP3az5lBKHTbZHNQUj5+f8Mr01Hr/nC3GeoWuktgRDxuELfPmTR39rVXNJ2ua451wPgZFoqsbS3jZ3JSYsiTeutc6ROL017dvEcPzl61PnDs84Gr84+X1uhpf9vGIc9WWqKa+HLDoXzQwdhHEPOJNH8zzerx+PKp6Dc2HbDsLK1+V4qy0LsAvDdeZ7bGlD5+81vo77SXvhlPseTCZIWE9CeXkd6ht7kYl4O+yvrWzCPgTDfdHkd3CMyZPwsKCviWN2aeyo5Vv1de14wUnpBkLVq1GoUES5OJy19cu0ExatF/PwBnnPad2R33efMr9x46VW/AUP/Hcy4IJ4tGJCRP1xpembF6RzHo0Mw7Lw/w5WKB5pxToOyQYlhz+xXgfUZ9vGpecrzaRQfZI8Lp8VKZSerHP75hdAr8k5/wwtIFh+oN1w5I0ZKolVLn41HVD/RGMXpTy2Djm/dXgV4icrcI/MbkEfEv3DfCXm+wZJocbibEAm2O7Q5I1pLbyuvuEj/7RfbCdWWokxknX4H/Z6TqHpvyAgwD5rMBwjCQWCwh4JcOfnfFs+DsZtvsCFVevL9JhxLTt59uqOnwEbo/9v2+kqnxSkmX3eURhyqrN9L3XTnoKGjNohCMXvTL+jfXHMjIy4gnoXZwrtkFnwF62liD2ZbMLprj20izR2Py3SEw8+jV+YeLKxopnKuCCG3VxsrFuFohOTz7y92SKUvXo4YlPjkZaH8i9oe7xhWoUuIWmALIXbhi6JwEFb5ofRnqGH8Wa0boJ1X3d7rPrd1F7l2pRFTR+Z63fblpDU3gp5kgQVzUP6TJaFGWPH0rYtXoBvjTv+2uvvnjLYIUjdSMt/ZLPJsboQboNIOXVDXL2I8eck2YkEWC0HeFCxvdksFms53PC2HVcjVlcIUNTNUS20423KD959ICqNj4bJauHPME9FmT0y7L2X+6Tk/74xBIsUmPVROb/qgcDt2D/tg7EAq9BS7vudaPQkiCow2minMvCfAf1h4tTE/UoF1HumTVNq+X6hejevyDaSNTfa+7oriYkc5fopFLRQflQj7ub+MSNDlKqnXE2uvGO2EY0bfNbdTN1ogviPyiSgFfEuw45HBIUctxCQ/fNuuL3YIbvvxtNTizyrpaIdz+RB9Nv6ISDgTFI/y29GWlPB7Z3GL99zWfr0N7JPpNOB+emjAG9cY45wY8EtRbWqr83XzOtn01uuqmr2Fgv0sWihSoU40G5oHhQ5BWzXR4N17cM18UYHzyB8i1CLTbSudzW4ncTH8+dZTh2xsL00CYbR1DQcQXu0poE/JipSTFBNhxBQUH4KqFGjLzw6FTY1Je+qYQrlrf4AcL53D7E+leu/+/dTp9IsGV8p8LZM6oY6SVGS9+Oxuc6Qp/DgbA4Lq/gDpyXMVKpDV+TuEcKunvrrwzK1blRKYX6OphoWLZaLZoyh6/5U1wZvcYzuaNf+aLW8p1lvmpsQqePw0btaI43miipl2VW/HDjIm+LXmjRuSIL/TmjhMtv/y69/KBKbHtREYlHdC5DxKVUpCeoCZ4fGLVS8Y40d3fFW0Doa1aBE7Z2v/IDbeTtPcGL9Ss/ClIFAwBonvPXroTDQo3IfxdbFpenlQiFsb7+04mFIC1J6v0wD84Qi3bVzw6LUZBsEE8XA43RSUlqp74bEJhcoePOZv3sg9/erOmUndtdrzKr4aNdoUrrW6mplycfvT7u8aNBlH0X3dnpuA3rty+593N+/P6x8dQMDR5rNro/OFArf65J9fuvOm1Tfv6pb24/EYYyvJl+IW0xwL6ee26kZkXZSYub7Q6ucbinQ9CMi1ZpSBXHym/atnRo44uro31jyOyHQG2kUVlc3JC2mVuz/RlRfv1DvtqfpDO4Cg3u6zBwNx9TR6yc30uVQTOdz4QatgfbS7ul5cSjwIbrS7ODkAZKKW1zdRNQ9K3Hpt3+xQQJf91dzW3QBn1kVbUcTFN9oN/0CW1ejZAlzsWBroxHsusSHzl25tBkNKNZbePnX9VVuLrLe5ziZwqFXveeO4L0YKuVydnctEfzXGVVDdhwVKBhHwSeB3Um1nvfD8fnB0qbB8r/av37GYpehh0fpzTXwTJ6iSNlAfDmg/AKNinoK1uG0SIaG2r0xlsp39DAbc/keXN+4tP1hmwQC0MkdyNU0ub2ogbdFPHixLU19o9/tUEC8tYFwSP1XInf7WjeFy6WkEGY9VOD0WlJCufbHOAdER7sCTmn0svb7DYHsuIU/I6b3OANt1qMNo8crHwE7SdD+ima/N8qeLnNmis+ucdn9ptzlyA+S/Wgk4CKgc6SOat2erLfQo6s1O1ikF0AHMW6gwmECKgHlFkY8FWFjBBWfWpehMz88o8n1bdmTicB2vIOyvf+3TrHwMGJsbgrcVpWMfWR/x6cwuVpJY//9Pd4+8G3eg7fT4QmMvM2Hj/DVer5cJZFrfX7/5ESO6maOTktpK6mz7eXGoAwWU6dnVBpkIu4Mf4owhqBrO3qkkHQgNHqIeW7xo3ICmODba5CEocrDdZYsrmte/i1vl9uM/mrtpxCpv7L0KpkBxQinh4xw3F0DY+DcYWkKWR3wW6gfOBwMS8wuyYsYNTN9YYrF48ADvikQRhdrnXj/nkv/8Foe0/xF6mkQ5ocfrPv0IeT7VQUAFCBwUdGN41h8tuSlBIg+472Mqq1U9+cv3YpACHtO8ap/3nksuaHd6nMmJUZMfJg9yyOQnqoYWFhRcsi+bclG9PGlNVWqPzm5mBgOzHDLWkJW3BsmtBGPsP5cZoxtkCtBdEnXrKjJZKEB7w65f+tsrLMgeDNYxv9VUbmHvH5CBftT9W7QOnLQ9687s3lu4syR2YGtuWdMCxbMbq9ta01QFHhL4kMEfcxldm7CrXW0Wk/8wMbpOLAWmx5Ftbj4e9/9DghJhxgXb5FvAJUN4YNoE5YsxZs2lk/yQNTgVh1cgB0mC2qMuf/vtrwD+r9oH7bs7P205gDy7ClSrpkYxYJZ7TP4l4ZuUR3ybSEaGvCMxFiI7Pn/osSYHL6QAdWuCn3n5aBfnjnlPXzF+1A6XehJXQnKqS5AUqCaFhpCFNrQiHRftArdhV69pRWntdokoSVKt2QFadFCN9yo9W3RntLDvuqSWXPLBya/oDX2yKg94/CnQjK7PPVvC6W668LC1B+1KT3X+ECL6RN0Ep5unM1N9v+Wr9JhCa3PUBu25wqkohEqgCHaCWisHasrJGEBmwkR//stbi8PxKtlZidJHViJHljSbm75dn7wWhEYqbxEt2llR9uvNoU9tnEWd79gWBOQXl2tFD9lbVos2W/WdmJMglPJuLeiz91f+gzSnD3eSCHZKkGWAPUsEg48kibUbW6qt+afmkjHi1o8sUH9DKqmU8XD1t2rRIWG23Unl7m8CcP1q3cPr28hroqfITIULhv0S5lGxqsb+V/OKy90CEmzrmqlXjoTco4PcURbNlOlt3ShA5zvPJ1sO5/eLO1n79gcYw/qFDm4NG36KN3iYw/cs9102GNugImvUrdxmlSEAaDdavs1///knQFjIEESA/UTPOSQU+1c2wzqLKym538H7wp53QAtA/q5KKyK6Kfr2Qm9wRE6sGvYxeZ9HNNusUGHnxd29GCCkvkorXZb77450gch8sZ78kqqQDuyqy5vFxtHq7W8nA9Ri96P2VryhI8iTdVbsk+E0TKUgGvYxeJ/AVGUmJLm+nlQUpISRJXCaX7FY+/imqBOiOg529aUi/WDmfrwx0AMqk+aNGH61moJyv+JnVx/MHpmgDbqFrg9wkXy4YBHoZvU7gpFhVPwEPB+1btLMA9XwCYqmgVD3/s+EgRB9zVxgYLy9wdFFBiJaZmEfWguiBem/XLtfXO0vGIXcq6Kgtt7IRVquWg42StKWgl0t2e5vApGLeJ/2qTI4FOUkagk/iIC1OiWnEghPap5cOBFHarfOqjJTJRkdgBYsHQzbNNk8liC6wO7/dvLHZ4fo8Raug+8WqgEYiBJlxKhgZI/74/Pc/RqxYsQLNum4XuIX1UKD30b6X8NwHb/hw5eHqxe9uP4SC5FEhLkLlM7efcNNMdqCkSKWID5YfOvn0Y7/seR1EF75GZNjkQRmx43NSh5bVN+94b9dxJA7aNxYBvYi+7NHhs2391bxGDOSY3zwpx1XWZA5oc8qFfLDuRNWt93y37XvQMzinAQvo5ZXrQ1+2ADyr7VCUgF1KWHNdXrpLhwI0acD6k/VVoOfABvm713C+BPyjBTZewItrC/AHHFSk92il4lBjwRc0/mwExh9fu2cjQRAmlg1czI3YVkWl2Qz+H+DPRmCutcPKI2XzFSKh/5wu6OfGxQKQpNXawP8D/NkIjICdXr5lSXxiDMW0Vgh2ZNVMnExM7j/V+Mzi6O/Kdl7iz0hgZgEk8s3/2SVPi1ProIcMg4SmUBd2FKRvdrqXDvvgx1dB3yqYf6Gb8BWmg4oXbl9peWuWddXfrnwY7XnY9j0f/IU/BTrmePkcDX1p+/+Fv/AX/kIY+D935gjnRm3Q5wAAAABJRU5ErkJggg==",Uc="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAADAAAAAwCAYAAABXAvmHAAAF80lEQVRo3t2aT0wUVxzHv2/+7NZSWFd3SW1ql6BBuHChxZSmloQYgYsnD/bghcSLJ4LhoMcejMZIYoIntQkHL00kMR4aFTBAk5pNw6VpCQfJ1qiEP5ZlYXd258379sDshmUFlmWApS95h52dN/P5zvv93m/m93uCJNY2IYQAoAMIAmgC8AOAbwHUAwi5/+1mUwDmAEwBGAPwG4AogH8BOFwPTDLXXbgAgEYAzwCkANgAHPfC3KOu3HvaLsOQyxQAoOcxr4E3AYQB9AB4716AZdIdl6nHZTTzBLhPPgzgJwDpMgJf39MuYzg7EwAg3KnpKXP4tSJ6XGYBAIZrX+8PAHy2v3eZDbjTMVRmNl+MTzxz2dHpenp5wAlBYX5KrSJM4a+i0M2Nzk0BaDcAfJedin1vQoP22eeo7OiDUd0AtTyDxK+9kHN/A07G5c41A0CrADDqitD2mR7CX4nDPw7C/KoFQvcDVJALU1gc6IQT/wegWh/wxjQAdVlv3l9+AT1YC/OLryF0ExAC0HToh2tgftm8+nu9YqDecB1BFH8fURDJt8f58VsRAsL8BNC0NTgEqEBprbOenICQUazpCCGg6zp8Pl/umOM4sG0bSqmix5umWSBCSglbKheSOXjKDDLTL2HHxl2LKWh60c5rGAZOnTqFmzdvwjBWhy0uLuLKlSuYn5/fEj4YDKKrqwttbW15AtLpNJ4+fYqHD3+GWpmF9ecvEJoJUsGZ/QupiYdQ1iKwyUwXtbz5fD6eO3eOlmVRSkkpJWdmZhiJRDYdJ4RgIBDgtWvXuLS0lBsrpWQymeTY2BhDoRA1TVtdQnUfheGnMPyEbhJC24qtOAF+v5/t7e20bZvZNjs7y5qamg3HaJrGqqoq3r59m4lEgkopkqRSiul0ms+fP2dDQwNN09xJ7NgdAbquMxgM8s6dO0wmkwXw4+PjPHnyJA3D2Gnw815A9snfunWLmUymAP7Vq1cMBoPUdd2L6O2tACEEq6qq2NfXlwdPMmc2kUhk1ea9ef3wToAQgkePHmVfX1+e2ZCkZVkcHh5mXV2dV0/eWwFCCIZCIfb393NlZSUPPpVKcWhoiMeOHfPC5r0XoGkaA4EA7927lwevlKJlWXz8+DGPHz++G/A7EzA3N8cTJ07k4FOpVAH8kydPGIlEvDYbbwQsLCywqamJ/f39BQ6byWQ4OjrKcDjspcN6KyCdTnNiYqIAniSTySQ7Ojro8/kohChPAUopSikL4EnmXjV6e3t55MiR3ZyF0gVs1RzH4fLyMh89esT6+nr6fL7yFSClZCKRYCqVouM4ef9ZlsXJyUm2trayoqLCa5PamQClFG3b5tTUFM+fP8/u7m6+e/eu4DwpJT98+MAbN24wFArRMAyvhOxMgG3bjMViPH36NE3TpN/v55kzZxiNRmnbdp5/ZJfWkZERNjY2euXgpQuQUvL169esra3NrfNCCBqGwerqaj548IDpdLpARHY2urq6WFlZudMYUbqAeDzOzs7OgggrhKCu6wwEArx06RJjsdhHTSqRSDAajfLu3btsaGjYn0hcW1u76dfYoUOH2NLSwuHh4YIXvKz/xONxXrhwoSQBO8oFkdz0g54kUqkUotEoLl68iIGBASwtLeXGCCFgGAZ8Ph/8fn9JDHuSzLJtG3Nzc7h69SouX76MN2/eIJPJFJXN8FRA9oln+5riyNZ1I6WwvLyMwcFBtLW14f79+4jFYrm0zHbzS2vzi04xdS/HcfD27Vu8ePECur56ejweRyKR2PZsTE9Po7u7G9evX0dzczPOnj2L6enpkuppAsAMgOqtsnNr7TWb15FSwrZtOI5TQiZRQNM06LoOTdOglEImk9mWQQCYNQBMFpNeJAnbtmHbtid+QRKO45Qkfo2AKQ3A7xvl7cq85bLTLwHIAyhAujVkhN1yzUErMQ1lS0wHusinuwcst7fuwVaCnbaMWyseAWAd/EL3/2KrwQabPYbKaLPHs402e4gtttt841Ywv3eLgeE9eAF0AMy7AfZ3d5n/Y6PtNv8Bp+yd9NWMHOkAAAAASUVORK5CYII=",jr={claude:(a,e)=>a("svg",{width:e,height:e,viewBox:"0 0 32 32",xmlns:"http://www.w3.org/2000/svg","aria-hidden":"true",focusable:"false",style:{display:"block",flexShrink:0}},a("image",{href:Pc,width:32,height:32})),openai:(a,e)=>a("svg",{width:e,height:e,fill:"currentColor",viewBox:"176 176 364 364",xmlns:"http://www.w3.org/2000/svg","aria-hidden":"true",focusable:"false",style:{display:"block",flexShrink:0}},a("path",{d:"M508.749 317.399C516.777 287.314 508.991 253.884 485.389 230.282C461.788 206.681 428.36 198.895 398.273 206.923C376.231 184.928 343.39 174.956 311.148 183.596C278.906 192.234 255.45 217.292 247.36 247.361C217.291 255.451 192.233 278.91 183.595 311.149C174.957 343.391 184.927 376.232 206.924 398.274C198.896 428.359 206.683 461.789 230.284 485.391C253.885 508.992 287.313 516.779 317.401 508.75C339.442 530.745 372.286 540.717 404.525 532.079C436.767 523.441 460.223 498.384 468.313 468.315C498.383 460.224 523.44 436.766 532.078 404.526C540.716 372.285 530.747 339.443 508.749 317.402V317.399ZM470.899 244.776C486.892 260.77 493.488 282.601 490.687 303.412L415.577 260.046C412.411 258.218 408.509 258.218 405.345 260.046L317.401 310.82V277.526C317.401 275.191 318.652 273.005 320.676 271.837L387.644 233.174C414.178 218.353 448.346 222.223 470.901 244.776H470.899ZM357.837 311.144L398.275 334.491V381.185L357.837 404.532L317.398 381.185V334.491L357.837 311.144ZM264.776 269.693C265.207 239.305 285.644 211.649 316.453 203.393C338.3 197.54 360.505 202.744 377.127 215.573L302.014 258.937C298.848 260.764 296.898 264.144 296.898 267.798V369.346L268.065 352.699C266.043 351.531 264.776 349.353 264.776 347.017V269.691V269.693ZM203.391 316.454C209.244 294.608 224.854 277.978 244.276 269.999V356.73C244.276 360.384 246.226 363.763 249.392 365.591L337.337 416.365L308.503 433.013C306.481 434.181 303.961 434.188 301.939 433.02L234.971 394.357C208.868 378.789 195.138 347.261 203.391 316.454ZM244.775 470.9C228.781 454.906 222.186 433.075 224.986 412.264L300.096 455.63C303.263 457.457 307.164 457.457 310.328 455.63L398.273 404.856V438.149C398.273 440.485 397.022 442.671 394.997 443.839L328.029 482.502C301.495 497.322 267.327 493.452 244.772 470.9H244.775ZM450.897 445.982C450.466 476.371 430.029 504.027 399.22 512.283C377.373 518.136 355.168 512.932 338.547 500.102L413.659 456.738C416.826 454.911 418.775 451.532 418.775 447.877V346.329L447.609 362.977C449.631 364.145 450.897 366.323 450.897 368.659V445.985V445.982ZM512.282 399.221C506.429 421.068 490.819 437.697 471.397 445.676V358.946C471.397 355.292 469.448 351.912 466.281 350.085L378.336 299.311L407.17 282.663C409.192 281.495 411.712 281.487 413.734 282.655L480.702 321.318C506.805 336.887 520.536 368.415 512.282 399.221Z"})),deepseek:(a,e)=>a("svg",{width:e,height:e,viewBox:"0 0 30 30",xmlns:"http://www.w3.org/2000/svg","aria-hidden":"true",focusable:"false",style:{display:"block",flexShrink:0}},a("path",{fill:`${At}4D6BFE`,d:"M27.501 8.46875C27.249 8.3457 27.1406 8.58008 26.9932 8.69922C26.9434 8.73828 26.9004 8.78906 26.8584 8.83398C26.4902 9.22852 26.0605 9.48633 25.5 9.45508C24.6787 9.41016 23.9785 9.66797 23.3594 10.2969C23.2275 9.52148 22.79 9.05859 22.125 8.76172C21.7764 8.60742 21.4238 8.45312 21.1807 8.11719C21.0098 7.87891 20.9639 7.61328 20.8779 7.35156C20.8242 7.19336 20.7695 7.03125 20.5879 7.00391C20.3906 6.97266 20.3135 7.13867 20.2363 7.27734C19.9258 7.84375 19.8066 8.46875 19.8174 9.10156C19.8447 10.5234 20.4453 11.6562 21.6367 12.4629C21.7725 12.5547 21.8076 12.6484 21.7646 12.7832C21.6836 13.0605 21.5869 13.3301 21.501 13.6074C21.4473 13.7852 21.3662 13.8242 21.1768 13.7461C20.5225 13.4727 19.957 13.0684 19.458 12.5781C18.6104 11.7578 17.8438 10.8516 16.8877 10.1426C16.6631 9.97656 16.4395 9.82227 16.207 9.67578C15.2314 8.72656 16.335 7.94727 16.5898 7.85547C16.8574 7.75977 16.6826 7.42773 15.8193 7.43164C14.957 7.43555 14.167 7.72461 13.1611 8.10938C13.0137 8.16797 12.8594 8.21094 12.7002 8.24414C11.7871 8.07227 10.8389 8.0332 9.84766 8.14453C7.98242 8.35352 6.49219 9.23633 5.39648 10.7441C4.08105 12.5547 3.77148 14.6133 4.15039 16.7617C4.54883 19.0234 5.70215 20.8984 7.47559 22.3633C9.31348 23.8809 11.4307 24.625 13.8457 24.4824C15.3125 24.3984 16.9463 24.2012 18.7881 22.6406C19.2529 22.8711 19.7402 22.9629 20.5498 23.0332C21.1729 23.0918 21.7725 23.002 22.2373 22.9062C22.9648 22.752 22.9141 22.0781 22.6514 21.9531C20.5186 20.959 20.9863 21.3633 20.5605 21.0371C21.6445 19.752 23.2783 18.418 23.917 14.0977C23.9668 13.7539 23.9238 13.5391 23.917 13.2598C23.9131 13.0918 23.9512 13.0254 24.1445 13.0059C24.6787 12.9453 25.1973 12.7988 25.6738 12.5352C27.0557 11.7793 27.6123 10.5391 27.7441 9.05078C27.7637 8.82422 27.7402 8.58789 27.501 8.46875ZM15.46 21.8613C13.3926 20.2344 12.3906 19.6992 11.9766 19.7227C11.5898 19.7441 11.6592 20.1875 11.7441 20.4766C11.833 20.7617 11.9492 20.959 12.1123 21.209C12.2246 21.375 12.3018 21.623 12 21.8066C11.334 22.2207 10.1768 21.668 10.1221 21.6406C8.77539 20.8477 7.64941 19.7988 6.85547 18.3652C6.08984 16.9844 5.64453 15.5039 5.57129 13.9238C5.55176 13.541 5.66406 13.4062 6.04297 13.3379C6.54199 13.2461 7.05762 13.2266 7.55664 13.2988C9.66602 13.6074 11.4619 14.5527 12.9668 16.0469C13.8262 16.9004 14.4766 17.918 15.1465 18.9121C15.8584 19.9688 16.625 20.9746 17.6006 21.7988C17.9443 22.0879 18.2197 22.3086 18.4824 22.4707C17.6895 22.5586 16.3652 22.5781 15.46 21.8613ZM16.4502 15.4805C16.4502 15.3105 16.5859 15.1758 16.7568 15.1758C16.7949 15.1758 16.8301 15.1836 16.8613 15.1953C16.9033 15.2109 16.9424 15.2344 16.9727 15.2695C17.0273 15.3223 17.0586 15.4004 17.0586 15.4805C17.0586 15.6504 16.9229 15.7852 16.7529 15.7852C16.582 15.7852 16.4502 15.6504 16.4502 15.4805ZM19.5273 17.0625C19.3301 17.1426 19.1328 17.2129 18.9434 17.2207C18.6494 17.2344 18.3281 17.1152 18.1533 16.9688C17.8828 16.7422 17.6895 16.6152 17.6074 16.2168C17.5732 16.0469 17.5928 15.7852 17.623 15.6348C17.6934 15.3105 17.6152 15.1035 17.3877 14.9141C17.2012 14.7598 16.9658 14.7188 16.7061 14.7188C16.6094 14.7188 16.5205 14.6758 16.4541 14.6406C16.3457 14.5859 16.2568 14.4512 16.3418 14.2852C16.3691 14.2324 16.501 14.1016 16.5322 14.0781C16.8838 13.877 17.29 13.9434 17.666 14.0938C18.0146 14.2363 18.2773 14.498 18.6562 14.8672C19.0439 15.3145 19.1133 15.4395 19.334 15.7734C19.5078 16.0371 19.667 16.3066 19.7754 16.6152C19.8408 16.8066 19.7559 16.9648 19.5273 17.0625Z"})),grok:(a,e)=>a("svg",{width:e,height:e,viewBox:"0 0 34 34",xmlns:"http://www.w3.org/2000/svg","aria-hidden":"true",focusable:"false",style:{display:"block",flexShrink:0}},a("path",{fill:"currentColor",d:"M13.2371 21.0407L24.3186 12.8506C24.8619 12.4491 25.6384 12.6057 25.8973 13.2294C27.2597 16.5185 26.651 20.4712 23.9403 23.1851C21.2297 25.8989 17.4581 26.4941 14.0108 25.1386L10.2449 26.8843C15.6463 30.5806 22.2053 29.6665 26.304 25.5601C29.5551 22.3051 30.562 17.8683 29.6205 13.8673L29.629 13.8758C28.2637 7.99809 29.9647 5.64871 33.449 0.844576C33.5314 0.730667 33.6139 0.616757 33.6964 0.5L29.1113 5.09055V5.07631L13.2343 21.0436"}),a("path",{fill:"currentColor",d:"M10.9503 23.0313C7.07343 19.3235 7.74185 13.5853 11.0498 10.2763C13.4959 7.82722 17.5036 6.82767 21.0021 8.2971L24.7595 6.55998C24.0826 6.07017 23.215 5.54334 22.2195 5.17313C17.7198 3.31926 12.3326 4.24192 8.67479 7.90126C5.15635 11.4239 4.0499 16.8403 5.94992 21.4622C7.36924 24.9165 5.04257 27.3598 2.69884 29.826C1.86829 30.7002 1.0349 31.5745 0.36364 32.5L10.9474 23.0341"})),glm:(a,e)=>a("svg",{width:e,height:e,viewBox:"0 0 30 30",xmlns:"http://www.w3.org/2000/svg","aria-hidden":"true",focusable:"false",style:{display:"block",flexShrink:0}},a("path",{fill:`${At}2D2D2D`,stroke:`${At}FFF`,strokeWidth:"0.6317",strokeMiterlimit:"10",d:"M24.51,28.51H5.49c-2.21,0-4-1.79-4-4V5.49c0-2.21,1.79-4,4-4h19.03c2.21,0,4,1.79,4,4v19.03   C28.51,26.72,26.72,28.51,24.51,28.51z"}),a("path",{fill:`${At}FFF`,d:"M15.47,7.1l-1.3,1.85c-0.2,0.29-0.54,0.47-0.9,0.47h-7.1V7.09C6.16,7.1,15.47,7.1,15.47,7.1z"}),a("polygon",{fill:`${At}FFF`,points:"24.3,7.1 13.14,22.91 5.7,22.91 16.86,7.1"}),a("path",{fill:`${At}FFF`,d:"M14.53,22.91l1.31-1.86c0.2-0.29,0.54-0.47,0.9-0.47h7.09v2.33H14.53z"})),kimi:(a,e)=>a("svg",{width:e,height:e,viewBox:"0 0 48 48",xmlns:"http://www.w3.org/2000/svg","aria-hidden":"true",focusable:"false",style:{display:"block",flexShrink:0}},a("image",{href:Uc,width:48,height:48})),goose:(a,e)=>a("svg",{width:e,height:e,fill:"currentColor",viewBox:"0 0 45 45",xmlns:"http://www.w3.org/2000/svg","aria-hidden":"true",focusable:"false",style:{display:"block",flexShrink:0}},a("path",{d:"M43.2098 39.2492L39.8118 36.4522C37.9646 34.9318 36.3923 33.1051 35.1631 31.0529C33.4647 28.2172 31.1178 25.8243 28.3164 24.071L26.9482 23.2744C26.4794 22.9485 26.1525 22.4405 26.106 21.8675C26.0762 21.4981 26.1647 21.1678 26.3712 20.8771C27.0837 19.873 30.9617 15.6995 31.6365 15.1411C32.5056 14.4228 33.4739 13.8253 34.3724 13.1412C34.5001 13.0438 34.6283 12.9469 34.7545 12.8481C34.7589 12.8437 34.7653 12.8403 34.7692 12.8363C35.0574 12.6088 35.3295 12.3671 35.5458 12.0803C36.5993 10.8604 36.5783 9.82938 36.5783 9.82938C36.5783 9.82938 36.5793 9.8284 36.5798 9.82791C36.4677 9.5534 36.0645 8.69902 35.2449 8.29825C35.9696 8.28406 36.7872 8.55564 37.1582 8.91873C37.6039 8.21947 37.8922 7.76585 38.3404 7.00347C38.4471 6.82241 38.5038 6.48771 38.2998 6.30029C38.2998 6.30029 38.2988 6.30029 38.2978 6.30029C38.2978 6.30029 38.2978 6.29931 38.2978 6.29833C38.2939 6.29442 38.289 6.29148 38.2851 6.28757C38.2812 6.28365 38.2787 6.27925 38.2743 6.27485C38.2743 6.27485 38.2734 6.27485 38.2724 6.27485C38.2724 6.27485 38.2724 6.27387 38.2724 6.27289C38.2641 6.26457 38.2548 6.25821 38.246 6.25038C38.2406 6.245 38.2362 6.23864 38.2313 6.23276C38.2254 6.22787 38.219 6.22347 38.2137 6.21808C38.2053 6.20977 38.2 6.19949 38.1911 6.19166C38.1911 6.19166 38.1897 6.19117 38.1892 6.19166C38.1892 6.19166 38.1892 6.19068 38.1892 6.1897C38.1853 6.18579 38.1804 6.18285 38.1765 6.17894C38.1726 6.17502 38.1696 6.17013 38.1657 6.16621C38.1657 6.16621 38.1642 6.16572 38.1637 6.16621C38.1637 6.16621 38.1637 6.16524 38.1637 6.16426C37.9763 5.9602 37.6416 6.01697 37.4606 6.12364C36.4692 6.70693 35.5047 7.33475 34.6351 7.88525C34.6351 7.88525 33.6046 7.86372 32.3842 8.91775C32.097 9.13452 31.8552 9.4066 31.6282 9.69433C31.6238 9.69873 31.6199 9.7046 31.6164 9.70901C31.5171 9.83476 31.4202 9.96297 31.3233 10.0912C30.6387 10.9901 30.0417 11.958 29.3234 12.8271C28.7656 13.5023 24.5915 17.3798 23.5874 18.0923C23.2967 18.2988 22.9669 18.3879 22.597 18.3575C22.0245 18.3115 21.5161 17.9842 21.1902 17.5154L20.3935 16.1472C18.6402 13.3448 16.2474 10.9989 13.4117 9.30041C11.3594 8.0712 9.5332 6.49847 8.01234 4.65172L5.2153 1.25377C5.0773 1.08642 4.81306 1.11382 4.71422 1.30662C4.39615 1.92612 3.78888 3.23411 3.32353 4.99327C3.31227 5.03487 3.32206 5.07891 3.34946 5.11218C3.92786 5.81095 5.26717 7.35089 6.8624 8.65351C6.97348 8.74403 6.88246 8.92313 6.74447 8.88496C5.36846 8.51013 4.03062 7.90825 3.02944 7.39542C2.94772 7.35383 2.84887 7.4057 2.83713 7.49672C2.68152 8.74354 2.64139 10.1127 2.80581 11.5562C2.8107 11.6032 2.84055 11.6438 2.8841 11.6629C4.02572 12.1596 5.85143 12.8804 7.76816 13.3389C7.90713 13.3722 7.90273 13.5723 7.76229 13.5992C6.26982 13.8801 4.70688 13.9427 3.43656 13.9261C3.3475 13.9251 3.28193 14.0093 3.30591 14.0949C3.56085 14.9958 3.90632 15.9118 4.3619 16.8342C4.55029 17.2487 4.75532 17.6553 4.97504 18.0532C5.01271 18.1212 5.08562 18.1618 5.16343 18.1584C6.21207 18.107 7.47946 17.9964 8.75369 17.7713C8.97095 17.7331 9.08741 18.0189 8.90391 18.1417C8.03877 18.7201 7.11588 19.2183 6.25758 19.6283C6.14259 19.6836 6.1054 19.8304 6.18125 19.9327C6.69114 20.6236 7.25191 21.2774 7.86114 21.8866C7.86114 21.8866 10.8608 24.9763 10.9425 25.2185C12.6928 23.4261 15.5701 21.4394 18.7474 19.7047C14.4921 23.1672 12.1198 25.7235 10.9258 27.1758L10.0935 28.3439C9.66091 28.9507 9.2856 29.5951 8.97193 30.2709C7.92231 32.5292 6.19201 37.0966 6.19201 37.0966C6.0594 37.4543 6.16755 37.8072 6.39753 38.0371C6.40292 38.0425 6.4083 38.0479 6.41417 38.0528C6.41955 38.0582 6.42445 38.0641 6.42983 38.0694C6.66031 38.2999 7.01263 38.4076 7.37033 38.275C7.37033 38.275 11.9368 36.5447 14.1961 35.495C14.8719 35.1814 15.5168 34.8056 16.1231 34.3735L17.4095 33.457C18.0907 32.9715 19.0234 33.0489 19.615 33.6405L22.5804 36.6058C23.1896 37.2151 23.8433 37.7758 24.5343 38.2857C24.637 38.3611 24.7833 38.3244 24.8386 38.2094C25.2492 37.3516 25.7473 36.4277 26.3252 35.5631C26.4481 35.3796 26.7343 35.4965 26.6957 35.7133C26.4701 36.988 26.3605 38.2554 26.3086 39.3035C26.3047 39.3809 26.3458 39.4543 26.4138 39.4919C26.8112 39.7121 27.2178 39.9172 27.6327 40.1051C28.5551 40.5606 29.4717 40.9066 30.3721 41.1611C30.4577 41.185 30.5419 41.1195 30.5409 41.0304C30.5237 39.7596 30.5864 38.1967 30.8677 36.7047C30.8942 36.5638 31.0943 36.5593 31.1281 36.6988C31.5861 38.616 32.3069 40.4417 32.8041 41.5829C32.8231 41.6264 32.8633 41.6558 32.9107 41.6612C34.3543 41.8256 35.7234 41.7855 36.9703 41.6298C37.0618 41.6186 37.1136 41.5197 37.0715 41.4375C36.5587 40.4364 35.9568 39.0975 35.582 37.7225C35.5443 37.584 35.7229 37.4935 35.8135 37.6046C37.1161 39.1998 38.656 40.5391 39.3548 41.1175C39.3881 41.1449 39.4326 41.1542 39.4737 41.1434C41.2333 40.6786 42.5413 40.0713 43.1604 39.7528C43.3532 39.6539 43.3806 39.3897 43.2132 39.2517L43.2098 39.2492Z"})),pi:(a,e)=>a("svg",{width:e,height:e,viewBox:"0 0 800 800",xmlns:"http://www.w3.org/2000/svg","aria-hidden":"true",focusable:"false",style:{display:"block",flexShrink:0}},a("rect",{width:800,height:800,rx:120,fill:`${At}09090b`}),a("path",{fill:`${At}fff`,fillRule:"evenodd",d:"M165.29 165.29 H517.36 V400 H400 V517.36 H282.65 V634.72 H165.29 Z M282.65 282.65 V400 H400 V282.65 Z"}),a("path",{fill:`${At}fff`,d:"M517.36 400 H634.72 V634.72 H517.36 Z"})),gemini:(a,e)=>a("svg",{width:e,height:e,fill:"currentColor",fillRule:"evenodd",viewBox:"0 0 24 24",xmlns:"http://www.w3.org/2000/svg","aria-hidden":"true",focusable:"false",style:{display:"block",flexShrink:0}},a("path",{d:"M20.616 10.835a14.147 14.147 0 01-4.45-3.001 14.111 14.111 0 01-3.678-6.452.503.503 0 00-.975 0 14.134 14.134 0 01-3.679 6.452 14.155 14.155 0 01-4.45 3.001c-.65.28-1.318.505-2.002.678a.502.502 0 000 .975c.684.172 1.35.397 2.002.677a14.147 14.147 0 014.45 3.001 14.112 14.112 0 013.679 6.453.502.502 0 00.975 0c.172-.685.397-1.351.677-2.003a14.145 14.145 0 013.001-4.45 14.113 14.113 0 016.453-3.678.503.503 0 000-.975 13.245 13.245 0 01-2.003-.678z"})),google:(a,e)=>a("svg",{width:e,height:e,viewBox:"0 0 24 24",xmlns:"http://www.w3.org/2000/svg","aria-hidden":"true",focusable:"false",style:{display:"block",flexShrink:0}},a("path",{fill:`${At}4285F4`,d:"M23 12.245c0-.905-.075-1.565-.236-2.25h-10.54v4.083h6.186c-.124 1.014-.797 2.542-2.294 3.569l-.021.136 3.332 2.53.23.022C21.779 18.417 23 15.593 23 12.245z"}),a("path",{fill:`${At}34A853`,d:"M12.225 23c3.03 0 5.574-.978 7.433-2.665l-3.542-2.688c-.948.648-2.22 1.1-3.891 1.1a6.745 6.745 0 01-6.386-4.572l-.132.011-3.465 2.628-.045.124C4.043 20.531 7.835 23 12.225 23z"}),a("path",{fill:`${At}FBBC05`,d:"M5.84 14.175A6.65 6.65 0 015.463 12c0-.758.138-1.491.361-2.175l-.006-.147-3.508-2.67-.115.054A10.831 10.831 0 001 12c0 1.772.436 3.447 1.197 4.938l3.642-2.763z"}),a("path",{fill:`${At}EB4335`,d:"M12.225 5.253c2.108 0 3.529.892 4.34 1.638l3.167-3.031C17.787 2.088 15.255 1 12.225 1 7.834 1 4.043 3.469 2.197 7.062l3.63 2.763a6.77 6.77 0 016.398-4.572z"})),nvidia:(a,e)=>a("svg",{width:e,height:e,fill:"currentColor",fillRule:"evenodd",viewBox:"0 0 24 24",xmlns:"http://www.w3.org/2000/svg","aria-hidden":"true",focusable:"false",style:{display:"block",flexShrink:0}},a("path",{d:"M10.212 8.976V7.62c.127-.01.256-.017.388-.021 3.596-.117 5.957 3.184 5.957 3.184s-2.548 3.647-5.282 3.647a3.227 3.227 0 01-1.063-.175v-4.109c1.4.174 1.681.812 2.523 2.258l1.873-1.627a4.905 4.905 0 00-3.67-1.846 6.594 6.594 0 00-.729.044m0-4.476v2.025c.13-.01.259-.019.388-.024 5.002-.174 8.261 4.226 8.261 4.226s-3.743 4.69-7.643 4.69c-.338 0-.675-.031-1.007-.092v1.25c.278.038.558.057.838.057 3.629 0 6.253-1.91 8.794-4.169.421.347 2.146 1.193 2.501 1.564-2.416 2.083-8.048 3.763-11.24 3.763-.308 0-.603-.02-.894-.048V19.5H24v-15H10.21zm0 9.756v1.068c-3.356-.616-4.287-4.21-4.287-4.21a7.173 7.173 0 014.287-2.138v1.172h-.005a3.182 3.182 0 00-2.502 1.178s.615 2.276 2.507 2.931m-5.961-3.3c1.436-1.935 3.604-3.148 5.961-3.336V6.523C5.81 6.887 2 10.723 2 10.723s2.158 6.427 8.21 7.015v-1.166C5.77 16 4.25 10.958 4.25 10.958h-.002z"})),mistral:(a,e)=>a("svg",{width:e,height:e,fill:"currentColor",fillRule:"evenodd",viewBox:"0 0 24 24",xmlns:"http://www.w3.org/2000/svg","aria-hidden":"true",focusable:"false",style:{display:"block",flexShrink:0}},a("path",{clipRule:"evenodd",d:"M3.428 3.4h3.429v3.428h3.429v3.429h-.002 3.431V6.828h3.427V3.4h3.43v13.714H24v3.429H13.714v-3.428h-3.428v-3.429h-3.43v3.428h3.43v3.429H0v-3.429h3.428V3.4zm10.286 13.715h3.428v-3.429h-3.427v3.429z"})),llama:(a,e)=>a("svg",{width:e,height:e,fill:"currentColor",fillRule:"evenodd",viewBox:"0 0 24 24",xmlns:"http://www.w3.org/2000/svg","aria-hidden":"true",focusable:"false",style:{display:"block",flexShrink:0}},a("path",{d:"M6.897 4c1.915 0 3.516.932 5.43 3.376l.282-.373c.19-.246.383-.484.58-.71l.313-.35C14.588 4.788 15.792 4 17.225 4c1.273 0 2.469.557 3.491 1.516l.218.213c1.73 1.765 2.917 4.71 3.053 8.026l.011.392.002.25c0 1.501-.28 2.759-.818 3.7l-.14.23-.108.153c-.301.42-.664.758-1.086 1.009l-.265.142-.087.04a3.493 3.493 0 01-.302.118 4.117 4.117 0 01-1.33.208c-.524 0-.996-.067-1.438-.215-.614-.204-1.163-.56-1.726-1.116l-.227-.235c-.753-.812-1.534-1.976-2.493-3.586l-1.43-2.41-.544-.895-1.766 3.13-.343.592C7.597 19.156 6.227 20 4.356 20c-1.21 0-2.205-.42-2.936-1.182l-.168-.184c-.484-.573-.837-1.311-1.043-2.189l-.067-.32a8.69 8.69 0 01-.136-1.288L0 14.468c.002-.745.06-1.49.174-2.23l.1-.573c.298-1.53.828-2.958 1.536-4.157l.209-.34c1.177-1.83 2.789-3.053 4.615-3.16L6.897 4zm-.033 2.615l-.201.01c-.83.083-1.606.673-2.252 1.577l-.138.199-.01.018c-.67 1.017-1.185 2.378-1.456 3.845l-.004.022a12.591 12.591 0 00-.207 2.254l.002.188c.004.18.017.36.04.54l.043.291c.092.503.257.908.486 1.208l.117.137c.303.323.698.492 1.17.492 1.1 0 1.796-.676 3.696-3.641l2.175-3.4.454-.701-.139-.198C9.11 7.3 8.084 6.616 6.864 6.616zm10.196-.552l-.176.007c-.635.048-1.223.359-1.82.933l-.196.198c-.439.462-.887 1.064-1.367 1.807l.266.398c.18.274.362.56.55.858l.293.475 1.396 2.335.695 1.114c.583.926 1.03 1.6 1.408 2.082l.213.262c.282.326.529.54.777.673l.102.05c.227.1.457.138.718.138.176.002.35-.023.518-.073.338-.104.61-.32.813-.637l.095-.163.077-.162c.194-.459.29-1.06.29-1.785l-.006-.449c-.08-2.871-.938-5.372-2.2-6.798l-.176-.189c-.67-.683-1.444-1.074-2.27-1.074z"})),qwen:(a,e)=>a("svg",{width:e,height:e,fill:"currentColor",fillRule:"evenodd",viewBox:"0 0 24 24",xmlns:"http://www.w3.org/2000/svg","aria-hidden":"true",focusable:"false",style:{display:"block",flexShrink:0}},a("path",{d:"M19.713 2.825h-5.907c0-.251-.066-.503-.196-.728L12.819.728A1.46 1.46 0 0 0 11.559 0h-1.58c-.52 0-1 .275-1.26.728l-2.42 4.19a1.45 1.45 0 0 0 0 1.453l.791 1.37c.26.448.74.727 1.26.727h11.36c.52 0 1-.275 1.26-.728l.79-1.37a1.45 1.45 0 0 0 0-1.451l-.79-1.37a1.46 1.46 0 0 0-1.26-.728zM.195 9.905l2.951 5.115a1.46 1.46 0 0 0-.531.531l-.791 1.37a1.45 1.45 0 0 0 0 1.452l.79 1.37c.26.448.74.727 1.26.727h4.84c.52 0 1-.275 1.26-.728l.79-1.37a1.45 1.45 0 0 0 0-1.451L5.086 7.083a1.46 1.46 0 0 0-1.26-.728h-1.58c-.52 0-1 .276-1.26.728l-.79 1.37a1.45 1.45 0 0 0 0 1.452m15.888 13.367 2.951-5.115c.217.125.469.196.728.196h1.582c.52 0 1-.275 1.26-.728l.79-1.37a1.45 1.45 0 0 0 0-1.451l-2.42-4.191a1.46 1.46 0 0 0-1.259-.728h-1.582c-.52 0-1 .276-1.259.728l-5.678 9.838a1.45 1.45 0 0 0 0 1.452l.79 1.37c.26.448.74.727 1.26.727h1.582c.52 0 1-.275 1.26-.728z"})),minimax:(a,e)=>a("svg",{width:e,height:e,fill:"currentColor",fillRule:"evenodd",viewBox:"0 0 24 24",xmlns:"http://www.w3.org/2000/svg","aria-hidden":"true",focusable:"false",style:{display:"block",flexShrink:0}},a("path",{d:"M16.278 2c1.156 0 2.093.927 2.093 2.07v12.501a.74.74 0 00.744.709.74.74 0 00.743-.709V9.099a2.06 2.06 0 012.071-2.049A2.06 2.06 0 0124 9.1v6.561a.649.649 0 01-.652.645.649.649 0 01-.653-.645V9.1a.762.762 0 00-.766-.758.762.762 0 00-.766.758v7.472a2.037 2.037 0 01-2.048 2.026 2.037 2.037 0 01-2.048-2.026v-12.5a.785.785 0 00-.788-.753.785.785 0 00-.789.752l-.001 15.904A2.037 2.037 0 0113.441 22a2.037 2.037 0 01-2.048-2.026V18.04c0-.356.292-.645.652-.645.36 0 .652.289.652.645v1.934c0 .263.142.506.372.638.23.131.514.131.744 0a.734.734 0 00.372-.638V4.07c0-1.143.937-2.07 2.093-2.07zm-5.674 0c1.156 0 2.093.927 2.093 2.07v11.523a.648.648 0 01-.652.645.648.648 0 01-.652-.645V4.07a.785.785 0 00-.789-.78.785.785 0 00-.789.78v14.013a2.06 2.06 0 01-2.07 2.048 2.06 2.06 0 01-2.071-2.048V9.1a.762.762 0 00-.766-.758.762.762 0 00-.766.758v3.8a2.06 2.06 0 01-2.071 2.049A2.06 2.06 0 010 12.9v-1.378c0-.357.292-.646.652-.646.36 0 .653.29.653.646V12.9c0 .418.343.757.766.757s.766-.339.766-.757V9.099a2.06 2.06 0 012.07-2.048 2.06 2.06 0 012.071 2.048v8.984c0 .419.343.758.767.758.423 0 .766-.339.766-.758V4.07c0-1.143.937-2.07 2.093-2.07z"})),antigravity:(a,e)=>a("svg",{width:e,height:e,fill:"currentColor",fillRule:"evenodd",viewBox:"0 0 24 24",xmlns:"http://www.w3.org/2000/svg","aria-hidden":"true",focusable:"false",style:{display:"block",flexShrink:0}},a("path",{d:"M21.751 22.607c1.34 1.005 3.35.335 1.508-1.508C17.73 15.74 18.904 1 12.037 1 5.17 1 6.342 15.74.815 21.1c-2.01 2.009.167 2.511 1.507 1.506 5.192-3.517 4.857-9.714 9.715-9.714 4.857 0 4.522 6.197 9.714 9.715z"}))};function Dc(a,e,t,o){const n=e!=="unknown"?Ec[e]:(o||"M").trim().charAt(0).toUpperCase()||"\u2022";return a("span",{className:"nm-brand-monogram","data-monogram":"true","aria-hidden":"true",style:{display:"inline-flex",alignItems:"center",justifyContent:"center",width:`${t}px`,height:`${t}px`,fontSize:`${Math.max(10,Math.round(t*.68))}px`,fontWeight:600,lineHeight:1,color:"var(--nm-muted, currentColor)",userSelect:"none"}},n)}const cl=new WeakMap;function pl(a,e,t){const o=jr[e];if(typeof o!="function")return null;if(typeof a!="function")return o(a,t);let n=cl.get(a);n||(n=new Map,cl.set(a,n));const r=`${e}:${t}`;if(n.has(r))return n.get(r);const i=o(a,t);return n.set(r,i),i}function st(a,e){const t=a.createElement,o=e.brand||Fa({model:e.model,platform:e.platform,groupId:e.groupId,groupLabel:e.groupLabel}),n=typeof e.size=="number"&&Number.isFinite(e.size)?e.size:16,r=Math.max(14,Math.min(48,Math.round(n))),i=e.title||Ht[o]||"Modelo",l=e.hostIcons||(e.hostUI?Qa(e.hostUI):null),d=l&&(o==="claude"?l.claude:o==="openai"?l.openai:o==="grok"?l.grok:o==="deepseek"?l.deepseek:o==="glm"?l.glm:o==="kimi"?l.kimi:o==="goose"?l.goose:o==="pi"?l.pi:null),s=jr[o],c=typeof d=="function"?t(d,{size:r}):typeof s=="function"?pl(t,o,r):Dc(t,o,r,String(e.model||e.groupLabel||i));return t("span",{className:e.className?`nm-brand-logo ${e.className}`:"nm-brand-logo","data-brand":o,"data-host-icon":typeof d=="function"?"true":"false","data-official-artwork":typeof s=="function"?"true":"false",title:i,"aria-label":i,role:"img",style:{display:"inline-flex",alignItems:"center",justifyContent:"center",width:`${r}px`,height:`${r}px`,flexShrink:0,color:"currentColor",verticalAlign:"middle",lineHeight:1}},c)}const gn=`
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
`;function Rc(a,e,t=16){const o=a.createElement,n={viewBox:"0 0 24 24",width:t,height:t,fill:"none",stroke:"currentColor",strokeWidth:1.75,strokeLinecap:"round",strokeLinejoin:"round","aria-hidden":"true",focusable:"false",style:{display:"block",flexShrink:0}};switch(e){case"test":return o("svg",n,o("polyline",{points:"22 12 18 12 15 21 9 3 6 12 2 12"}));case"qualify":return o("svg",n,o("path",{d:"m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275L12 3Z"}));case"auto":return o("svg",n,o("circle",{cx:12,cy:12,r:3}),o("path",{d:"M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.6.78 1 1.51 1H21a2 2 0 1 1 0 4h-.09c-.73 0-1.25.4-1.51 1z"}));case"vip":return o("svg",n,o("path",{d:"M3 18h18l-1.5-9-4.5 4-3-6-3 6-4.5-4L3 18z"}));case"block":return o("svg",n,o("circle",{cx:12,cy:12,r:9}),o("line",{x1:5.6,y1:5.6,x2:18.4,y2:18.4}));case"pin":return o("svg",n,o("line",{x1:12,y1:17,x2:12,y2:22}),o("path",{d:"M5 17h14v-1.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V6h1a2 2 0 0 0 0-4H8a2 2 0 0 0 0 4h1v4.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24Z"}));case"apply":return o("svg",n,o("polyline",{points:"20 6 9 17 4 12"}));case"power":default:return o("svg",n,o("path",{d:"M18.36 6.64a9 9 0 1 1-12.73 0"}),o("line",{x1:12,y1:2,x2:12,y2:12}))}}function ct(a,e){var t,o;const n=a.createElement,r=e["aria-label"],i=e.title||r,l=Rc(a,e.kind,16),d=(t=e.hostUI)==null?void 0:t.IconButton,s=(o=e.hostUI)==null?void 0:o.Tooltip;let c;if(typeof d=="function"){const m=e.destructive?"destructive-quiet":e.active?"tint":"bare";c=n(d,{"aria-label":r,"aria-pressed":e.active!==void 0?e.active?"true":"false":void 0,icon:l,variant:m,size:"xs",shape:"control",disabled:!!(e.disabled||e.busy),title:i,onClick:e.onClick,...e.dataAttrs||{}})}else c=n("button",{type:"button",className:"nm-icon-action","aria-label":r,"aria-pressed":e.active!==void 0?e.active?"true":"false":void 0,"data-active":e.active?"true":"false","data-destructive":e.destructive?"true":void 0,"data-busy":e.busy?"true":void 0,"data-icon-action":e.kind,title:i,disabled:!!(e.disabled||e.busy),onClick:e.onClick,...e.dataAttrs||{}},l);return typeof s=="function"&&i?n(s,{content:i},c):c}function Kr(a,e,t){const o=a.createElement;return o("div",{className:"nm-icon-action-group",role:"group","aria-label":e},...t)}const ml={live:"ao vivo",stale:"desatualizado",error:"erro"};function zo(a){if(a==null)return null;if(a instanceof Date){const e=a.getTime();return Number.isFinite(e)?e:null}if(typeof a=="number")return Number.isFinite(a)?a<1e12?a*1e3:a:null;if(typeof a=="string"&&a.trim()){const e=Date.parse(a);return Number.isFinite(e)?e:null}return null}function fn(a,e=Date.now()){const t=zo(a);if(t===null)return"sem leitura";const o=Math.max(0,Math.floor((e-t)/1e3));if(o<5)return"agora";if(o<60)return`h\xE1 ${o}s`;const n=Math.floor(o/60);if(n<60)return`h\xE1 ${n}m`;const r=Math.floor(n/60);return r<24?`h\xE1 ${r}h`:`h\xE1 ${Math.floor(r/24)}d`}function Wr(a,e){var t;const o=a.createElement,n=e.state??"live",r=zo(e.updatedAt),i=(t=e.hostUI)==null?void 0:t.RelativeTime;let l;return typeof i=="function"&&r!==null?l=o(i,{timestamp:r}):l=e.label??fn(e.updatedAt,e.nowMs),o("span",{className:"nm-data-age","data-state":n,"data-source":e.source,title:`${e.source} \xB7 ${ml[n]}`},o("span",{className:"nm-data-age-dot","aria-hidden":"true"}),o("span",{className:"nm-data-age-state"},ml[n]),o("span",{"aria-hidden":"true"},"\xB7"),o("span",null,e.source),o("span",{"aria-hidden":"true"},"\xB7"),o("span",{className:"nm-num"},l))}const Gr=Object.freeze({packageVersion:"0.0.0-preview.1-89e2d15",contextUiServiceDeclared:!1,existsInBuzzAuthorDesignSystem:["AlertDialog","Avatar","AvatarStack","Button","Checkbox","Dialog","EmptyState","Field","Header","IconButton","InlineChip","Input","Menu","ModalWindowDrag","NavigationItem","PanelHeader","PanelHeaderLabel","Popover","PreferenceRow","PreviewCard","RadioGroup","ScrollEdgeMaterial","Select","ShimmerText","TabDragFeedback","Tabs","Textarea","Toast","Tooltip","TypingDots","ThinkingBadge"],missingFromBuzzAuthorTypes:["ctx.ui (Cordis Context service)","Accordion","SearchField","Switch","SwitchPreferenceRow","SplitButton","Badge","CountBadge","ValueChip","KeyboardShortcut","SettingsGroup","SettingsGroupExpand","LoadingRegion","MessageListRow","IdentityRow","RelativeTime (React component; only relativeTimestamp helper exists)"]});function vn(a){var e;if(!a||typeof a!="object")return null;try{const t=typeof((e=a.reflect)==null?void 0:e.get)=="function"?a.reflect.get("ui"):null;if(t&&typeof t=="object")return t}catch{}return a.ui&&typeof a.ui=="object"?a.ui:null}function qc(a){return a?Object.keys(a).filter(e=>typeof a[e]=="function"):[]}const gl="nexusmind_routing_control_plane_cache_v1",fl="nexusmind_routing_usage_cache_v1",La=80,Bc=[{id:"geral",label:"Geral"},{id:"tier1_fast",label:"Tier 1 r\xE1pido"},{id:"tier2_balanced",label:"Tier 2 c\xF3digo"},{id:"tier3_frontier",label:"Tier 3 frontier"},{id:"reasoning",label:"Racioc\xEDnio"},{id:"decision",label:"Decis\xE3o"}],jc=[{id:"balanced",label:"Balanceado"},{id:"speed",label:"Velocidade"},{id:"quality",label:"M\xE1xima qualidade"},{id:"cost",label:"Menor custo"}],Kc=[25,50];function at(a){const e=String(a||"").trim();if(!e)return"";const t=e.split("/").filter(n=>n.length>0);if(t.length<=1)return e;const o=[];for(const n of t){const r=o[o.length-1];r&&r.toLowerCase()===n.toLowerCase()||o.push(n)}return o.join("/")}function hn(a){const e=String(a||"").trim().replace(/^nexusmind_/i,"");if(!e)return"Provedor";const t=Fa({platform:e,groupId:a});return t!=="unknown"&&Ht[t]?Ht[t]:e.charAt(0).toUpperCase()+e.slice(1)}function Wc(){var a,e;try{const t=(e=(a=globalThis?.localStorage)==null?void 0:a.getItem)==null?void 0:e.call(a,gl);if(!t)return null;const o=JSON.parse(t);if(o&&o.data&&Array.isArray(o.data.models))return{data:o.data,cachedAt:typeof o.cachedAt=="string"?o.cachedAt:new Date().toISOString()}}catch{}return null}function Gc(a,e){var t,o;if(!(!a||!Array.isArray(a.models)))try{(o=(t=globalThis?.localStorage)==null?void 0:t.setItem)==null||o.call(t,gl,JSON.stringify({data:a,cachedAt:e||a.updatedAt||new Date().toISOString()}))}catch{}}function Vc(){var a,e;try{const t=(e=(a=globalThis?.localStorage)==null?void 0:a.getItem)==null?void 0:e.call(a,fl);if(!t)return null;const o=JSON.parse(t);if(o&&typeof o.byModel=="object")return{sampleSize:Number(o.sampleSize||0),byModel:o.byModel,cachedAt:typeof o.cachedAt=="string"?o.cachedAt:new Date().toISOString()}}catch{}return null}function Hc(a,e,t){var o,n;try{(n=(o=globalThis?.localStorage)==null?void 0:o.setItem)==null||n.call(o,fl,JSON.stringify({sampleSize:a,byModel:e,cachedAt:t||new Date().toISOString()}))}catch{}}function Qt(a){return typeof a=="number"&&Number.isFinite(a)?Math.max(0,Math.round(a)):null}function Qc(a){if(!a||typeof a!="object")return"0 auto, 0 VIP, 0 bloq.";const e=Qt(a.autoEligibleCount),t=Qt(a.vipCount),o=Qt(a.blockedCount),n=[];return e!==null&&n.push(`${e} auto`),t!==null&&n.push(`${t} VIP`),o!==null&&n.push(`${o} bloq.`),n.length===0?"Sem classifica\xE7\xE3o ainda":n.join(", ")}function Oa(a){return a==null||!Number.isFinite(a)?"\u2014":a>=1e3?`${(a/1e3).toLocaleString("pt-BR",{minimumFractionDigits:1,maximumFractionDigits:1})} s`:`${Math.round(a)} ms`}function $o(a){return a==null||!Number.isFinite(a)||a<0?"\u2014":a.toLocaleString("pt-BR",{minimumFractionDigits:1,maximumFractionDigits:1})}function Vr(a,e){return`US$ ${a.toLocaleString("pt-BR",{minimumFractionDigits:e,maximumFractionDigits:e})}`}function vl(a,e){return e!=null&&e.isFree?"Gr\xE1tis":Number.isFinite(a)&&a>0?a<.001?`${Vr(a*1e3,2)}/1k`:Vr(a,4):typeof e?.estimatedProbeUsd=="number"&&e.estimatedProbeUsd>0?`~${Vr(e.estimatedProbeUsd,4)}`:"\u2014"}function To(a){return a.avgFirstTokenMs??a.avgDurationMs??a.pingLatencyMs??null}function Xc(a,e,t){const o=t==="asc"?1:-1;return[...a].sort((n,r)=>{let i=0;switch(e){case"model":i=at(n.model).localeCompare(at(r.model),"pt-BR");break;case"score":i=(n.score??-1)-(r.score??-1);break;case"latency":{const l=To(n),d=To(r);if(l===null&&d===null)i=0;else{if(l===null)return 1;if(d===null)return-1;i=l-d}break}case"calls":i=(n.calls??0)-(r.calls??0);break;case"cost":{const l=n.isFree?0:n.avgCostUsd??Number.POSITIVE_INFINITY,d=r.isFree?0:r.avgCostUsd??Number.POSITIVE_INFINITY;i=l-d;break}case"rank":default:i=(n.rank??0)-(r.rank??0);break}return i!==0?i*o:(n.rank??0)-(r.rank??0)})}function Jc(a,e,t){const o=a.length,n=t===50?50:25,r=Math.max(1,Math.ceil(o/n)),i=Math.max(1,Math.min(r,Math.trunc(e)||1)),l=(i-1)*n,d=a.slice(l,l+n);return{items:d,page:i,totalPages:r,startIdx:o===0?0:l+1,endIdx:l+d.length,total:o}}const hl=`
${gn}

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
`;function yl(a,e,t,o){const n=a.createElement,r=zo(t),i=e?.RelativeTime;return typeof i=="function"&&r!==null?n(i,{timestamp:r}):fn(t,o)}function bl(a,e){const t=a.react,o=t.createElement,n=vn(a);return function({models:r,disabledModels:i,modelTests:l,onTestSingleModel:d,onNotify:s,vipPolicy:c,onSetModelAccessMode:m,onQuickProtectVips:p,qualityBench:u,onUpdateQualityBench:g,quarantines:y,initialControlPlane:v,catalogSnapshot:f,hostUI:x,nowMs:C}){var h,N;const b=x!==void 0?x:n,w=t.useMemo(()=>Qa(a),[]),_=C??Date.now(),A=t.useMemo(()=>{if(v)return{data:v,status:"live",fetchedAt:typeof v.updatedAt=="string"?v.updatedAt:new Date(_).toISOString()};const z=Wc();return z?{data:z.data,status:"stale",fetchedAt:z.cachedAt}:{data:null,status:"loading",fetchedAt:null}},[v]),$=t.useMemo(()=>Vc(),[]),[S,L]=t.useState("geral"),[R,T]=t.useState("all"),[I,F]=t.useState(()=>Ta()),[k,B]=t.useState(()=>$?.byModel||{}),[E,Q]=t.useState(()=>$?.sampleSize||0),[M,P]=t.useState(!1),[H,ne]=t.useState(!1),[U,q]=t.useState(null),[ie,D]=t.useState(""),[Y,te]=t.useState(null),[de,_e]=t.useState(!1),[j,le]=t.useState(""),[oe,ee]=t.useState("rank"),[ue,ke]=t.useState("asc"),[xe,Fe]=t.useState(25),[We,Pe]=t.useState(1),[G,fe]=t.useState(null),[Te,Ye]=t.useState(null),[Ue,O]=t.useState(()=>A.data),[ge,ve]=t.useState(()=>A.status),[he,Ge]=t.useState(()=>A.fetchedAt),be=t.useCallback(async()=>{const z=a?.host;if(typeof z?.readFile=="function")for(const ae of["~/.buzz/.scratch/model-control-plane.json","/Users/heltonfraga/.buzz/.scratch/model-control-plane.json"])try{const J=await z.readFile(ae);if(!J)continue;const ye=typeof J=="string"?J:new TextDecoder("utf-8").decode(J instanceof Uint8Array?J:new Uint8Array(J)),ze=JSON.parse(ye);if(ze&&Array.isArray(ze.models)){const Ae=typeof ze.updatedAt=="string"?ze.updatedAt:new Date().toISOString();O(ze),ve("live"),Ge(Ae),Gc(ze,Ae);return}}catch{}},[]);t.useEffect(()=>{v||be()},[be,v]);const Ee=z=>{F(ae=>{const J=z(ae);return zc(J),J})},Ze=t.useMemo(()=>{var z,ae;try{const J=((ae=(z=a?.agents)==null?void 0:z.snapshot)==null?void 0:ae.call(z))||{},ye=[],ze=new Set;for(const Ae of[J.running,J.agents])if(Array.isArray(Ae))for(const Xe of Ae)!(Xe!=null&&Xe.key)||ze.has(Xe.key)||(ze.add(Xe.key),ye.push(Xe));return ye.sort((Ae,Xe)=>String(Ae.name||Ae.key).localeCompare(String(Xe.name||Xe.key)))}catch{return[]}},[r.length,Y]);t.useEffect(()=>{!ie&&Ze.length>0&&D(Ze[0].key)},[Ze,ie]);const Ve=t.useCallback(async()=>{const z=await ga(a);(z.sampleSize>0||Object.keys(z.byModel).length>0)&&(B(z.byModel),Q(z.sampleSize),Hc(z.sampleSize,z.byModel))},[]);t.useEffect(()=>{Ve()},[Ve]);const X=t.useMemo(()=>fa({catalogModels:r,groups:e,usageByModel:k,usageSampleSize:E,liveProbes:l,disabledModels:i,tier:S,policy:I,vipPolicy:c,qualityBench:u,quarantines:y,controlPlaneModels:Array.isArray(Ue?.models)?Ue.models:void 0,controlPlaneTierLadders:Ue!=null&&Ue.tierFallbackGroups&&typeof Ue.tierFallbackGroups=="object"?Ue.tierFallbackGroups:void 0,catalogSnapshot:f}),[r,k,E,l,i,S,I,c,u,y,Ue,f]);t.useEffect(()=>{X.models.length!==0&&Br(a,X)},[X]);const K=t.useMemo(()=>{const z=new Map;let ae=0;for(const J of X.models){if(J.isDisabled)continue;ae+=1;const ye=J.group||"nexusmind_openai",ze=z.get(ye);if(ze)ze.count+=1;else{const Ae=e[ye],Xe=hn(Ae?.groupName||ye),jt=Fa({platform:J.platform||Ae?.platformKey,groupId:ye,groupLabel:Xe});z.set(ye,{id:ye,label:Xe,brand:jt,count:1})}}return{totalActive:ae,providers:Array.from(z.values()).sort((J,ye)=>ye.count-J.count||J.label.localeCompare(ye.label))}},[X.models,e]),[ce,Ce]=t.useState({}),me=t.useRef(null);t.useEffect(()=>{me.current=null},[S,R,oe,ue,j,de,I.forceFree]);const $e=t.useMemo(()=>{const z=j.trim().toLowerCase();return X.models.filter(ae=>{if(ae.isDisabled||R!=="all"&&ae.group!==R||I.forceFree&&!ae.isFree)return!1;const J=it(ae.model),ye=!!ce[J];if(de&&!ae.eligibleForAuto&&!ye)return!1;if(z){const ze=at(ae.model).toLowerCase();if(!ae.model.toLowerCase().includes(z)&&!ze.includes(z))return!1}return!0})},[X.models,R,I.forceFree,de,j,ce]),ot=t.useMemo(()=>{const z=Xc($e,oe,ue);if(oe==="rank"&&Array.isArray(me.current)&&me.current.length>0){const ae=new Map;return me.current.forEach((J,ye)=>ae.set(J,ye)),[...z].sort((J,ye)=>{const ze=J.canonicalKey||it(J.model),Ae=ye.canonicalKey||it(ye.model),Xe=ae.has(ze)?ae.get(ze):Number.MAX_SAFE_INTEGER,jt=ae.has(Ae)?ae.get(Ae):Number.MAX_SAFE_INTEGER;return Xe!==jt?Xe-jt:(J.rank??0)-(ye.rank??0)})}return z},[$e,oe,ue]),je=async z=>{oe==="rank"&&!me.current&&(me.current=ot.map(J=>J.canonicalKey||it(J.model)));const ae=it(z.model);Ce(J=>J[ae]?J:{...J,[ae]:!0}),await d(z.model)},Me=t.useMemo(()=>Jc(ot,We,xe),[ot,We,xe]);t.useEffect(()=>{We>Me.totalPages&&Pe(Me.totalPages)},[We,Me.totalPages]);const pt=z=>{me.current=null,oe===z?ke(ae=>ae==="asc"?"desc":"asc"):(ee(z),ke(z==="model"||z==="latency"||z==="cost"||z==="rank"?"asc":"desc")),Pe(1)},He=X.bestByTier[S]||null,qt=I.tierPins[S]||null,Bt=z=>{Ee(ae=>{const J=z.toLowerCase(),ye=ae.autoAssignBlocked.some(ze=>ze.toLowerCase()===J)?ae.autoAssignBlocked.filter(ze=>ze.toLowerCase()!==J):[...ae.autoAssignBlocked,z];return{...ae,autoAssignBlocked:ye}})},ka=z=>{Ee(ae=>{const J={...ae.tierPins};return J[S]===z?delete J[S]:J[S]=z,{...ae,tierPins:J}})},Ot=async()=>{const z=Me.items.slice(0,6);if(z.length!==0){P(!0),s({type:"info",text:`Testando sa\xFAde HTTP 200 dos top ${z.length} modelos...`});try{await Promise.all(z.map(ae=>d(ae.model))),await Ve(),s({type:"success",text:"Ranking e pol\xEDticas sincronizados com o OrgFy e agentes."})}finally{P(!1)}}},ra=async()=>{const z=Me.items.slice(0,8);if(z.length!==0){ne(!0),q(`Eval 0/${z.length}`),s({type:"info",text:`Rodando Eval de qualidade e tool-calling nos top ${z.length} modelos...`});try{const ae=z.map(Ae=>({model:Ae.model,group:e[Ae.group]||Mt(Ae.model,e)})),J=await yo(a,ae,(Ae,Xe)=>{q(`Eval ${Ae}/${Xe}`)});g?.(J),await Zn(a,J),await Ve();const ye=z.map(Ae=>J[Ae.model]).filter(Boolean),ze=ye.filter(Ae=>Ae.online&&Ae.toolCallOk).length;s({type:"success",text:`Eval conclu\xEDdo: ${ze}/${ye.length} aprovados em tool-calling. Ranking e OrgFy atualizados.`})}catch(ae){s({type:"error",text:`Erro no eval manual: ${ae?.message||ae}`})}finally{ne(!1),q(null)}}},ia=async(z,ae)=>{const J=a?.agents,ye=Ze.find(ze=>ze.key===ie);if(!ye||typeof J?.save!="function"){s({type:"error",text:"Selecione um agente para aplicar o modelo."});return}te(z);try{const ze={...ye.config&&typeof ye.config=="object"?ye.config:{},model:z,provider:ae};await J.save(ye.key,{config:ze}),s({type:"success",text:`${ye.name||ye.key} atualizado para ${at(z)}.`})}catch(ze){s({type:"error",text:`Falha ao aplicar: ${ze?.message||ze}`})}finally{te(null)}},dt=Ue?.summary||null,tt=Array.isArray(Ue?.models)?Ue.models:[],mt=Array.isArray(Ue?.providerHealth)?Ue.providerHealth:[],Pa=typeof((h=a?.decisions)==null?void 0:h.decide)=="function",It=tt.filter(z=>z.evalApproved),Ua=It.length>0?Math.round(It.reduce((z,ae)=>z+Number(ae.latencyMs||0),0)/It.length):null,wa=t.useMemo(()=>{if(tt.length>0){const z=[],ae=new Set;for(const J of tt){const ye=it(String(J?.model||""));if(!(!ye||ae.has(ye))&&(ae.add(ye),z.push(J),z.length>=8))break}return z.map(J=>{var ye;return{model:String(J.model||""),displayName:at(String(J.model||"")),provider:String(J.provider||""),score:Math.max(0,Math.min(100,Number(J.evalScore??0))),latencyMs:typeof J.latencyMs=="number"?J.latencyMs:null,online:J.online!==!1,evalApproved:!!J.evalApproved,policyState:String(J.policyState||"auto"),prodSuccessPct:typeof((ye=J.prod24h)==null?void 0:ye.successRate24hPct)=="number"?J.prod24h.successRate24hPct:null}})}return X.models.filter(z=>!z.isDisabled).slice(0,8).map(z=>({model:z.model,displayName:at(z.model),provider:z.group,score:Math.max(0,Math.min(100,Number(z.score??0))),latencyMs:To(z),online:z.online!==!1,evalApproved:z.score>=La&&z.toolCallOk!==!1,policyState:z.accessMode,prodSuccessPct:null}))},[tt,X.models]),_a=t.useMemo(()=>{if(mt.length>0)return mt.map(ae=>{const J=Qt(ae.total)??0,ye=Qt(ae.approved)??0,ze=Qt(ae.online)??0,Ae=J>0?Math.round(ye/J*100):Math.max(0,Math.min(100,Number(ae.healthPct??0)));return{provider:String(ae.provider||""),displayName:hn(String(ae.provider||"")),approved:ye,total:J,online:ze,healthPct:Ae,avgLatencyMs:typeof ae.avgLatencyMs=="number"?ae.avgLatencyMs:null}});const z=new Map;for(const ae of X.models){if(ae.isDisabled)continue;const J=ae.group||"nexusmind_openai",ye=z.get(J)||{total:0,approved:0,online:0,latSum:0,latN:0};ye.total+=1,ae.score>=La&&ae.toolCallOk!==!1&&(ye.approved+=1),ae.online===!0&&(ye.online+=1);const ze=To(ae);typeof ze=="number"&&ze>0&&(ye.latSum+=ze,ye.latN+=1),z.set(J,ye)}return Array.from(z.entries()).map(([ae,J])=>({provider:ae,displayName:hn(ae),approved:J.approved,total:J.total,online:J.online,healthPct:J.total>0?Math.round(J.approved/J.total*100):0,avgLatencyMs:J.latN>0?Math.round(J.latSum/J.latN):null}))},[mt,X.models]),V=ge==="live"?"Ao vivo":ge==="stale"?"Em cache":"Atualizando",Le=ge==="live"?"ok":ge==="stale"?"warn":"neutral",Oe=(z,ae,J,ye)=>{const ze=oe===ae,Ae=ze?ue==="asc"?"ascending":"descending":"none",Xe=ze?ue==="asc"?"\u2191":"\u2193":"";return o("th",{key:ae,"aria-sort":Ae,"data-align":J,"data-sort-col":ae},o("button",{type:"button",className:"rt-sort-btn","data-active":ze?"true":"false",onClick:()=>pt(ae),title:ye||`Ordenar por ${z}`},o("span",null,z),Xe?o("span",{"aria-hidden":"true"},Xe):null))},Qe=wa.length>0||_a.length>0;return o("div",{"data-routing-ranking":"true"},o("style",{"data-routing-ranking-css":"true"},hl),dt&&o("section",{className:"rt-kpi-wrap","data-nm-sota-dashboard":"true"},o("div",{className:"rt-kpi-head"},o("div",{style:{display:"flex",alignItems:"center",gap:"8px",flexWrap:"wrap"}},o("h4",{className:"rt-section-title"},"Resumo do roteamento"),o("span",{className:"rt-section-sub"},Ue!=null&&Ue.evalVersion?`Eval ${Ue.evalVersion}`:"Eval ativo")),o("span",{className:"rt-meta-age","data-snapshot-status":ge},o("span",{className:"rt-dot","data-tone":Le,"aria-hidden":"true"}),o("span",null,V),he?o("span",{"data-snapshot-age":"true"},yl(t,b,he,_)):null)),o("div",{className:"rt-kpi-strip"},[{label:"Aprovados no eval",val:`${Qt(dt.approvedCount)??0}/${Qt(dt.totalEvaluated)??0}`,sub:Qc(dt),tone:"ok"},{label:"Sucesso real em 24h",val:typeof dt.prodSuccessRate24hPct=="number"&&Number.isFinite(dt.prodSuccessRate24hPct)?`${dt.prodSuccessRate24hPct.toLocaleString("pt-BR",{minimumFractionDigits:1,maximumFractionDigits:1})}%`:"\u2014",sub:`${(Qt(dt.prodTurns24h)??0).toLocaleString("pt-BR")} turnos, ${Qt(dt.prodErrors24h)??0} erros`,tone:(dt.prodSuccessRate24hPct??100)>=95?"ok":"warn"},{label:"Lat\xEAncia m\xE9dia (aprovados)",val:Oa(Ua),sub:"12 ferramentas, schema \u2265 80%",tone:"neutral"},{label:"Roteamento e decis\xE3o",val:Pa?"Decision API":"Eval-First",sub:I.forceFree?"Modo :free ativo":`Auto #1: ${He?at(He.model):(N=Ue?.bestByTier)!=null&&N.geral?at(String(Ue.bestByTier.geral)):"\u2014"}`,tone:"neutral"}].map(z=>o("div",{key:z.label,className:"rt-kpi-cell"},o("span",{className:"rt-kpi-label"},z.label),o("span",{className:"rt-kpi-val","data-tone":z.tone},z.val),o("span",{className:"rt-kpi-sub",title:z.sub},z.sub))))),Qe&&o("div",{className:"rt-charts-grid","data-routing-charts":"true"},o("section",{className:"rt-chart-card","data-routing-chart":"top-models",onMouseLeave:()=>fe(null)},o("div",{className:"rt-chart-head"},o("div",{style:{display:"flex",flexDirection:"column",gap:"2px",minWidth:0}},o("h4",{className:"rt-section-title"},"Melhores modelos"),o("span",{className:"rt-section-sub"},"Nota de avalia\xE7\xE3o e lat\xEAncia (limiar de aprova\xE7\xE3o em 80)")),!dt&&o("span",{className:"rt-meta-age","data-snapshot-status":ge},o("span",{className:"rt-dot","data-tone":Le,"aria-hidden":"true"}),o("span",null,V),he?o("span",{"data-snapshot-age":"true"},yl(t,b,he,_)):null)),G&&o("div",{className:"rt-chart-tooltip",role:"status","data-chart-tooltip":"top-models"},o("span",{className:"rt-chart-tooltip-title"},G.displayName),o("span",{className:"rt-chart-tooltip-sub"},`Nota ${$o(G.score)} / 100 (${G.score>=La?"acima do limiar 80":"abaixo do limiar 80"})`),o("span",{className:"rt-chart-tooltip-sub"},`Lat\xEAncia ${Oa(G.latencyMs)}${typeof G.prodSuccessPct=="number"?`, sucesso 24h ${Math.round(G.prodSuccessPct)}%`:""}`)),o("div",{className:"rt-bar-list",role:"list","aria-label":"Melhores modelos por nota"},wa.map(z=>{const ae=z.online?z.policyState==="blocked"?"warn":z.policyState==="vip"?"accent":z.score>=La?"ok":"warn":"danger",J=G?.model===z.model;return o("div",{key:z.model,className:"rt-model-bar-row",role:"listitem",tabIndex:0,"data-hovered":J?"true":"false","data-chart-model-row":z.model,onMouseEnter:()=>fe(z),onFocus:()=>fe(z),onBlur:()=>fe(null)},o("div",{className:"rt-model-bar-id",title:z.model},st(t,{model:z.model,groupId:z.provider,size:16,hostIcons:w}),o("span",{className:"rt-model-bar-name"},z.displayName)),o("div",{className:"rt-track-wrap",title:`Nota ${$o(z.score)} (limiar de aprova\xE7\xE3o: ${La})`},o("div",{className:"rt-track-approved-zone","aria-hidden":"true"}),o("div",{className:"rt-track-threshold","data-threshold-marker":String(La),"aria-hidden":"true"}),o("div",{className:"rt-track-fill","data-tone":ae,style:{width:`${Math.max(3,Math.min(100,z.score))}%`}})),o("span",{className:"rt-bar-score"},$o(z.score)),o("span",{className:"rt-bar-lat"},Oa(z.latencyMs)))})),o("div",{className:"rt-threshold-legend"},o("span",null,`Faixa de aprova\xE7\xE3o marcada em ${La} pontos`),o("span",{className:"nm-num"},"Escala 0\u2013100"))),o("section",{className:"rt-chart-card","data-routing-chart":"provider-health",onMouseLeave:()=>Ye(null)},o("div",{className:"rt-chart-head"},o("div",{style:{display:"flex",flexDirection:"column",gap:"2px",minWidth:0}},o("h4",{className:"rt-section-title"},"Sa\xFAde por provedor"),o("span",{className:"rt-section-sub"},"Aprovados sobre total e estado online")),o("span",{className:"rt-section-sub nm-num"},`${_a.length} provedores`)),Te&&o("div",{className:"rt-chart-tooltip",role:"status","data-chart-tooltip":"provider-health"},o("span",{className:"rt-chart-tooltip-title"},Te.displayName),o("span",{className:"rt-chart-tooltip-sub"},`${Te.approved}/${Te.total} aprovados (${Te.healthPct}%), ${Te.online} online`),o("span",{className:"rt-chart-tooltip-sub"},`Lat\xEAncia m\xE9dia ${Oa(Te.avgLatencyMs)}`)),o("div",{className:"rt-bar-list",role:"list","aria-label":"Sa\xFAde por provedor"},_a.map(z=>{const ae=Math.max(0,Math.min(100,z.healthPct)),J=z.online>0&&ae>=70?"ok":z.online>0||ae>=40?"warn":"danger",ye=ae>=70?"ok":ae>=40?"warn":"danger",ze=Te?.provider===z.provider;return o("div",{key:z.provider,className:"rt-prov-row",role:"listitem",tabIndex:0,"data-hovered":ze?"true":"false","data-chart-provider-row":z.provider,onMouseEnter:()=>Ye(z),onFocus:()=>Ye(z),onBlur:()=>Ye(null)},o("div",{className:"rt-prov-head"},o("span",{className:"rt-prov-left"},st(t,{platform:z.provider,groupId:z.provider,groupLabel:z.displayName,size:16,hostIcons:w}),o("span",{className:"rt-prov-name"},z.displayName),o("span",{className:"nm-led","data-tone":J,"data-provider-led":z.provider,title:`${z.online} online`,"aria-label":`${z.online} online`})),o("span",{className:"rt-prov-metrics"},o("span",{className:"rt-prov-approved"},`${z.approved}/${z.total} aprov.`),o("span",null,Oa(z.avgLatencyMs)))),o("div",{className:"rt-track-wrap",title:`${z.approved} de ${z.total} aprovados (${ae}%)`},o("div",{className:"rt-track-fill","data-tone":ye,style:{width:`${Math.max(ae>0?4:0,ae)}%`}})))})),o("div",{className:"rt-threshold-legend"},o("span",null,"Corte: tool-calling \u2265 80%, schema \u2265 80% e nota \u2265 80"),o("span",{className:"nm-mono"},Ue?.evalVersion||"sota-v2")))),o("section",{className:"rt-filter-bar","data-routing-filter-bar":"true"},o("div",{className:"rt-filter-row"},o("div",{className:"rt-provider-chips",role:"group","aria-label":"Filtrar por provedor"},o("button",{type:"button",className:"rt-chip","data-provider-chip":"all","data-active":R==="all"?"true":"false",onClick:()=>{T("all"),Pe(1)}},o("span",null,"Todos"),o("span",{className:"rt-chip-count"},String(K.totalActive))),K.providers.map(z=>o("button",{key:z.id,type:"button",className:"rt-chip","data-provider-chip":z.id,"data-active":R===z.id?"true":"false",onClick:()=>{T(z.id),Pe(1)}},st(t,{brand:z.brand,groupId:z.id,groupLabel:z.label,size:14,hostIcons:w}),o("span",null,z.label),o("span",{className:"rt-chip-count"},String(z.count))))),o("div",{style:{display:"flex",alignItems:"center",gap:"6px",flexWrap:"wrap"}},p&&o("button",{type:"button",className:"nm-btn","data-variant":"soft",onClick:p},"Proteger VIPs"),o("button",{type:"button",className:"nm-btn","data-variant":"soft","data-run-manual-eval":"true",onClick:ra,disabled:H||M||Me.items.length===0,title:"Testa tool-calling, integridade e lat\xEAncia dos top 8 modelos e atualiza o Ranking e o OrgFy"},H?U||"Rodando eval...":"Rodar eval (top 8)"),o("button",{type:"button",className:"nm-btn","data-variant":"primary",onClick:Ot,disabled:M||H},M?"Testando...":"Testar top 6"))),o("div",{className:"rt-filter-controls"},o("label",{className:"rt-field"},o("span",{className:"rt-field-label"},"Tier"),o("select",{className:"nm-select","data-filter-tier":"true",value:S,onChange:z=>{L(z.target.value),Pe(1)}},Bc.map(z=>o("option",{key:z.id,value:z.id},z.label)))),o("label",{className:"rt-field"},o("span",{className:"rt-field-label"},"Crit\xE9rio"),o("select",{className:"nm-select","data-filter-strategy":"true",value:I.strategy,onChange:z=>{Ee(ae=>({...ae,strategy:z.target.value})),Pe(1)}},jc.map(z=>o("option",{key:z.id,value:z.id},z.label)))),o("label",{className:"rt-field"},o("span",{className:"rt-field-label"},"Teto custo/req"),o("select",{className:"nm-select","data-filter-cost-cap":"true",value:I.maxCostPerReqUsd===null?"":String(I.maxCostPerReqUsd),onChange:z=>{const ae=z.target.value?Number(z.target.value):null;Ee(J=>({...J,maxCostPerReqUsd:ae})),Pe(1)}},o("option",{value:""},"Sem teto"),o("option",{value:"0.005"},"\u2264 US$ 0,005"),o("option",{value:"0.02"},"\u2264 US$ 0,020"),o("option",{value:"0.05"},"\u2264 US$ 0,050"))),o("label",{className:"rt-field"},o("span",{className:"rt-field-label"},"Buscar"),o("input",{type:"text",className:"nm-input","data-filter-search":"true",placeholder:"Filtrar modelo...",value:j,onChange:z=>{le(z.target.value),Pe(1)}}))),o("div",{className:"rt-toggles"},o("label",{className:"rt-toggle-pill","data-active":de?"true":"false"},o("input",{type:"checkbox",className:"nm-check","data-filter-only-eligible":"true",checked:de,onChange:z=>{_e(!!z.target.checked),Pe(1)}}),"S\xF3 eleg\xEDveis"),o("label",{className:"rt-toggle-pill","data-active":I.forceFree?"true":"false"},o("input",{type:"checkbox",className:"nm-check","data-filter-force-free":"true",checked:I.forceFree,onChange:z=>{Ee(ae=>({...ae,forceFree:!!z.target.checked})),Pe(1)}}),"For\xE7ar modelos :free"))),o("div",{className:"rt-winner-bar","data-has-winner":He?"true":"false","data-routing-winner":"true"},o("div",{className:"rt-winner-left"},o("span",{className:"nm-pill","data-tone":"accent"},He!=null&&He.pinned?"Fixado":"Auto #1"),He&&st(t,{model:He.model,platform:He.platform,groupId:He.group,size:16,hostIcons:w}),o("span",{className:"rt-winner-name",title:He?He.model:void 0},He?at(He.model):"Nenhum eleg\xEDvel"),He&&o("span",{className:"nm-num",style:{fontSize:"11.5px",color:"var(--nm-muted)"}},`nota ${$o(He.score)}, ${He.calls.toLocaleString("pt-BR")} reqs, ${vl(He.avgCostUsd)}`)),Ze.length>0&&(()=>{var z,ae;const J=Ze.find(Ae=>Ae.key===ie)||Ze[0],ye=String(((z=J?.config)==null?void 0:z.model)||"").trim(),ze=String(((ae=J?.config)==null?void 0:ae.provider)||"").trim();return o("div",{className:"rt-winner-apply"},o("div",{className:"rt-winner-agent-wrap"},o("span",{className:"rt-winner-agent-label"},"Agente:"),o("span",{className:"rt-winner-agent-brand","data-selected-agent-model-icon":"true",title:ye?`Modelo atual do agente: ${ye}`:"Modelo padr\xE3o do agente"},st(t,{model:ye||void 0,groupId:ze||void 0,size:15,hostIcons:w})),o("select",{className:"nm-select","data-winner-agent-select":"true","aria-label":"Selecionar agente para aplicar modelo",value:ie,onChange:Ae=>D(Ae.target.value)},Ze.map(Ae=>o("option",{key:Ae.key,value:Ae.key},Ae.name||Ae.key)))),He&&o("button",{type:"button",className:"nm-btn","data-variant":"soft",onClick:()=>ia(He.model,He.group),disabled:Y!==null},"Aplicar #1"))})()),o("section",{className:"rt-table-card"},o("table",{className:"rt-table","data-testid":"routing-ranking-table"},o("colgroup",null,o("col",{className:"rt-col-rank"}),o("col",{className:"rt-col-model"}),o("col",{className:"rt-col-score"}),o("col",{className:"rt-col-lat"}),o("col",{className:"rt-col-calls"}),o("col",{className:"rt-col-cost"}),o("col",{className:"rt-col-mode"}),o("col",{className:"rt-col-actions"})),o("thead",null,o("tr",null,o("th",{key:"rank"},"#"),Oe("Modelo","model"),Oe("Nota","score","right"),Oe("Lat\xEAncia p50","latency","right"),Oe("Chamadas","calls","right","Chamadas nos \xFAltimos 30 dias (alinhado \xE0 Vis\xE3o geral)"),Oe("Custo","cost","right"),o("th",{key:"mode"},"Modo"),o("th",{key:"actions","data-align":"right"},"A\xE7\xF5es"))),o("tbody",null,Me.items.length===0?o("tr",{className:"rt-empty-row"},o("td",{colSpan:8,style:{padding:"24px 16px",textAlign:"center",color:"var(--nm-muted)"}},"Nenhum modelo corresponde aos crit\xE9rios atuais.")):Me.items.map((z,ae)=>{var J,ye;const ze=(Me.page-1)*xe+ae+1,Ae=at(z.model),Xe=qt===z.model,jt=z.quarantined?"danger":z.online===!0?"ok":z.online===!1?"danger":"idle",Sa=z.quarantined?"Quarentena":z.online===!0?"Online":z.online===!1?"Erro":"Sem teste",En=hn(z.group),ro=To(z),Bo=it(z.model),gt=l[z.model]||((J=Object.entries(l||{}).find(([so])=>it(so)===Bo))==null?void 0:J[1])||null,io=vl(z.avgCostUsd,{isFree:z.isFree,estimatedProbeUsd:((ye=u?.[z.model])==null?void 0:ye.estimatedCostUsd)??null}),Ti=m?Kr(t,`Modo de acesso de ${Ae}`,[ct(t,{kind:"auto","aria-label":`Auto para ${Ae}`,title:"Auto: liberado para pool autom\xE1tico dos agentes",active:z.accessMode==="auto",hostUI:b,onClick:()=>m(z.model,"auto"),dataAttrs:{"data-row-mode":"auto","data-model":z.model}}),ct(t,{kind:"vip","aria-label":`VIP para ${Ae}`,title:"VIP: reservado para Iris e Conselho",active:z.accessMode==="vip",hostUI:b,onClick:()=>m(z.model,"vip"),dataAttrs:{"data-row-mode":"vip","data-model":z.model}}),ct(t,{kind:"block","aria-label":`Bloquear ${Ae}`,title:"Bloqueado para roteamento autom\xE1tico",active:z.accessMode==="blocked",destructive:!0,hostUI:b,onClick:()=>m(z.model,"blocked"),dataAttrs:{"data-row-mode":"blocked","data-model":z.model}})]):ct(t,{kind:z.autoAssignBlocked?"block":"auto","aria-label":z.autoAssignBlocked?`Desbloquear ${Ae}`:`Bloquear ${Ae} para auto`,title:z.autoAssignBlocked?"Bloqueado para auto (clique para liberar)":"Liberado para auto (clique para bloquear)",active:!z.autoAssignBlocked,destructive:z.autoAssignBlocked,hostUI:b,onClick:()=>Bt(z.model)});return o("tr",{key:z.model,"data-ranking-row":z.model,"data-blocked":z.autoAssignBlocked?"true":"false"},o("td",{className:"rt-cell-muted nm-num"},String(ze)),o("td",{"data-col":"model"},o("div",{className:"rt-model-cell"},o("span",{className:"rt-model-icon"},st(t,{model:z.model,platform:z.platform,groupId:z.group,size:16,hostIcons:w})),o("div",{className:"rt-model-layers"},o("div",{className:"rt-model-top"},o("span",{className:"rt-model-name",title:z.model,"data-model-display":"true"},Ae),Xe&&o("span",{className:"rt-mini-tag","data-tone":"accent"},"Fixado"),z.isFree&&o("span",{className:"rt-mini-tag"},"Gr\xE1tis")),o("div",{className:"rt-model-sub","data-model-sub":"true"},o("span",null,En),z.toolCallOk!==null&&o("span",{className:"rt-tc-badge","data-ok":z.toolCallOk?"true":"false",title:z.toolCallOk?"Tool-calling validado":"Falha no tool-calling"},z.toolCallOk?"TC":"TC!"),o("span",{className:"rt-status-inline","data-tone":jt==="idle"?void 0:jt,title:z.inLadder?`Ativo na escada${z.ladderTiers.length?` (${z.ladderTiers.join(", ")})`:""}`:z.ladderExclusionReason||Sa},o("span",{className:"nm-led","data-tone":jt==="idle"?void 0:jt}),Sa),gt?.status==="testing"&&o("span",{className:"rt-test-badge","data-tone":"info","data-row-test-status":"testing"},"Testando..."),gt?.status==="ok"&&o("span",{className:"rt-test-badge","data-tone":"ok","data-row-test-status":"ok"},typeof gt.latency=="number"?`Teste OK (${Oa(gt.latency)})`:"Teste OK"),gt?.status==="error"&&o("span",{className:"rt-test-badge","data-tone":"danger","data-row-test-status":"error",title:gt.errorMsg||"Falha no teste de sa\xFAde"},"Falha no teste"))))),o("td",{className:"rt-cell-num rt-cell-score","data-col":"score","data-label":"Nota"},$o(z.score)),o("td",{className:"rt-cell-num rt-cell-muted","data-col":"latency","data-label":"Lat\xEAncia p50"},Oa(ro)),o("td",{className:"rt-cell-num rt-cell-muted","data-col":"calls","data-label":"Chamadas"},z.calls>0?z.calls.toLocaleString("pt-BR"):"\u2014"),o("td",{className:"rt-cell-num rt-cell-muted","data-col":"cost","data-label":"Custo"},io),o("td",{"data-col":"mode"},Ti),o("td",{"data-col":"actions"},o("div",{className:"rt-cell-actions"},ct(t,{kind:"pin","aria-label":Xe?`Desafixar ${Ae}`:`Fixar ${Ae} neste tier`,title:Xe?"Desafixar deste tier":`Fixar como padr\xE3o para ${S}`,active:Xe,hostUI:b,onClick:()=>ka(z.model),dataAttrs:{"data-row-action":"pin","data-model":z.model}}),ct(t,{kind:"test","aria-label":`Testar ${Ae}`,title:"Testar lat\xEAncia e resposta HTTP 200",busy:gt?.status==="testing",hostUI:b,onClick:()=>void je(z),dataAttrs:{"data-row-action":"test","data-model":z.model}}),ct(t,{kind:"apply","aria-label":`Aplicar ${Ae} no agente`,title:Ze.length===0?"Nenhum agente selecionado":z.accessMode==="blocked"?"Modelo bloqueado":"Aplicar este modelo no agente selecionado",disabled:Ze.length===0||z.accessMode==="blocked"||Y===z.model,busy:Y===z.model,hostUI:b,onClick:()=>void ia(z.model,z.group),dataAttrs:{"data-row-action":"apply","data-model":z.model}}))))}))),o("div",{className:"rt-pagination","data-routing-pagination":"true"},o("span",null,Me.total===0?"0 modelos":`Mostrando ${Me.startIdx}\u2013${Me.endIdx} de ${Me.total.toLocaleString("pt-BR")} modelos`),o("div",{className:"rt-page-controls"},o("div",{className:"nm-segmented",role:"group","aria-label":"Itens por p\xE1gina"},Kc.map(z=>o("button",{key:z,type:"button",className:"nm-seg-btn","data-page-size":String(z),"data-active":xe===z?"true":"false",onClick:()=>{Fe(z),Pe(1)}},`${z}/p\xE1g`))),o("button",{type:"button",className:"nm-btn","data-page-nav":"prev",disabled:Me.page<=1,onClick:()=>Pe(z=>Math.max(1,z-1))},"Anterior"),o("span",{className:"nm-num"},`${Me.page}/${Me.totalPages}`),o("button",{type:"button",className:"nm-btn","data-page-nav":"next",disabled:Me.page>=Me.totalPages,onClick:()=>Pe(z=>Math.min(Me.totalPages,z+1))},"Pr\xF3xima")))))}}function Yc(a,e){var t,o;if(!e)return null;try{const n=a?.agents,r=Array.isArray((o=(t=n?.snapshot)==null?void 0:t.call(n))==null?void 0:o.agents)?n.snapshot().agents:[],i=String(e.pubkey||"").trim().toLowerCase(),l=String(e.agentKey||"").trim(),d=String(e.name||"").trim().toLowerCase(),s=(l?r.find(u=>String(u?.key||"")===l):null)||(i?r.find(u=>String(u?.pubkey||"").toLowerCase()===i):null)||(d?r.find(u=>String(u?.name||"").toLowerCase()===d):null)||null;if(!s)return null;const c=(typeof n?.types=="function"?n.types():[]).find(u=>String(u?.key||"")===String(s.type||"")),m=Array.isArray(c?.tabs)?c.tabs:[],p=m.find(u=>u?.role==="activity"&&typeof u?.component=="function")||m.find(u=>typeof u?.component=="function"&&/activity|transcript/i.test(String(u?.id||u?.title||"")))||null;return p!=null&&p.component?{rawAgent:s,ActivityTabComponent:p.component}:null}catch{return null}}function Zc(a){const e=a.react,t=e.createElement,o=typeof e?.Component=="function"?class extends e.Component{constructor(n){super(n),this.state={error:null}}static getDerivedStateFromError(n){return{error:n instanceof Error?n.message:String(n||"Erro ao renderizar Transcript")}}componentDidUpdate(n){n.resetKey!==this.props.resetKey&&this.state.error&&this.setState({error:null})}render(){return this.state.error?t("div",{style:{padding:"16px",display:"flex",flexDirection:"column",gap:"8px",fontSize:"12px"}},t("div",{style:{fontWeight:600,color:"var(--nm-danger)"}},"N\xE3o foi poss\xEDvel renderizar o Transcript nativo aqui."),t("div",{className:"nm-mono",style:{fontSize:"11px",color:"var(--nm-muted)"}},this.state.error)):this.props.children}}:({children:n})=>n??null;return function({target:n,onClose:r}){var i,l;e.useEffect(()=>{if(!n)return;const x=C=>{C.key==="Escape"&&r()};return window.addEventListener("keydown",x),()=>window.removeEventListener("keydown",x)},[n,r]);const d=e.useMemo(()=>Yc(a,n),[n?.agentKey,n?.pubkey,n?.name,n?.opening]),s=e.useCallback(()=>{},[]),c=e.useCallback(async()=>{},[]),m=e.useMemo(()=>{if(n!=null&&n.channelId)return{channelId:n.channelId,...n.rootId?{rootId:n.rootId}:{}}},[n?.channelId,n?.rootId]),p=e.useMemo(()=>{if(n!=null&&n.channelId)return{opening:n.opening,done:s}},[n?.channelId,n?.opening,s]);if(!n)return null;const u=d?.rawAgent||null,g=d?.ActivityTabComponent||null,y=u?.name||n.name||n.agentKey||"Agente",v=(i=u?.config)!=null&&i.model?`${((l=u?.config)==null?void 0:l.provider)||"goose"} / ${u.config.model}`:"",f=`${u?.key||n.agentKey||""}:${n.channelId||""}:${n.opening}`;return t("div",{"data-nm-activity-drawer":"true",onClick:x=>{x.target===x.currentTarget&&r()},style:{position:"fixed",inset:0,zIndex:60,background:"rgba(0, 0, 0, 0.45)",display:"flex",justifyContent:"flex-end"}},t("aside",{role:"complementary","aria-label":`Atividade de ${y}`,style:{width:"min(560px, 95vw)",height:"100%",background:"var(--nm-card)",borderLeft:"1px solid var(--nm-border)",display:"flex",flexDirection:"column",overflow:"hidden"}},t("style",null,`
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
          `),t("div",{style:{display:"flex",alignItems:"center",gap:"10px",padding:"12px 16px",borderBottom:"1px solid var(--nm-border)",flexShrink:0}},u!=null&&u.picture?t("img",{src:u.picture,alt:y,style:{width:"28px",height:"28px",objectFit:"contain",display:"block",flexShrink:0}}):t("span",{style:{width:"28px",textAlign:"center",fontSize:"12px",fontWeight:600,color:"var(--text-secondary, var(--nm-fg-secondary))",flexShrink:0}},y.slice(0,2).toUpperCase()),t("div",{style:{flex:1,minWidth:0}},t("div",{title:`Atividade de ${y}`,style:{fontWeight:600,fontSize:"13px",color:"var(--nm-fg)",overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}},`Atividade de ${y}`),v&&t("div",{title:v,style:{fontSize:"11px",color:"var(--nm-muted)",overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}},v)),t("button",{type:"button",className:"nm-btn",onClick:r,"aria-label":"Fechar atividade",style:{padding:"4px 9px",fontSize:"12px"}},"\xD7")),t("div",{"data-nm-activity-body":"true",style:{position:"relative",flex:1,minHeight:0,overflowY:"auto",padding:"14px 16px",display:"flex",flexDirection:"column"}},g&&u?t(o,{resetKey:f},t(g,{key:`${u.key}:${n.channelId||""}:${n.rootId||""}`,agent:u,conversation:m,initialTranscript:p,close:r,save:c})):t("div",{className:"nm-surface",style:{padding:"14px",fontSize:"12px",color:"var(--nm-muted)"}},`Aba nativa de atividade indispon\xEDvel para ${y} neste dispositivo.`))))}}const ep=`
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
`;function Hr(a){const e=String(a||"").toLowerCase();return e.includes(":free")||e.includes("-free")||e.endsWith("free")}function yn(a){return String(a||"").trim().toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[^a-z0-9]+/g,"-").replace(/^-+|-+$/g,"")}function xl(a){const e=new Date(a);return`${e.getUTCFullYear()}-${String(e.getUTCMonth()+1).padStart(2,"0")}-${String(e.getUTCDate()).padStart(2,"0")}`}function tp(a,e){const t=/^(\d{4})-(\d{2})-(\d{2})$/.exec(a);if(!t)return a;const o=Date.UTC(Number(t[1]),Number(t[2])-1,Number(t[3]));return xl(o+e*864e5)}const ap=5*60*1e3;function op(a,e,t,o,n,r,i){var l,d;if(!a)return null;const s=[];for(let c=1;c<=n;c++){const m=`${xo}usage_list_p${c}_${o}_${e}_${t}___`;let p=null;try{p=a.getItem(m)}catch{return null}if(!p)return c===1?null:s;try{const u=JSON.parse(p),g=Date.parse(u?.fetched_at||"");if(!Number.isFinite(g)||Math.abs(r-g)>i)return null;const y=Array.isArray((l=u?.data)==null?void 0:l.items)?u.data.items:[];s.push(...y);const v=typeof((d=u?.data)==null?void 0:d.pages)=="number"?u.data.pages:null;if(y.length<o||v!==null&&c>=v)break}catch{return null}}return s}async function kl(a,e){var t;const o=String(e.token||"").trim();if(!o||o==="connected")return{};if(!zt(o,e.preferMcp))return{};try{const n=e.nowMs??Date.now(),r=xl(n),i=tp(r,-29),l=e.maxPages??5,d=100,s=e.storage!==void 0?e.storage:typeof localStorage<"u"&&localStorage?localStorage:null,c=op(s,i,r,d,l,n,e.cacheTtlMs??ap);if(c!==null)return c.length>0?_l(c):{};const m=await $t(a,{getToken:()=>o,storage:s,now:()=>n,userAgent:"BuzzDesktop/3.0"}).fetchPaginatedUsageLogs({start_date:i,end_date:r,maxPages:l,pageSize:d}),p=Array.isArray((t=m.data)==null?void 0:t.items)?m.data.items:[];return p.length>0?_l(p):{}}catch{return{}}}function np(a){const e=String(a||"").trim();if(!e)return"AG";const t=e.split(/\s+/).filter(Boolean);return t.length>=2?`${t[0].charAt(0)}${t[1].charAt(0)}`.toUpperCase():e.slice(0,2).toUpperCase()}function wl(a){return typeof a!="number"||!Number.isFinite(a)||a<=0?"\u2014":`US$ ${a.toLocaleString("pt-BR",{minimumFractionDigits:2,maximumFractionDigits:2})}`}function rp(a){return typeof a!="number"||!Number.isFinite(a)||a<=0?"\u2014":Math.trunc(a).toLocaleString("pt-BR")}function ip(a,e=Date.now()){if(!a)return"\u2014";const t=Date.parse(a);if(!Number.isFinite(t))return"\u2014";const o=Math.max(0,Math.floor((e-t)/1e3));if(o<60)return"agora";const n=Math.floor(o/60);if(n<60)return`h\xE1 ${n} min`;const r=Math.floor(n/60);if(r<24)return`h\xE1 ${r} h`;const i=Math.floor(r/24);return i===1?"h\xE1 1 dia":`h\xE1 ${i} dias`}function Qr(a){const e=String(a||"").trim();return e?e.replace(/\s*\([^)]*\)\s*$/g,"").trim()||e:"padr\xE3o"}function Xr(a,e){return String(a||"").trim().toLowerCase().startsWith("tier/")?"unknown":Fa({model:a,groupId:e})}function Jr(a,e,t){const o=String(e||"").trim().toLowerCase(),n=String(t||"").trim().toLowerCase();return o.startsWith("tier/")||n==="nexusmind_router"?"Roteador":Ht[a]||"Outros"}function _l(a){const e={};for(const t of a||[]){if(!t||typeof t!="object")continue;const o=Qn(t.session_id);if(!o||o===da)continue;const n=yn(o);if(!n)continue;e[n]||(e[n]={cost30dUsd:0,requests30d:0,lastUsedAt:null});const r=e[n];r.requests30d+=1;const i=t.actual_cost??t.total_cost,l=typeof i=="number"&&Number.isFinite(i)&&i>0?i:0;if(r.cost30dUsd+=l,typeof t.created_at=="string"&&t.created_at.trim()){const d=Date.parse(t.created_at),s=r.lastUsedAt?Date.parse(r.lastUsedAt):NaN;Number.isFinite(d)&&(!Number.isFinite(s)||d>s)&&(r.lastUsedAt=t.created_at)}}return e}function sp(a,e){if(!e||typeof e!="object")return{cost30dUsd:0,requests30d:0,lastUsedAt:null};const t=new Set,o=yn(a.key),n=yn(a.name);a.key&&t.add(a.key),o&&t.add(o),n&&t.add(n);for(const r of[o,n])r&&(r.startsWith("orgfy-")&&t.add(r.slice(6)),r.startsWith("agent-")&&t.add(r.slice(6)));for(const r of t){const i=e[r];if(i)return i}for(const[r,i]of Object.entries(e)){const l=yn(r);if(l&&t.has(l))return i}return{cost30dUsd:0,requests30d:0,lastUsedAt:null}}function bn(a){var e,t;try{const o=((t=(e=a?.agents)==null?void 0:e.snapshot)==null?void 0:t.call(e))||{},n=new Set(Array.isArray(o.running)?o.running.map(l=>String(l?.key||"")):[]),r=new Set,i=[];for(const l of[o.agents,o.running])if(Array.isArray(l))for(const d of l){const s=String(d?.key||"").trim();if(!s||r.has(s))continue;r.add(s);const c=d!=null&&d.config&&typeof d.config=="object"?d.config:{},m=String(d?.name||c?.name||s).trim()||s,p=typeof d?.picture=="string"&&d.picture.trim()?d.picture.trim():void 0;i.push({key:s,pubkey:typeof d?.pubkey=="string"?d.pubkey:void 0,name:m,picture:p,running:n.has(s)||d?.status==="running",provider:String(c?.provider||"padr\xE3o"),model:String(c?.model||"padr\xE3o"),harness:String(c?.harness||"goose"),config:c})}return i.sort((l,d)=>l.running!==d.running?l.running?-1:1:l.name.localeCompare(d.name,"pt-BR"))}catch{return[]}}function lp(a,e){const t=a.createElement;return t("div",{className:"nm-card nm-agents-filterbar","data-agents-filterbar":"true"},t("div",{className:"nm-agents-filter-row"},t("input",{type:"search",className:"nm-input nm-agents-search",placeholder:e.searchPlaceholder,"aria-label":e.searchPlaceholder,"data-agent-search":"true",value:e.search,onChange:o=>e.onSearchChange(o.target.value)}),t("div",{className:"nm-segmented",role:"group","aria-label":"Filtrar por estado"},[{id:"all",label:`Todos (${e.totalCount})`},{id:"online",label:`Online (${e.onlineCount})`},{id:"inactive",label:`Inativo (${e.inactiveCount})`}].map(o=>t("button",{key:o.id,type:"button",className:"nm-seg-btn","data-active":e.statusFilter===o.id?"true":"false","data-agent-filter-status":o.id,"aria-pressed":e.statusFilter===o.id?"true":"false",onClick:()=>e.onStatusFilterChange(o.id)},o.label))),t("select",{className:"nm-select nm-agents-sort","aria-label":"Ordenar agentes","data-agent-sort":"true",value:e.sortBy,onChange:o=>e.onSortChange(o.target.value)},t("option",{value:"spend"},"Ordenar: gasto 30 d"),t("option",{value:"name"},"Ordenar: nome"),t("option",{value:"last_used"},"Ordenar: \xFAltimo uso"))),t("div",{className:"nm-agents-chips",role:"group","aria-label":"Filtros por uso e provedor"},e.chips.map(o=>t("button",{key:o.id,type:"button",className:"nm-filter-chip","data-active":o.active?"true":"false","aria-pressed":o.active?"true":"false",onClick:o.onClick,...o.dataAttrs||{}},o.icon||null,t("span",null,o.label),typeof o.count=="number"&&t("span",{className:"nm-filter-chip-count"},`${o.count}`))),e.hasActiveFilters&&t("button",{type:"button",className:"nm-btn","data-variant":"ghost","data-agent-clear-filters":"true",onClick:e.onClearFilters,style:{padding:"4px 8px",fontSize:"11.5px"}},"Limpar filtros")))}function Sl(a,e){const t=a.react,o=t.createElement,n=Zc(a);return function({models:r,disabledModels:i,modelTests:l,onNotify:d,vipPolicy:s,onToggleVipAgent:c,onFailoverAgent:m,agentUsageBySlug:p,renderModelMark:u,hostUI:g,nowMs:y}){const[v,f]=t.useState(()=>bn(a)),[x,C]=t.useState(""),[h,N]=t.useState("all"),[b,w]=t.useState(!1),[_,A]=t.useState("all"),[$,S]=t.useState(!1),[L,R]=t.useState("spend"),[T,I]=t.useState(null),[F,k]=t.useState({}),[B,E]=t.useState(null),[Q,M]=t.useState(null),[P,H]=t.useState(!1),ne=t.useCallback(()=>{f(bn(a))},[]);t.useEffect(()=>{ne();const X=a?.agents;if(typeof X?.subscribe=="function")try{const K=X.subscribe(()=>{ne()});return()=>{typeof K=="function"&&K()}}catch{}},[ne]),t.useEffect(()=>{let X=!0;return ga(a).then(K=>{if(!X)return;const ce=Ta(),Ce=fa({catalogModels:r,groups:e,usageByModel:K.byModel,usageSampleSize:K.sampleSize,liveProbes:l,disabledModels:i,tier:"tier2_balanced",policy:ce}),me=Ce.bestByTier.tier2_balanced||Ce.bestByTier.geral;me!=null&&me.model&&me!=null&&me.group&&E({model:me.model,group:me.group})}).catch(()=>{}),()=>{X=!1}},[r,i,l]);const U=t.useMemo(()=>{const X=Qa(a);return X.foundNames.length>0||!g?X:Qa(g)},[g]),q=t.useMemo(()=>{if(!g||typeof g!="object")return null;const X=(Ce,me)=>{try{return Ce[me]}catch{return}},K=X(g,"IconButton"),ce=X(g,"Tooltip");return typeof K!="function"&&typeof ce!="function"?null:{IconButton:typeof K=="function"?K:void 0,Tooltip:typeof ce=="function"?ce:void 0}},[g]),ie=p??{},D=t.useMemo(()=>{const X=new Set(i||[]),K=(r||[]).filter(ce=>ce?.id&&!X.has(ce.id)).map(ce=>({id:String(ce.id),group:String(ce.primaryGroup||Array.isArray(ce.groups)&&ce.groups[0]||"")}));return K.length>0?K:Object.values(e||{}).map(ce=>({id:ce.defaultModel,group:ce.id}))},[r,i]),Y=t.useMemo(()=>v.map(X=>{const K=sp(X,ie),ce=K.cost30dUsd>0||K.requests30d>0||!!K.lastUsedAt,Ce=Xr(X.model,X.provider),me=X.model.toLowerCase().startsWith("tier/")||X.provider.toLowerCase()==="nexusmind_router"?"router":Ce,$e=Jr(Ce,X.model,X.provider),ot=K.lastUsedAt?Date.parse(K.lastUsedAt):NaN;return{agent:X,usage:K,hasUsage:ce,brand:Ce,providerBucket:me,providerLabel:$e,lastUsedMs:Number.isFinite(ot)?ot:0}}),[v,ie]),te=t.useMemo(()=>{const X=new Map;for(const K of Y){const ce=X.get(K.providerBucket);ce?ce.count+=1:X.set(K.providerBucket,{key:K.providerBucket,brand:K.brand,label:K.providerLabel,count:1,sampleModel:K.agent.model})}return Array.from(X.values()).sort((K,ce)=>ce.count!==K.count?ce.count-K.count:K.label.localeCompare(ce.label,"pt-BR"))},[Y]),de=t.useMemo(()=>{const X=x.trim().toLowerCase();return Y.filter(K=>{const{agent:ce,hasUsage:Ce,providerBucket:me,providerLabel:$e}=K;return!(h==="online"&&!ce.running||h==="inactive"&&ce.running||b&&!Ce||_!=="all"&&me!==_||$&&!Hr(ce.model)||X&&!ce.name.toLowerCase().includes(X)&&!ce.model.toLowerCase().includes(X)&&!ce.provider.toLowerCase().includes(X)&&!$e.toLowerCase().includes(X))}).sort((K,ce)=>L==="name"?K.agent.name.localeCompare(ce.agent.name,"pt-BR"):L==="last_used"?ce.lastUsedMs!==K.lastUsedMs?ce.lastUsedMs-K.lastUsedMs:ce.usage.cost30dUsd!==K.usage.cost30dUsd?ce.usage.cost30dUsd-K.usage.cost30dUsd:K.agent.name.localeCompare(ce.agent.name,"pt-BR"):ce.usage.cost30dUsd!==K.usage.cost30dUsd?ce.usage.cost30dUsd-K.usage.cost30dUsd:ce.usage.requests30d!==K.usage.requests30d?ce.usage.requests30d-K.usage.requests30d:K.agent.running!==ce.agent.running?K.agent.running?-1:1:K.agent.name.localeCompare(ce.agent.name,"pt-BR"))},[Y,x,h,b,_,$,L]),_e=x.trim().length>0||h!=="all"||b||_!=="all"||$,j=t.useMemo(()=>de.filter(X=>X.hasUsage),[de]),le=t.useMemo(()=>de.filter(X=>!X.hasUsage),[de]),oe=!_e&&L==="spend"&&j.length>0&&le.length>0,ee=oe?j:de,ue=oe?le:[],ke=P,xe=t.useMemo(()=>v.filter(X=>Hr(X.model)).length,[v]),Fe=t.useMemo(()=>v.filter(X=>X.running).length,[v]),We=Math.max(0,v.length-Fe),Pe=t.useMemo(()=>Y.filter(X=>X.hasUsage).length,[Y]),G=t.useMemo(()=>Y.reduce((X,K)=>X+K.usage.cost30dUsd,0),[Y]),fe=[{id:"tier/vip-iris",group:"nexusmind_router",label:"tier/vip-iris"},{id:"tier/diretoria",group:"nexusmind_router",label:"tier/diretoria"},{id:"tier/frontier",group:"nexusmind_router",label:"tier/frontier"},{id:"tier/reasoning",group:"nexusmind_router",label:"tier/reasoning"},{id:"tier/code",group:"nexusmind_router",label:"tier/code"},{id:"tier/fast",group:"nexusmind_router",label:"tier/fast"}],Te=X=>{const K=String(X||"").toLowerCase();return/\biris\b/.test(K)?"tier/vip-iris":/(\bbento\b(?!\s*arquit)|conselho|board|\bcoo\b|\bceo\b|\bcfo\b|\bcto\b|\bcro\b|\bcpo\b|\bcgo\b|lara)/.test(K)&&!/arquit/.test(K)?"tier/diretoria":/(arquit|teo|vera|hugo|revis|\bqa\b|segur|secur)/.test(K)?"tier/reasoning":/(\bpo\b|or[aá]culo|scout|cron|pesquisa|\bsol\b)/.test(K)?"tier/fast":"tier/code"},Ye=(X,K,ce)=>{if(String(X||"").toLowerCase().startsWith("tier/"))return"nexusmind_router";const Ce=D.find(me=>me.id===X);if(Ce!=null&&Ce.group)return Ce.group;if(K&&X===K&&ce)return ce},Ue=X=>{const K=String(X||"").toLowerCase();if(K.startsWith("tier/"))return"nexusmind_router";const ce=D.find(Ce=>Ce.id===X);return ce!=null&&ce.group?ce.group:K.includes("grok")?"nexusmind_grok":K.includes("gemini")||K.includes("thinking")?"nexusmind_antigravity":K.includes("claude")?"nexusmind_anthropic":"nexusmind_openai"},[O,ge]=t.useState(!1),ve=async()=>{const X=a?.agents;if(typeof X?.save!="function"){d({type:"error",text:"API ctx.agents.save() indispon\xEDvel neste runtime."});return}ge(!0);let K=0;try{const ce=bn(a);for(const Ce of ce){const me=Te(Ce.name);if(Ce.provider.toLowerCase()==="nexusmind_router"&&Ce.model.toLowerCase()===me)continue;const $e={...Ce.config&&typeof Ce.config=="object"?Ce.config:{},provider:"nexusmind_router",model:me};try{await X.save(Ce.key,{config:$e}),K+=1}catch{}}ne(),d({type:"success",text:K>0?`${K} agente(s) migrado(s) para nexusmind_router / tier/* com sucesso.`:"Todos os agentes j\xE1 est\xE3o padronizados no Roteador Local (tier/*)."})}finally{ge(!1)}},he=async(X,K,ce)=>{var Ce,me;const $e=a?.agents;if(typeof $e?.save!="function"){d({type:"error",text:"API ctx.agents.save() indispon\xEDvel neste runtime."});return}const ot=ce||Ue(K);I(X.key);try{const je=bn(a).find(pt=>pt.key===X.key)||X,Me={...je.config&&typeof je.config=="object"?je.config:{},provider:ot,model:K};await $e.save(X.key,{config:Me}),ne(),d({type:"success",text:`${X.name} atualizado para ${K} (${ot.replace("nexusmind_","")}).`});try{(me=(Ce=a?.notifications)==null?void 0:Ce.notify)==null||me.call(Ce,{title:"NexusMind Gateway",body:`${X.name} \u2192 ${K}`})}catch{}}catch(je){d({type:"error",text:`Falha ao atualizar ${X.name}: ${je?.message||je}`})}finally{I(null)}},Ge=()=>{var X,K;try{(K=(X=a?.navigation)==null?void 0:X.open)==null||K.call(X,{version:1,kind:"page",pluginId:"digital.cortexx.orgfy",pageId:"orgfy"})}catch{}},be=(X,K,ce=16)=>{if(ce===16&&typeof u=="function")return u(X,K);const Ce=Xr(X,K),me=Jr(Ce,X,K),$e=String(X||"").toLowerCase().startsWith("tier/")||String(K||"").toLowerCase()==="nexusmind_router";return st(t,{brand:Ce,model:$e?me:X,groupId:K,groupLabel:me,size:ce,hostIcons:U,title:me})},Ee=X=>{const{agent:K,usage:ce}=X,Ce=T===K.key,me=Hr(K.model),$e=F[K.key]??K.model,ot=Ye($e,K.model,K.provider),je=!!($e&&$e!==K.model),Me=!!(s&&la(K.name,s)),pt=!!(B&&!Me&&K.model!==B.model),He=be(K.model,K.provider,16),qt=Xr($e,ot),Bt=Jr(qt,$e,ot),ka=String($e||"").toLowerCase().startsWith("tier/")||String(ot||"").toLowerCase()==="nexusmind_router",Ot=st(t,{brand:qt,model:ka?Bt:$e,groupId:ot,groupLabel:Bt,size:16,hostIcons:U,title:Bt}),ra=wl(ce.cost30dUsd),ia=rp(ce.requests30d),dt=ip(ce.lastUsedAt,y);return o("div",{key:K.key,className:"nm-agent-row",role:"listitem","data-agent-row":K.key},o("div",{className:"nm-agent-main"},K.picture?o("img",{src:K.picture,alt:K.name,"data-agent-avatar":"image",style:{width:"30px",height:"30px",objectFit:"contain",display:"block",flexShrink:0,marginTop:"2px"}}):o("span",{"data-agent-avatar":"initials","aria-hidden":"true",style:{width:"30px",height:"30px",display:"inline-flex",alignItems:"center",justifyContent:"center",fontSize:"12px",fontWeight:600,color:"var(--text-secondary, var(--nm-fg-secondary))",flexShrink:0,marginTop:"2px"}},np(K.name)),o("div",{className:"nm-agent-layers"},o("div",{className:"nm-agent-top"},o("span",{className:"nm-agent-name",title:K.name},K.name),Me&&o("span",{className:"nm-pill","data-tone":"warn",style:{fontSize:"10px",padding:"1px 6px",flexShrink:0}},"VIP"),o("span",{className:"nm-agent-status"},o("span",{"data-agent-led":K.running?"online":"inactive",style:{width:"6px",height:"6px",borderRadius:"50%",backgroundColor:K.running?"var(--nm-ok)":"var(--nm-muted)",flexShrink:0}}),K.running?"Online":"Inativo")),o("div",{className:"nm-agent-bottom"},o("span",{className:"nm-agent-model"},He?o("span",{"data-agent-model-mark":"true",style:{display:"inline-flex",alignItems:"center",flexShrink:0}},He):null,o("span",{className:"nm-agent-model-name","data-agent-model-name":K.key,title:K.model},K.model),me&&o("span",{className:"nm-pill","data-tone":"warn",style:{fontSize:"10px",padding:"1px 6px",flexShrink:0}},"Gr\xE1tis")),o("span",{className:"nm-agent-metrics"},o("span",{className:"nm-num","data-agent-spend":K.key,title:ce.requests30d>0?`${ra} em 30 d (${ia} req)`:"Gasto nos \xFAltimos 30 dias",style:{fontWeight:ce.cost30dUsd>0?600:400,color:ce.cost30dUsd>0?"var(--text-primary, var(--nm-fg))":"var(--text-tertiary, var(--nm-muted))"}},ra),o("span",{className:"nm-num","data-agent-last-used":K.key,title:ce.lastUsedAt?`\xDAltimo uso: ${ce.lastUsedAt}`:"Sem uso recente",style:{color:"var(--text-secondary, var(--nm-muted))"}},dt))))),o("div",{className:"nm-agent-picker-wrap"},o("div",{className:"nm-agent-model-picker","data-agent-picker-wrap":K.key,"data-agent-picker-brand":qt},o("span",{"data-agent-picker-mark":K.key,style:{display:"inline-flex",alignItems:"center",flexShrink:0}},Ot),o("select",{"data-agent-model-select":K.key,"aria-label":`Modelo de ${K.name}`,title:$e,value:$e,onChange:tt=>k(mt=>({...mt,[K.key]:tt.target.value}))},!fe.some(tt=>tt.id===K.model)&&!D.some(tt=>tt.id===K.model)&&o("option",{key:"__current",value:K.model},Qr(K.model)),o("optgroup",{key:"__tiers",label:"Roteador local"},fe.map(tt=>o("option",{key:tt.id,value:tt.id},Qr(tt.label)))),o("optgroup",{key:"__models",label:"Modelos diretos"},D.slice(0,80).map(tt=>o("option",{key:tt.id,value:tt.id},Qr(tt.id)))))),je&&o("button",{type:"button",className:"nm-btn","data-variant":"primary","data-agent-save":K.key,onClick:()=>he(K,$e),disabled:Ce,style:{padding:"5px 10px",fontSize:"11.5px",flexShrink:0}},Ce?"Salvando...":"Salvar")),o("div",{className:"nm-agent-actions-wrap"},o("div",{className:"nm-icon-action-bar","data-agent-actions":K.key},ct(t,{kind:"test","aria-label":`Atividade de ${K.name}`,title:`Atividade \u2014 ver hist\xF3rico de ${K.name}`,hostUI:q,onClick:()=>{M({agentKey:K.key,pubkey:K.pubkey,name:K.name,opening:Date.now()})},dataAttrs:{"data-agent-action":"activity","data-agent-key":K.key}}),c&&s&&ct(t,{kind:"vip","aria-label":Me?`Remover prote\xE7\xE3o VIP de ${K.name}`:`Proteger ${K.name} como VIP`,title:Me?"VIP ativo \u2014 protegido contra troca autom\xE1tica":"Proteger como agente VIP",active:Me,hostUI:q,onClick:()=>c(K.name),dataAttrs:{"data-agent-action":"vip","data-agent-key":K.key}}),m&&ct(t,{kind:"power","aria-label":`Failover de ${K.name}`,title:`Failover \u2014 trocar modelo de ${K.name} respeitando isolamento VIP`,disabled:Ce,busy:Ce,hostUI:q,onClick:async()=>{I(K.key);try{await m(K.key),ne()}finally{I(null)}},dataAttrs:{"data-agent-action":"failover","data-agent-key":K.key}}),pt&&ct(t,{kind:"qualify","aria-label":`Usar modelo #1 em ${K.name}`,title:`Usar #1 (${B.model})`,disabled:Ce,busy:Ce,hostUI:q,onClick:()=>he(K,B.model,B.group),dataAttrs:{"data-agent-action":"use-top1","data-agent-key":K.key}}))))},Ze=[{id:"used-30d",label:"Com uso em 30 d",count:Pe,active:b,onClick:()=>w(X=>!X),dataAttrs:{"data-agent-filter-used30d":"true"}},...xe>0?[{id:"only-free",label:"S\xF3 :free",count:xe,active:$,onClick:()=>S(X=>!X),dataAttrs:{"data-agent-filter-free":"true"}}]:[],...te.map(X=>({id:`prov:${X.key}`,label:X.label,count:X.count,icon:st(t,{brand:X.brand,model:X.key==="router"?X.label:X.sampleModel,groupLabel:X.label,size:14,hostIcons:U,title:X.label}),active:_===X.key,onClick:()=>A(K=>K===X.key?"all":X.key),dataAttrs:{"data-agent-provider-chip":X.key}}))],Ve=()=>{C(""),N("all"),w(!1),A("all"),S(!1)};return o("div",{"data-agents-tab":"true"},o("style",{"data-nm-agents-icon-actions":"true"},gn),o("style",{"data-nm-agents-v5":"true"},ep),o("div",{className:"nm-card nm-agents-summary"},o("div",{className:"nm-agents-summary-stats"},o("span",{className:"nm-num"},"Agentes: ",o("strong",{style:{color:"var(--text-primary, var(--nm-fg))"}},`${v.length}`)),o("span",{className:"nm-pill","data-tone":"ok"},`${Fe} online`),G>0?o("span",{className:"nm-num"},"Gasto 30 d: ",o("strong",{style:{color:"var(--text-primary, var(--nm-fg))"}},wl(G))):v.length>0&&o("span",{"data-agents-empty-usage":"true",style:{color:"var(--text-secondary, var(--nm-muted))"}},"Sem uso nos \xFAltimos 30 dias"),xe>0&&o("span",{className:"nm-pill","data-tone":"warn"},`${xe} usando :free`),B&&o("span",{className:"nm-pill nm-agents-top1-pill","data-tone":"accent",title:`Modelo #1 no ranking: ${B.model}`},`#1 ${B.model}`)),o("div",{className:"nm-agents-summary-actions"},o("button",{type:"button",className:"nm-btn","data-variant":"primary",disabled:O,onClick:ve,title:"Padroniza todos os agentes no Roteador Local (nexusmind_router / tier/*)",style:{padding:"5px 10px",fontSize:"12px"}},O?"Aplicando tiers...":"Aplicar tiers em todos"),o("button",{type:"button",className:"nm-btn",onClick:ne,style:{padding:"5px 10px",fontSize:"12px"}},"Atualizar"),o("button",{type:"button",className:"nm-btn","data-variant":"soft",onClick:Ge,title:"Abrir OrgFy Factory via navega\xE7\xE3o nativa do Buzz",style:{padding:"5px 10px",fontSize:"12px"}},"OrgFy Factory \u2197"))),lp(t,{search:x,onSearchChange:C,searchPlaceholder:"Buscar agente ou modelo",statusFilter:h,onStatusFilterChange:N,totalCount:v.length,onlineCount:Fe,inactiveCount:We,sortBy:L,onSortChange:R,chips:Ze,hasActiveFilters:_e,onClearFilters:Ve}),o("div",{className:"nm-card","data-agents-card":"true"},o("div",{className:"nm-agents-list",role:"list","aria-label":"Lista de agentes"},ee.length===0?o("div",{style:{padding:"24px 16px",textAlign:"center",fontSize:"12.5px",color:"var(--nm-muted)"}},v.length===0?"Nenhum agente retornado por ctx.agents.snapshot().":"Nenhum agente corresponde ao filtro atual."):ee.map(Ee)),ue.length>0&&o("div",{"data-agents-unused-group":"true",style:{borderTop:"1px solid var(--border-primary, var(--nm-border))"}},o("button",{type:"button","data-agents-unused-toggle":"true","aria-expanded":ke?"true":"false",onClick:()=>H(X=>!X),style:{width:"100%",display:"flex",alignItems:"center",justifyContent:"space-between",padding:"11px 14px",border:"none",backgroundColor:"transparent",color:"var(--text-secondary, var(--nm-fg-secondary))",fontSize:"12.5px",fontWeight:500,cursor:"pointer",textAlign:"left"}},o("span",{className:"nm-num"},`Sem uso nos \xFAltimos 30 dias (${ue.length})`),o("span",{style:{color:"var(--affordance-accent-prominent, var(--nm-primary-text))",fontWeight:600}},ke?"Ocultar":"Mostrar")),ke&&o("div",{className:"nm-agents-list",role:"list","data-agents-unused-list":"true",style:{borderTop:"1px solid var(--border-primary, var(--nm-border))"}},ue.map(Ee)))),o(n,{target:Q,onClose:()=>M(null)}))}}function Yr(a){const e=a.errorCause||a.reason||"",t=ho(e,a.httpStatus),o=a.errorCause?a.errorCause:Yn(a.errorKind,a.reason,t);return a.errorKind!=="unknown"&&a.errorKind!=="ok"?{badge:t?`HTTP ${t} \xB7 ${a.errorKind}`:a.errorKind,detail:o}:t?{badge:`HTTP ${t}`,detail:o}:/manual/i.test(e)?{badge:"manual",detail:o}:{badge:"erro",detail:o}}const Cl={enabled:!0,wakeOnFailover:!0,notifyOnFailover:!0,benchIntervalMin:30,pollIntervalSec:12},Nl={ok:0,weekly_limit:60*60*1e3,not_found:120*60*1e3,auth_error:120*60*1e3,malformed_tool:30*60*1e3,stream_cut:10*60*1e3,rate_limit:10*60*1e3,server_error:10*60*1e3,timeout:5*60*1e3,unknown:10*60*1e3},Ml="nexusmind_quarantine_v1",Al="nexusmind_failover_log_v1",Il="nexusmind_autopilot_cfg_v1",dp="/Users/heltonfraga/.buzz/.scratch/nexusmind-failover-log.json";function xn(){var a,e;try{const t=(e=(a=globalThis?.localStorage)==null?void 0:a.getItem)==null?void 0:e.call(a,Il);if(!t)return{...Cl};const o=JSON.parse(t);return{enabled:o?.enabled!==!1,wakeOnFailover:o?.wakeOnFailover!==!1,notifyOnFailover:o?.notifyOnFailover!==!1,benchIntervalMin:Math.max(5,Math.min(240,Number(o?.benchIntervalMin||30))),pollIntervalSec:Math.max(5,Math.min(120,Number(o?.pollIntervalSec||12)))}}catch{return{...Cl}}}function up(a){var e,t;try{(t=(e=globalThis?.localStorage)==null?void 0:e.setItem)==null||t.call(e,Il,JSON.stringify(a))}catch{}}function Xt(a=Date.now()){var e,t;try{const o=(t=(e=globalThis?.localStorage)==null?void 0:e.getItem)==null?void 0:t.call(e,Ml);if(!o)return{};const n=JSON.parse(o);if(!n||typeof n!="object")return{};const r={};for(const[i,l]of Object.entries(n)){const d=Date.parse(l?.expiresAt||"");Number.isFinite(d)&&d>a&&(r[i]=l)}return r}catch{return{}}}function Zr(a){var e,t;try{(t=(e=globalThis?.localStorage)==null?void 0:e.setItem)==null||t.call(e,Ml,JSON.stringify(a))}catch{}}function zl(a,e,t,o,n,r=Date.now()){const i=Na(t,o),l=Nl[i]||Nl.unknown,d=Xt(r),s=d[a],c={model:a,group:e,reason:String(t||i).slice(0,180),errorKind:i,quarantinedAt:new Date(r).toISOString(),expiresAt:new Date(r+l).toISOString(),hitCount:(s?.hitCount||0)+1,lastAgent:n||s?.lastAgent};return d[a]=c,Zr(d),c}function ei(a){if(!a)return Zr({}),{};const e=Xt();return delete e[a],Zr(e),e}function Fo(){var a,e;try{const t=(e=(a=globalThis?.localStorage)==null?void 0:a.getItem)==null?void 0:e.call(a,Al);if(!t)return[];const o=JSON.parse(t);return Array.isArray(o)?o:[]}catch{return[]}}async function $l(a,e){var t,o;const n=Fo(),r=[e,...n].slice(0,60);try{(o=(t=globalThis?.localStorage)==null?void 0:t.setItem)==null||o.call(t,Al,JSON.stringify(r))}catch{}const i=a?.host;if(typeof i?.writeFile=="function")try{await i.writeFile(dp,JSON.stringify({updatedAt:new Date().toISOString(),events:r},null,2))}catch{}return r}function Tl(a){var e,t,o,n,r;const i=a.vipPolicy||sa(),l=a.qualityBench||qa(),d=a.quarantines||Xt(),s=a.disabledModels||[],c=la(a.agentName,i),m=String(a.currentModel||"").trim().toLowerCase(),p=h=>!!d[h],u=h=>{const N=l[h];return!!(N&&!N.online)};if(c){const h=Array.from(new Set([...i.vipFallbackChain||[],...i.vipModels||[]])).filter(_=>{if(!_||ft(_)||_.toLowerCase()===m)return!1;const A=Mt(_,a.groups);return!(Da(_,A?.id,i,s)==="blocked"||p(_)||u(_))}),N=_=>_.sort((A,$)=>{const S=l[A],L=l[$],R=(S!=null&&S.toolCallOk?50:0)+(S?.qualityScore??0);return(L!=null&&L.toolCallOk?50:0)+(L?.qualityScore??0)-R}),b=h.filter(_=>!Wt(_));if(b.length>0){N(b);const _=b[0],A=Mt(_,a.groups);return{ok:!0,isVip:!0,model:_,group:A?.id||"nexusmind_anthropic",score:((e=l[_])==null?void 0:e.qualityScore)??95,reason:`Failover VIP pago para ${a.agentName}: ${_} (${A?.id||"vip"}).`}}const w=(((t=a.rankingSnapshot)==null?void 0:t.models)||[]).filter(_=>{var A;const $=String(_?.model||"").trim();if(!$||$.toLowerCase()===m||ft($)||Wt($)||_.isDisabled||_.online===!1||p($)||u($))return!1;const S=_.group||((A=Mt($,a.groups))==null?void 0:A.id);if(Da($,S,i,s)==="blocked")return!1;const L=l[$];return!!(_.evalApproved===!0||_.toolCallOk===!0||L&&L.online&&L.toolCallOk===!0)}).sort((_,A)=>(A.score||0)-(_.score||0));if(w.length>0){const _=w[0];return{ok:!0,isVip:!0,model:_.model,group:_.group||((o=Mt(_.model,a.groups))==null?void 0:o.id)||"nexusmind_openai",score:_.score??90,reason:`Failover VIP (pago alternativo) para ${a.agentName}: ${_.model}.`}}if(h.length>0){N(h);const _=h[0],A=Mt(_,a.groups);return{ok:!0,isVip:!0,model:_,group:A?.id||"nexusmind_openai",score:((n=l[_])==null?void 0:n.qualityScore)??70,reason:`Failover VIP de conting\xEAncia (0 pagos dispon\xEDveis) para ${a.agentName}: ${_}.`}}return{ok:!1,isVip:!0,model:null,group:null,score:null,reason:`Nenhum modelo VIP pago saud\xE1vel dispon\xEDvel para ${a.agentName} (prote\xE7\xE3o anti-downgrade ativa).`}}const g=[],y=new Set,v=(h,N,b,w)=>{var _;const A=String(h||"").trim();if(!A||y.has(A.toLowerCase())||A.toLowerCase()===m||ft(A))return;y.add(A.toLowerCase());const $=N||((_=Mt(A,a.groups))==null?void 0:_.id)||"nexusmind_openai";if(Da(A,$,i,s)!=="auto"||p(A)||u(A))return;const S=l[A],L=!!(w===!0||S&&S.online&&S.toolCallOk===!0);if(S&&S.toolCallOk===!1)return;const R=L?40:0,T=S?S.qualityScore*.65+b*.35:b;g.push({model:A,group:$,score:Number((T+R).toFixed(1)),toolCallOk:S?S.toolCallOk:L?!0:null,evalApproved:L})};for(const h of((r=a.rankingSnapshot)==null?void 0:r.models)||[])h.isDisabled||h.online===!1||v(h.model,h.group,h.score,!!(h.evalApproved??h.toolCallOk));const f=g.some(h=>h.evalApproved);if(!f)for(const h of Object.values(a.groups))h!=null&&h.defaultModel&&v(h.defaultModel,h.id,65,!1);const x=f?g.filter(h=>h.evalApproved):g;x.sort((h,N)=>h.evalApproved!==N.evalApproved?h.evalApproved?-1:1:h.toolCallOk===!0!=(N.toolCallOk===!0)?h.toolCallOk===!0?-1:1:N.score-h.score);const C=x[0];return C?{ok:!0,isVip:!1,model:C.model,group:C.group,score:C.score,reason:`Failover Eval-First para ${a.agentName}: ${C.model} (${C.group}, score ${C.score}${C.evalApproved?" \xB7 Eval \u2713":""}).`}:{ok:!1,isVip:!1,model:null,group:null,score:null,reason:`Nenhum modelo 'auto' aprovado no Eval e fora de quarentena dispon\xEDvel para ${a.agentName}.`}}async function cp(a,e,t,o,n){if(!o.ok||!o.model)return o;const r=a?.decisions;if(typeof r?.decide!="function")return o;const i=(n?.models||[]).filter(l=>!l.isDisabled&&l.online!==!1&&(l.evalApproved===!0||l.toolCallOk===!0)).filter(l=>t?l.accessMode!=="blocked":l.accessMode==="auto"||!l.autoAssignBlocked).slice(0,3);if(i.length<2)return o;try{const l=await r.decide({question:`Entre estes modelos j\xE1 aprovados no Eval, qual escolher para o failover do agente ${e} (${t?"VIP/Estrat\xE9gico":"Execu\xE7\xE3o"})?`,options:i.map(c=>`${c.model} (${c.group}, evalScore=${c.score}, lat=${c.pingLatencyMs??"?"}ms)`)}),d=String(l?.choice||l?.decision||l?.option||"").toLowerCase(),s=i.find(c=>d.includes(String(c.model||"").toLowerCase()));if(s&&s.model!==o.model)return{...o,model:s.model,group:s.group,score:s.score,reason:`${o.reason} [Decision API \u2192 ${s.model}]`}}catch{}return o}async function Lo(a,e,t){var o,n,r,i,l;const d=a?.agents,s=((o=d?.snapshot)==null?void 0:o.call(d))||{},c=[...s.running||[],...s.agents||[]],m=String(t.agentKeyOrName||"").trim().toLowerCase(),p=c.find(S=>String(S?.key||"").toLowerCase()===m||String(S?.name||"").toLowerCase()===m||String(S?.name||"").toLowerCase().includes(m)),u=p?.name||t.agentKeyOrName,g=p?.key||t.agentKeyOrName,y=((n=p?.config)==null?void 0:n.model)||null,v=((r=p?.config)==null?void 0:r.provider)||((i=Mt(y||"",e))==null?void 0:i.id)||"nexusmind_openai",f=t.vipPolicy||sa(),x=la(u,f),C=ho(t.errorText,t.httpStatus),h=t.errorText?Na(t.errorText,C):"unknown",N=Yn(h,t.errorText||"Failover acionado manualmente",C);if(String(v).toLowerCase()==="nexusmind_router"||String(y||"").toLowerCase().startsWith("tier/")){const S={id:`fo_${Date.now()}_${Math.random().toString(36).slice(2,7)}`,timestamp:new Date().toISOString(),agentKey:g,agentName:u,isVip:x,fromModel:y,toModel:y,toGroup:"nexusmind_router",reason:t.errorText||"Roteador local ativo",httpStatus:C,errorKind:h,errorCause:N,trigger:t.trigger,applied:!1,wokeAgent:!1,note:`${u} j\xE1 est\xE1 protegido pelo Roteador Local (nexusmind_router/${y}); failover tratado in-flight.`};return await $l(a,S),S}y&&t.errorText&&zl(y,v,t.errorText,t.httpStatus,u);let b=Tl({agentName:u,currentModel:y,rankingSnapshot:t.rankingSnapshot,vipPolicy:f,qualityBench:t.qualityBench,disabledModels:t.disabledModels,groups:e});b=await cp(a,u,x,b,t.rankingSnapshot);let w=!1,_=!1,A=b.reason;if(b.ok&&b.model&&p&&typeof d?.save=="function")try{const S={...p.config&&typeof p.config=="object"?p.config:{},model:b.model,provider:b.group||"nexusmind_openai"};if(await d.save(p.key,{config:S}),w=!0,t.wakeAfter&&typeof d?.wake=="function")try{await d.wake(p.key),_=!0}catch{}if(t.notify&&typeof((l=a?.notifications)==null?void 0:l.send)=="function")try{a.notifications.send({title:x?`Failover VIP \xB7 ${u}`:`Failover Autom\xE1tico \xB7 ${u}`,body:`${y||"anterior"} \u2192 ${b.model} (${h})`})}catch{}}catch(S){A=`Falha ao salvar agente: ${S?.message||S}`}else p||(A=`Agente '${t.agentKeyOrName}' n\xE3o encontrado no Buzz.`);const $={id:`fo_${Date.now()}_${Math.random().toString(36).slice(2,7)}`,timestamp:new Date().toISOString(),agentKey:g,agentName:u,isVip:x,fromModel:y,toModel:b.model,toGroup:b.group,reason:t.errorText||"Failover acionado manualmente",httpStatus:C,errorKind:h,errorCause:N,trigger:t.trigger,applied:w,wokeAgent:_,note:A};await $l(a,$);try{const S=globalThis;typeof S?.dispatchEvent=="function"&&typeof S?.CustomEvent=="function"&&S.dispatchEvent(new S.CustomEvent("nexusmind.failover.completed",{detail:$}))}catch{}return $}function Fl(a){var e,t,o,n,r;const i=[],l=(t=(e=a?.relay)==null?void 0:e.snapshot)==null?void 0:t.call(e),d=(o=l?.session)==null?void 0:o.agentActivity;if(!d||typeof d!="object")return i;const s=((r=(n=a?.agents)==null?void 0:n.snapshot)==null?void 0:r.call(n))||{},c=[...s.running||[],...s.agents||[]],m=new Map;for(const u of c)u!=null&&u.pubkey&&m.set(String(u.pubkey).toLowerCase(),u),u!=null&&u.key&&m.set(String(u.key).toLowerCase(),u);const p=d instanceof Map?Array.from(d.entries()):Object.entries(d);for(const[u,g]of p){const y=Array.isArray(g)?g:g&&typeof g=="object"?[g]:[];for(const v of y){const f=String(v?.error||v?.statusText||v?.message||"");if(!(v?.status==="error"||/ran into this error|weekly limit|malformed_function_call|stream ended|resource not found \(404\)|http 429|50[234]/i.test(f))||!f)continue;const x=Na(f);if(x==="ok"||x==="unknown")continue;const C=String(v?.agentPubkey||v?.pubkey||u||"").toLowerCase(),h=m.get(C),N=h?.key||u,b=h?.name||v?.agentName||u,w=String(v?.turnId||v?.id||v?.updatedAt||""),_=`${N}:${x}:${w||f.slice(0,48)}`;i.push({agentKey:N,agentName:b,errorText:f.slice(0,220),errorKind:x,signature:_})}}return i}function Ll(a={}){const e=String(a.monitorHealth||"").trim().toLowerCase(),t=a.routerHealth,o=a.profileStatus,n=a.dashboardStatus,r=Number(a.modelsCount||0);return e==="critical"||e==="down"||e==="outage"?{state:"down",label:"Fora do ar",tone:"danger",title:"Monitor de canais em estado cr\xEDtico"}:t&&t.ok===!1&&o!=="live"&&n!=="live"?{state:"down",label:"Fora do ar",tone:"danger",title:"Roteador local indispon\xEDvel"}:o==="error"&&n==="error"||a.hasError&&o!=="live"&&n!=="live"&&r===0?{state:"down",label:"Fora do ar",tone:"danger",title:"Gateway sem resposta"}:e==="warning"||e==="degraded"||t&&typeof t.openCircuits=="number"&&t.openCircuits>0||o==="stale"||n==="stale"||o==="error"||n==="error"||a.hasError?{state:"degraded",label:"Inst\xE1vel",tone:"warn",title:"Alguns canais ou dados est\xE3o degradados"}:e==="healthy"||e==="ok"||t?.ok===!0||o==="live"||n==="live"||r>0?{state:"ok",label:"Gateway no ar",tone:"ok",title:"Gateway operacional"}:{state:"checking",label:"Verificando",tone:"neutral",title:"Consultando estado do gateway"}}function Ol(a,e){const t=a.createElement;return t("span",{className:"nm-health-pill","data-health":e.state,"data-tone":e.tone,title:e.title||e.label},t("i",{className:"nm-led","data-tone":e.tone,"aria-hidden":"true"}),t("span",null,e.label))}function El(a,e){var t,o;const n=a.createElement,r=(t=e.hostUI)==null?void 0:t.PanelHeader,i=(o=e.hostUI)==null?void 0:o.Tabs,l=e.tabVariant??"segmented",d=typeof i=="function"&&e.tabsStyle!=="v3",s=e.tabs.map(g=>({value:g.id,label:g.count!==void 0&&g.count!==null&&g.count!==""?`${g.label} (${g.count})`:g.label,disabled:g.disabled})),c=d?n(i,{value:e.activeTab,items:s,label:e.navLabel??e.title,onValueChange:e.onTabChange,variant:l}):n("nav",{className:"nm-tabs",role:"tablist","aria-label":e.navLabel??e.title,"data-variant":l},e.tabs.map(g=>{const y=e.activeTab===g.id,v=g.count!==void 0&&g.count!==null&&g.count!=="";return n("button",{key:g.id,type:"button",role:"tab","aria-selected":y?"true":"false",className:"nm-tab","data-active":y?"true":"false",disabled:!!g.disabled,onClick:()=>e.onTabChange(g.id)},g.label,v?n("span",{className:"nm-tab-count nm-num"},String(g.count)):null)})),m=n("span",{className:"nm-brand"},e.icon?n("span",{className:"nm-brand-mark","aria-hidden":"true"},e.icon):null,n("span",{className:"nm-shell-title"},e.title),e.statusBadge??null),p=typeof r=="function"?n(r,{title:m,actions:e.actions,variant:e.headerVariant??"default"}):n("header",{className:"nm-shell-header nm-top","data-shell-mode":"fallback"},n("div",{className:"nm-brand"},e.icon?n("span",{className:"nm-brand-mark","aria-hidden":"true"},e.icon):null,n("h1",{className:"nm-shell-title"},e.title),e.statusBadge??null),e.actions?n("div",{className:"nm-shell-actions"},e.actions):null),u=d?n("div",{className:"nm-shell-nav-wrap"},c):c;return n("div",{className:"nm-shell","data-host-ui-header":typeof r=="function"?"true":"false","data-host-ui-tabs":d?"true":"false"},p,u,e.banner??null,n("div",{className:"nm-shell-body"},e.children))}const pp="https://nexusmind.digital",kn=`${pp}/redeem`,Pl="overview";function ti(a){const e=Number.isFinite(a)?a:0;return new Intl.NumberFormat("pt-BR",{style:"currency",currency:"USD",minimumFractionDigits:2,maximumFractionDigits:2}).format(e).replace(/\u00a0/g," ")}function Ul(a={}){const e=Number(a.activeModelsCount||0),t=Number(a.agentsCount||0);return[{id:"overview",label:"Vis\xE3o geral"},{id:"usage",label:"Uso"},{id:"models",label:"Modelos",count:e>0?e:void 0},{id:"routing",label:"Roteamento"},{id:"quality",label:"Qualidade"},{id:"agents",label:"Agentes",count:t>0?t:void 0},...a.devShowcaseEnabled?[{id:"showcase",label:"Vitrine (dev)"}]:[]]}function Dl(a,e){const t=a.createElement;return t("div",{className:"nm-status-border","data-status":e.status,"data-pulse":e.pulse?"true":"false",role:e.ariaLabel?"region":void 0,"aria-label":e.ariaLabel,style:e.padding?{padding:e.padding}:void 0},e.children)}function Xa(a,e){const t=a.createElement,o=e.kind??"custom",n=e.tone??"neutral";return t("span",{className:"nm-metric-chip","data-kind":o,"data-tone":n,title:e.title??`${e.label}: ${e.value}`},t("span",{className:"nm-metric-chip-label"},e.label),t("span",{className:"nm-metric-chip-val"},e.value))}function ai(a="accent"){switch(a){case"ok":return"var(--nm-ok)";case"warn":return"var(--nm-warn)";case"danger":return"var(--nm-danger)";case"info":return"var(--nm-info)";default:return"var(--nm-primary)"}}function Rl(a,e){const t=a.createElement,o=Math.max(40,e.width??112),n=Math.max(16,e.height??28),r=2,i=(e.values||[]).filter(f=>typeof f=="number"&&Number.isFinite(f)),l=ai(e.tone);if(i.length===0)return t("svg",{className:"nm-sparkline",viewBox:`0 0 ${o} ${n}`,width:o,height:n,role:"img","aria-label":e.ariaLabel??"Sem dados"},t("line",{x1:r,y1:n/2,x2:o-r,y2:n/2,stroke:"var(--nm-border-strong)",strokeWidth:1.25,strokeDasharray:"3 3"}));const d=Math.min(...i),s=Math.max(...i)-d||1,c=o-r*2,m=n-r*2,p=i.map((f,x)=>{const C=i.length===1?o/2:r+x/(i.length-1)*c,h=r+(1-(f-d)/s)*m;return[Number(C.toFixed(2)),Number(h.toFixed(2))]}),u=p.map(([f,x],C)=>`${C===0?"M":"L"}${f} ${x}`).join(" "),g=p[p.length-1],y=p[0],v=p.length>1?`${u} L${g[0]} ${n-r} L${y[0]} ${n-r} Z`:"";return t("svg",{className:"nm-sparkline",viewBox:`0 0 ${o} ${n}`,width:o,height:n,role:"img","aria-label":e.ariaLabel??"Tend\xEAncia"},v&&t("path",{d:v,fill:l,fillOpacity:.14}),p.length>1&&t("path",{d:u,fill:"none",stroke:l,strokeWidth:1.75,strokeLinecap:"round",strokeLinejoin:"round"}),t("circle",{cx:g[0],cy:g[1],r:2.3,fill:l}))}let mp=0;function ql(a,e){const t=a.createElement,o=Math.max(120,e.width??360),n=Math.max(64,e.height??110),r=6,i=8,l=(e.points||[]).filter(b=>b&&typeof b.value=="number"&&Number.isFinite(b.value)),d=ai(e.tone),s=e.formatValue??(b=>String(b));if(l.length===0)return t("div",{className:"nm-area-chart","data-empty":"true"},t("div",{className:"nm-kpi-sub"},"Sem pontos para exibir."));const c=l.map(b=>b.value),m=Math.min(...c),p=Math.max(...c),u=p-m||1,g=o-r*2,y=n-i*2,v=l.map((b,w)=>{const _=l.length===1?o/2:r+w/(l.length-1)*g,A=i+(1-(b.value-m)/u)*y;return[Number(_.toFixed(2)),Number(A.toFixed(2)),b]}),f=v.map(([b,w],_)=>`${_===0?"M":"L"}${b} ${w}`).join(" "),x=v[0],C=v[v.length-1],h=v.length>1?`${f} L${C[0]} ${n-i} L${x[0]} ${n-i} Z`:"",N=`nm-area-grad-${++mp}`;return t("div",{className:"nm-area-chart"},t("svg",{className:"nm-area-chart-svg",viewBox:`0 0 ${o} ${n}`,role:"img","aria-label":e.ariaLabel??"Gr\xE1fico de \xE1rea"},t("defs",null,t("linearGradient",{id:N,x1:"0",y1:"0",x2:"0",y2:"1"},t("stop",{offset:"0%",style:{stopColor:d,stopOpacity:.24}}),t("stop",{offset:"100%",style:{stopColor:d,stopOpacity:0}}))),[0,.5,1].map((b,w)=>t("line",{key:w,x1:r,y1:Number((i+b*y).toFixed(2)),x2:o-r,y2:Number((i+b*y).toFixed(2)),stroke:"var(--nm-border)",style:{strokeWidth:1}})),h&&t("path",{d:h,fill:`url(#${N})`}),v.length>1&&t("path",{d:f,fill:"none",stroke:d,style:{strokeWidth:2,strokeLinecap:"round",strokeLinejoin:"round"}}),v.map(([b,w,_],A)=>t("circle",{key:`${_.label}-${A}`,cx:b,cy:w,r:A===v.length-1?3.5:2,fill:A===v.length-1?"var(--nm-card-bg, var(--bg-panel, Canvas))":d,stroke:A===v.length-1?d:void 0,style:A===v.length-1?{strokeWidth:2}:void 0}))),t("div",{className:"nm-area-chart-axis"},t("span",null,l[0].label),t("span",null,`m\xEDn ${s(m)} \xB7 m\xE1x ${s(p)}`),t("span",null,l[l.length-1].label)))}function wn(a,e){const t=a.createElement,o=e.items||[];if(o.length===0)return t("div",{className:"nm-bar-list","data-empty":"true"},t("div",{className:"nm-kpi-sub"},"Sem itens para listar."));const n=Math.max(e.maxValue??0,...o.map(r=>Number.isFinite(r.value)?r.value:0),1);return t("div",{className:"nm-bar-list",role:"list","aria-label":e.ariaLabel??"Lista de barras"},o.map((r,i)=>{const l=Math.max(0,Math.min(100,Math.max(0,r.value)/n*100)),d=ai(r.tone);return t("div",{key:r.id??`${r.label}-${i}`,className:"nm-bar-list-item",role:"listitem"},t("div",{className:"nm-bar-list-head"},t("span",{className:"nm-bar-list-label",style:r.leading?{display:"inline-flex",alignItems:"center",gap:"6px",minWidth:0}:void 0},r.leading||null,t("span",{style:{overflow:"hidden",textOverflow:"ellipsis"}},r.label)),t("span",{className:"nm-bar-list-val",style:r.secondaryLabel?{display:"inline-flex",alignItems:"baseline",gap:"8px",flexWrap:"wrap",justifyContent:"flex-end"}:void 0},t("span",null,r.valueLabel??String(r.value)),r.secondaryLabel?t("span",{className:"nm-bar-list-secondary","data-bar-secondary":"true",style:{fontSize:"11px",fontWeight:400,color:"var(--nm-muted)"}},r.secondaryLabel):null)),t("svg",{viewBox:"0 0 100 6",width:"100%",height:6,preserveAspectRatio:"none","aria-hidden":"true"},t("rect",{x:0,y:0,width:100,height:6,rx:3,fill:"var(--nm-surface)"}),t("rect",{x:0,y:0,width:Number(l.toFixed(2)),height:6,rx:3,fill:d})))}))}let oi=0;function Ja(a){oi+=1;const e=String(a||"").replace(/[^a-zA-Z0-9_-]/g,"");return e?`nm-trend-grad-${e}-${oi}`:`nm-trend-grad-${oi}`}function gp(a){return a==="ok"?"var(--nm-ok)":a==="warn"?"var(--nm-warn)":a==="danger"?"var(--nm-danger)":a==="info"?"var(--nm-info)":"var(--ov-accent, var(--affordance-accent-prominent, var(--nm-primary, AccentColor)))"}function ni(a){const e=a.createElement;return function(t){var o,n;const r=typeof a.useId=="function"?a.useId():"",i=typeof a.useMemo=="function"?a.useMemo(()=>Ja(r),[]):Ja(r),[l,d]=a.useState(null),s=(t.points||[]).filter(j=>j&&typeof j.value=="number"&&Number.isFinite(j.value));if(s.length===0)return e("div",{className:"ov-chart-empty",...t.wrapperAttr||{}},t.emptyLabel||"Sem s\xE9rie temporal dispon\xEDvel para o per\xEDodo.");const c=Math.max(160,t.width??680),m=Math.max(80,t.height??160),p=6,u=6,g=18,y=18,v=c-p-u,f=m-g-y,x=t.accentColor||gp(t.tone),C=t.panelBgColor||"var(--ov-bg-panel, var(--nm-card-bg, var(--bg-panel, Canvas)))",h=t.gridColor||"var(--ov-border, var(--nm-border, var(--border-primary)))",N=t.mutedColor||"var(--ov-fg-ter, var(--nm-muted, var(--text-tertiary)))",b=t.borderStrongColor||"var(--ov-border-strong, var(--nm-border-strong, var(--border-prominent)))",w=t.surfaceInsetColor||"var(--ov-surface-inset, var(--nm-surface-inset, var(--surface-inset, Canvas)))",_=s.map(j=>j.value),A=typeof t.avgValue=="number"&&Number.isFinite(t.avgValue)&&t.avgValue>0?t.avgValue:null,$=Math.max(..._,A??0,.01),S=s.map((j,le)=>{const oe=s.length===1?p+v/2:p+le/(s.length-1)*v,ee=g+f-j.value/$*f;return{x:oe,y:ee,pt:j}}),L=S[S.length-1],R=!!(L!=null&&L.pt.isPartialToday&&S.length>=2),T=R?S.slice(0,-1):S,I=R?S[S.length-2]:null,F=R?L:null,k=T.map((j,le)=>`${le===0?"M":"L"}${j.x.toFixed(1)},${j.y.toFixed(1)}`).join(" "),B=T.length>0?T:S,E=(g+f).toFixed(1),Q=B.length>=2?`${B.map((j,le)=>`${le===0?"M":"L"}${j.x.toFixed(1)},${j.y.toFixed(1)}`).join(" ")} L${B[B.length-1].x.toFixed(1)},${E} L${B[0].x.toFixed(1)},${E} Z`:"",M=A!==null?g+f-A/$*f:null,P=l!==null&&l>=0&&l<S.length?l:null,H=P!==null?S[P]:null,ne=S.length-1,U=P!==null?P:ne,q=S[U],ie="var(--ov-fg, var(--nm-fg, var(--text-primary)))",D=j=>le=>{const oe=le?.key;oe==="ArrowLeft"?(typeof le?.preventDefault=="function"&&le.preventDefault(),d(Math.max(0,j-1))):oe==="ArrowRight"?(typeof le?.preventDefault=="function"&&le.preventDefault(),d(Math.min(S.length-1,j+1))):oe==="Home"?(typeof le?.preventDefault=="function"&&le.preventDefault(),d(0)):oe==="End"?(typeof le?.preventDefault=="function"&&le.preventDefault(),d(S.length-1)):oe==="Escape"&&(typeof le?.preventDefault=="function"&&le.preventDefault(),d(null))},Y=((o=s[0])==null?void 0:o.label)||"",te=s.length>=3&&((n=s[Math.floor(s.length/2)])==null?void 0:n.label)||"",de=L!=null&&L.pt.isPartialToday?"hoje, parcial":L?.pt.label||"",_e=s.length>1?v/(s.length-1):v;return e("div",{className:"ov-chart-wrap","data-active-index":P!==null?String(P):"",style:{position:"relative",display:"flex",flexDirection:"column",gap:t.fixedReadout?"10px":"0px",width:"100%",minWidth:0},onMouseLeave:()=>d(null),...t.wrapperAttr||{}},t.fixedReadout&&q&&e("div",{className:"nm-trend-sync-readout","data-sync-readout":"true","data-readout-mode":P!==null?"hover":"default","data-readout-index":String(U),role:"status","aria-live":"polite",style:{display:"flex",flexWrap:"wrap",alignItems:"center",justifyContent:"space-between",gap:"10px",minHeight:"38px",boxSizing:"border-box",padding:"8px 12px",borderRadius:"10px",background:w,border:`1px solid ${b}`,fontSize:"12px",lineHeight:"1.25",fontVariantNumeric:"tabular-nums"}},e("span",{"data-sync-readout-date":"true",style:{fontWeight:600,color:ie,minWidth:"136px",whiteSpace:"nowrap",fontVariantNumeric:"tabular-nums"}},q.pt.tooltipTitle||(q.pt.isPartialToday?`${q.pt.label} (hoje, parcial)`:q.pt.label)),e("div",{style:{display:"flex",flexWrap:"wrap",alignItems:"center",gap:"14px"}},e("span",{"data-sync-metric":t.readoutMetricId||"value",style:{display:"inline-flex",alignItems:"center",gap:"6px",color:ie,whiteSpace:"nowrap"}},e("span",{"aria-hidden":"true",style:{width:"8px",height:"8px",borderRadius:"999px",background:x,display:"inline-block",flexShrink:0}}),t.readoutMetricLabel?e("span",{style:{color:N}},t.readoutMetricLabel):null,e("strong",{"data-sync-metric-value":t.readoutMetricId||"value",style:{display:"inline-block",minWidth:"60px",textAlign:"right",fontWeight:600,fontVariantNumeric:"tabular-nums"}},q.pt.tooltipValue||String(q.pt.value))))),!t.fixedReadout&&H&&e("div",{className:"ov-chart-tooltip","data-chart-tooltip":"true",style:{position:"absolute",top:"6px",right:"8px",background:w,border:`1px solid ${b}`,borderRadius:"10px",padding:"6px 10px",fontSize:"12px",pointerEvents:"none",zIndex:2,fontVariantNumeric:"tabular-nums"}},e("div",{style:{fontWeight:600}},H.pt.tooltipTitle||(H.pt.isPartialToday?`${H.pt.label} (hoje, parcial)`:H.pt.label)),H.pt.tooltipValue&&e("div",null,H.pt.tooltipValue),H.pt.tooltipSub&&e("div",{style:{color:N,fontSize:"11px"}},H.pt.tooltipSub)),e("svg",{className:"ov-chart-svg",style:{width:"100%",height:"auto",display:"block",overflow:"visible"},viewBox:`0 0 ${c} ${m}`,role:"img","aria-label":t.ariaLabel||"Gr\xE1fico de tend\xEAncia"},e("defs",null,e("linearGradient",{id:i,x1:"0",y1:"0",x2:"0",y2:"1"},e("stop",{offset:"0%",stopOpacity:.22,style:{stopColor:x,stopOpacity:.22}}),e("stop",{offset:"100%",stopOpacity:0,style:{stopColor:x,stopOpacity:0}}))),e("line",{x1:p,y1:g+f,x2:c-u,y2:g+f,stroke:h,style:{strokeWidth:1}}),Q&&e("path",{d:Q,fill:`url(#${i})`}),M!==null&&e("g",{"data-avg-line":"true"},e("line",{x1:p,y1:M.toFixed(1),x2:c-u,y2:M.toFixed(1),stroke:N,style:{strokeWidth:1,strokeDasharray:"4 4",opacity:.75}}),t.avgLabel&&e("text",{x:(c-u-6).toFixed(1),y:Math.max(12,M-5).toFixed(1),textAnchor:"end",style:{textAnchor:"end",fontSize:"10.5px",fill:N}},t.avgLabel)),k&&e("path",{d:k,fill:"none",stroke:x,style:{strokeWidth:2,strokeLinecap:"round",strokeLinejoin:"round"}}),I&&F&&e("g",{"data-partial-today-segment":"true"},e("line",{x1:I.x.toFixed(1),y1:I.y.toFixed(1),x2:F.x.toFixed(1),y2:F.y.toFixed(1),stroke:x,style:{strokeWidth:2,strokeDasharray:"4 4",strokeLinecap:"round"}}),e("circle",{cx:F.x.toFixed(1),cy:F.y.toFixed(1),r:"4",fill:C,stroke:x,style:{strokeWidth:2}})),!R&&L&&e("circle",{cx:L.x.toFixed(1),cy:L.y.toFixed(1),r:"4",fill:C,stroke:x,style:{strokeWidth:2}}),H&&e("g",null,e("line",{x1:H.x.toFixed(1),y1:g,x2:H.x.toFixed(1),y2:g+f,stroke:b,style:{strokeWidth:1,strokeDasharray:"2 2"}}),e("circle",{cx:H.x.toFixed(1),cy:H.y.toFixed(1),r:"4.5",fill:x,stroke:C,style:{strokeWidth:2}})),S.map((j,le)=>e("rect",{key:j.pt.id||`${j.pt.label}-${le}`,"data-area-hit-index":String(le),x:Math.max(0,j.x-_e/2).toFixed(1),y:0,width:Math.max(10,_e).toFixed(1),height:m,fill:"transparent",style:{cursor:"crosshair"},onMouseEnter:()=>d(le),onFocus:()=>d(le),onKeyDown:D(le),tabIndex:0,"aria-label":j.pt.tooltipValue?`${j.pt.tooltipTitle||j.pt.label}: ${j.pt.tooltipValue}`:j.pt.label}))),e("div",{className:"ov-chart-axis",style:{display:"flex",alignItems:"center",justifyContent:"space-between",fontSize:"11px",color:N,marginTop:"4px",fontVariantNumeric:"tabular-nums"}},e("span",null,Y),te?e("span",null,te):null,e("span",{style:L!=null&&L.pt.isPartialToday?{color:"var(--ov-fg-sec, var(--nm-fg, inherit))",fontWeight:500}:void 0},de)))}}function Bl(a){if(a.accentColor)return a.accentColor;switch(a.tone){case"ok":return"var(--nm-ok)";case"warn":return"var(--nm-warn)";case"danger":return"var(--nm-danger)";case"info":return"var(--nm-info)";default:return"var(--ov-accent, var(--affordance-accent-prominent, var(--nm-primary, AccentColor)))"}}function fp(a){return a==="ok"?"var(--nm-ok)":a==="warn"?"var(--nm-warn)":"var(--ov-fg-ter, var(--nm-muted, var(--text-tertiary)))"}function jl(a){const e=a.createElement;return function(t){var o,n;const r=typeof a.useId=="function"?a.useId():"",i=(t.series||[]).filter(Boolean),l=(t.points||[]).filter(Boolean),d=typeof a.useMemo=="function"?a.useMemo(()=>{const M={};for(const P of i)M[P.id]=Ja(`${r}-${P.id}`);return M},[i.map(M=>M.id).join("|")]):(()=>{const M={};for(const P of i)M[P.id]=Ja(`${r}-${P.id}`);return M})(),[s,c]=a.useState(null),m=t.activeIndex!==void 0?t.activeIndex:s,p=M=>{t.onActiveIndexChange&&t.onActiveIndexChange(M),t.activeIndex===void 0&&c(M)};if(i.length===0||l.length===0)return e("div",{className:"ov-chart-empty","data-trend-multiples":"true","data-series-count":String(i.length),...t.wrapperAttr||{}},t.emptyLabel||"Sem s\xE9rie temporal dispon\xEDvel para o per\xEDodo.");const u=Math.max(160,t.width??680),g=Math.max(56,t.rowHeight??74),y=6,v=6,f=10,x=10,C=u-y-v,h=g-f-x,N="var(--ov-bg-panel, var(--nm-card-bg, var(--bg-panel, Canvas)))",b="var(--ov-border, var(--nm-border, var(--border-primary)))",w="var(--ov-fg-ter, var(--nm-muted, var(--text-tertiary)))",_="var(--ov-fg, var(--nm-fg, var(--text-primary)))",A="var(--ov-border-strong, var(--nm-border-strong, var(--border-prominent)))",$="var(--ov-surface-inset, var(--nm-surface-inset, var(--surface-inset, Canvas)))",S=m!==null&&m>=0&&m<l.length?m:null,L=l.length-1,R=S!==null?S:L,T=l[R],I=M=>P=>{const H=P?.key;H==="ArrowLeft"?(typeof P?.preventDefault=="function"&&P.preventDefault(),p(Math.max(0,M-1))):H==="ArrowRight"?(typeof P?.preventDefault=="function"&&P.preventDefault(),p(Math.min(l.length-1,M+1))):H==="Home"?(typeof P?.preventDefault=="function"&&P.preventDefault(),p(0)):H==="End"?(typeof P?.preventDefault=="function"&&P.preventDefault(),p(l.length-1)):H==="Escape"&&(typeof P?.preventDefault=="function"&&P.preventDefault(),p(null))},F=((o=l[0])==null?void 0:o.label)||"",k=l.length>=3&&((n=l[Math.floor(l.length/2)])==null?void 0:n.label)||"",B=l[l.length-1],E=B!=null&&B.isPartialToday?"hoje, parcial":B?.label||"",Q=l.length>1?C/(l.length-1):C;return e("div",{className:"nm-trend-multiples","data-trend-multiples":"true","data-series-count":String(i.length),"data-active-index":S!==null?String(S):"",role:"group","aria-label":t.ariaLabel||"Tend\xEAncia em pequenos m\xFAltiplos sincronizados",style:{display:"flex",flexDirection:"column",gap:"10px",width:"100%",minWidth:0},onMouseLeave:()=>p(null),...t.wrapperAttr||{}},e("div",{className:"nm-trend-sync-readout","data-sync-readout":"true","data-readout-mode":S!==null?"hover":"default","data-readout-index":String(R),role:"status","aria-live":"polite",style:{display:"flex",flexWrap:"wrap",alignItems:"center",justifyContent:"space-between",gap:"10px",minHeight:"38px",boxSizing:"border-box",padding:"8px 12px",borderRadius:"10px",background:$,border:`1px solid ${A}`,fontSize:"12px",lineHeight:"1.25",fontVariantNumeric:"tabular-nums"}},e("span",{"data-sync-readout-date":"true",style:{fontWeight:600,color:_,minWidth:"136px",whiteSpace:"nowrap",fontVariantNumeric:"tabular-nums"}},T.tooltipTitle||(T.isPartialToday?`${T.label} (hoje, parcial)`:T.label)),e("div",{style:{display:"flex",flexWrap:"wrap",alignItems:"center",gap:"14px"}},i.map(M=>{var P,H;const ne=Number(((P=T.values)==null?void 0:P[M.id])??0),U=((H=T.formattedValues)==null?void 0:H[M.id])??M.formatValue(Number.isFinite(ne)?ne:0),q=Bl(M);return e("span",{key:M.id,"data-sync-metric":M.id,style:{display:"inline-flex",alignItems:"center",gap:"6px",color:_,whiteSpace:"nowrap"}},e("span",{"aria-hidden":"true",style:{width:"8px",height:"8px",borderRadius:"999px",background:q,display:"inline-block",flexShrink:0}}),e("span",{style:{color:w}},M.label),e("strong",{"data-sync-metric-value":M.id,style:{display:"inline-block",minWidth:"60px",textAlign:"right",fontWeight:600,fontVariantNumeric:"tabular-nums"}},U))}))),i.map((M,P)=>{const H=Bl(M),ne=d[M.id]||Ja(M.id),U=l.map(ke=>{var xe;const Fe=Number(((xe=ke.values)==null?void 0:xe[M.id])??0);return Number.isFinite(Fe)?Math.max(0,Fe):0}),q=Math.max(...U,.01),ie=l.map((ke,xe)=>{const Fe=l.length===1?y+C/2:y+xe/(l.length-1)*C,We=f+h-U[xe]/q*h;return{x:Fe,y:We,value:U[xe],pt:ke}}),D=ie[ie.length-1],Y=!!(D!=null&&D.pt.isPartialToday&&ie.length>=2),te=Y?ie.slice(0,-1):ie,de=Y?ie[ie.length-2]:null,_e=Y?D:null,j=te.map((ke,xe)=>`${xe===0?"M":"L"}${ke.x.toFixed(1)},${ke.y.toFixed(1)}`).join(" "),le=te.length>0?te:ie,oe=(f+h).toFixed(1),ee=le.length>=2?`${le.map((ke,xe)=>`${xe===0?"M":"L"}${ke.x.toFixed(1)},${ke.y.toFixed(1)}`).join(" ")} L${le[le.length-1].x.toFixed(1)},${oe} L${le[0].x.toFixed(1)},${oe} Z`:"",ue=m!==null&&ie[m]?ie[m]:null;return e("div",{key:M.id,className:"nm-trend-multiple-row","data-multiple-series":M.id,style:{display:"flex",flexDirection:"column",gap:"4px",paddingTop:P>0?"8px":"0px",borderTop:P>0?`1px solid ${b}`:"none",minWidth:0}},e("div",{className:"nm-trend-multiple-head",style:{display:"flex",alignItems:"baseline",justifyContent:"space-between",flexWrap:"wrap",gap:"8px",fontVariantNumeric:"tabular-nums"}},e("div",{style:{display:"inline-flex",alignItems:"center",gap:"7px"}},e("span",{"aria-hidden":"true",style:{width:"8px",height:"8px",borderRadius:"999px",background:H,display:"inline-block"}}),e("span",{style:{fontSize:"12.5px",fontWeight:600,color:_}},M.label)),e("div",{style:{display:"inline-flex",alignItems:"baseline",gap:"10px"}},e("span",{"data-multiple-total":M.id,style:{fontSize:"14px",fontWeight:600,color:_}},M.totalLabel),M.deltaLabel&&e("span",{"data-multiple-delta":M.id,style:{fontSize:"11.5px",fontWeight:500,color:fp(M.deltaTone)}},M.deltaLabel))),e("svg",{className:"nm-trend-multiple-svg",style:{width:"100%",height:"auto",display:"block",overflow:"visible"},viewBox:`0 0 ${u} ${g}`,role:"img","aria-label":`${M.label}: ${M.totalLabel}`},e("defs",null,e("linearGradient",{id:ne,x1:"0",y1:"0",x2:"0",y2:"1"},e("stop",{offset:"0%",stopOpacity:.22,style:{stopColor:H,stopOpacity:.22}}),e("stop",{offset:"100%",stopOpacity:0,style:{stopColor:H,stopOpacity:0}}))),e("line",{x1:y,y1:f+h,x2:u-v,y2:f+h,stroke:b,style:{strokeWidth:1}}),ee&&e("path",{d:ee,fill:`url(#${ne})`}),j&&e("path",{d:j,fill:"none",stroke:H,style:{strokeWidth:2,strokeLinecap:"round",strokeLinejoin:"round"}}),de&&_e&&e("g",{"data-partial-today-segment":"true"},e("line",{x1:de.x.toFixed(1),y1:de.y.toFixed(1),x2:_e.x.toFixed(1),y2:_e.y.toFixed(1),stroke:H,style:{strokeWidth:2,strokeDasharray:"4 4",strokeLinecap:"round"}}),e("circle",{cx:_e.x.toFixed(1),cy:_e.y.toFixed(1),r:"3.5",fill:N,stroke:H,style:{strokeWidth:2}})),!Y&&D&&e("circle",{cx:D.x.toFixed(1),cy:D.y.toFixed(1),r:"3.5",fill:N,stroke:H,style:{strokeWidth:2}}),ue&&e("g",{"data-sync-cursor":"true"},e("line",{x1:ue.x.toFixed(1),y1:f,x2:ue.x.toFixed(1),y2:f+h,stroke:A,style:{strokeWidth:1,strokeDasharray:"2 2"}}),e("circle",{cx:ue.x.toFixed(1),cy:ue.y.toFixed(1),r:"4",fill:H,stroke:N,style:{strokeWidth:2}})),ie.map((ke,xe)=>{var Fe;return e("rect",{key:`${M.id}-${ke.pt.id}-${xe}`,"data-multiple-hit-index":String(xe),x:Math.max(0,ke.x-Q/2).toFixed(1),y:0,width:Math.max(10,Q).toFixed(1),height:g,fill:"transparent",style:{cursor:"crosshair"},onMouseEnter:()=>p(xe),onFocus:()=>p(xe),onKeyDown:I(xe),tabIndex:P===0?0:-1,"aria-label":`${M.label} em ${ke.pt.tooltipTitle||ke.pt.label}: ${((Fe=ke.pt.formattedValues)==null?void 0:Fe[M.id])??M.formatValue(ke.value)}`})})))}),e("div",{className:"ov-chart-axis","data-shared-time-axis":"true",style:{display:"flex",alignItems:"center",justifyContent:"space-between",fontSize:"11px",color:w,marginTop:"2px",fontVariantNumeric:"tabular-nums"}},e("span",null,F),k?e("span",null,k):null,e("span",{style:B!=null&&B.isPartialToday?{color:"var(--ov-fg-sec, var(--nm-fg, inherit))",fontWeight:500}:void 0},E)))}}function _n(a,e){const t=a.createElement,o=e.status?"ui-card nm-kpi-tile nm-status-border":"ui-card nm-kpi-tile";return t("div",{className:o,"data-status":e.status},t("div",{className:"nm-kpi-head"},t("span",{className:"nm-kpi-label"},e.label),e.delta&&t("span",{className:"nm-kpi-delta","data-tone":e.deltaTone??"neutral"},e.delta)),t("div",{className:"nm-kpi-val-row"},t("div",{className:"nm-kpi-val"},e.value),e.sparkline?Rl(a,e.sparkline):null),e.subtitle?t("div",{className:"nm-kpi-sub"},e.subtitle):null,e.dataAge?Wr(a,{...e.dataAge,hostUI:e.hostUI}):null)}function Tt(a,e){var t;const o=a.createElement,n=(t=e.hostUI)==null?void 0:t.EmptyState;if(typeof n=="function")return o(n,{icon:e.icon,title:e.title,description:e.description,action:e.action,level:e.level??3});const r=e.level===4?"h4":"h3";return o("div",{className:"nm-empty-state",role:"status"},e.icon?o("div",{className:"nm-empty-icon","aria-hidden":"true"},e.icon):null,o(r,{className:"nm-empty-title"},e.title),e.description?o("p",{className:"nm-empty-desc"},e.description):null,e.action?o("div",null,e.action):null)}function va(a,e={}){const t=a.createElement,o=Math.max(1,Math.floor(e.count??1)),n=e.width??"100%",r=e.height??14,i=e.radius??8,l=d=>t("span",{key:d,className:"nm-skeleton","aria-hidden":"true",style:{width:typeof n=="number"?`${n}px`:n,height:typeof r=="number"?`${r}px`:r,borderRadius:typeof i=="number"?`${i}px`:i}});return o===1?t("span",{className:"nm-skeleton",role:"status","aria-label":e.ariaLabel??"Carregando",style:{width:typeof n=="number"?`${n}px`:n,height:typeof r=="number"?`${r}px`:r,borderRadius:typeof i=="number"?`${i}px`:i}}):t("div",{role:"status","aria-label":e.ariaLabel??"Carregando",style:{display:"flex",flexDirection:"column",gap:`${e.gap??8}px`,width:"100%"}},Array.from({length:o},(d,s)=>l(s)))}const vp="nexusmind_dev_showcase";function Kl(a){var e,t,o,n;const r=a??(typeof window<"u"?window:null);if(!r)return!1;try{const i=String(((e=r.location)==null?void 0:e.search)||""),l=String(((t=r.location)==null?void 0:t.hash)||"");if(/(?:^|[?&])dev(?:=1|=true|&|$)/i.test(i)||/(?:[?&]|#.*(?:[?&]|\/))dev(?:=1|=true|&|$)/i.test(l))return!0}catch{}try{if(((n=(o=r.localStorage)==null?void 0:o.getItem)==null?void 0:n.call(o,vp))==="1")return!0}catch{}return!1}const hp=Object.freeze([180,210,195,160,172,154,148]),yp=Object.freeze([{label:"Ex. T-5",value:42},{label:"Ex. T-4",value:58},{label:"Ex. T-3",value:51},{label:"Ex. T-2",value:74},{label:"Ex. T-1",value:68},{label:"Ex. T0",value:82}]),bp=Object.freeze([{id:"ex-1",label:"Modelo Exemplo A (ilustrativo)",value:86,valueLabel:"86% (exemplo)",tone:"ok"},{id:"ex-2",label:"Modelo Exemplo B (ilustrativo)",value:64,valueLabel:"64% (exemplo)",tone:"accent"},{id:"ex-3",label:"Modelo Exemplo C (ilustrativo)",value:38,valueLabel:"38% (exemplo)",tone:"warn"}]);function Wl(a){const e=a.createElement;return function(t){const[o,n]=a.useState("live"),[r,i]=a.useState("ok"),[l,d]=a.useState(!1),s=t.nowMs??Date.now(),c=o==="live"?12e3:o==="stale"?9*6e4:45*6e4,m=s-c,p=qc(t.hostUI??null);return e("div",{className:"nm-shell-body","data-dev-showcase":"true"},e("div",{className:"nm-showcase-banner",role:"note"},e("div",null,e("strong",null,"Vitrine Dev (Design System Nativo Buzz 1.0.14) \u2014 "),e("span",null,"Todos os valores abaixo s\xE3o dados de exemplo ilustrativos para valida\xE7\xE3o visual; nenhuma m\xE9trica real de conta ou gateway \xE9 exibida aqui.")),e("div",{style:{display:"flex",gap:"6px",flexWrap:"wrap",alignItems:"center"}},["live","stale","error"].map(u=>e("button",{key:u,type:"button",className:"nm-btn","data-variant":o===u?"primary":void 0,onClick:()=>n(u)},`DataAge: ${u}`)),e("button",{type:"button",className:"nm-btn","data-variant":l?"soft":void 0,onClick:()=>d(u=>!u)},l?"Mostrar conte\xFAdo":"Simular Skeleton"))),l?e("div",{className:"nm-kpi-grid"},[0,1,2].map(u=>e("div",{key:u,className:"ui-card-pad"},va(a,{count:3,height:14,gap:10})))):e("div",{className:"nm-kpi-grid"},_n(a,{label:"EXEMPLO \xB7 LAT\xCANCIA P50",value:"148 ms",delta:"-12% (ex.)",deltaTone:"ok",subtitle:"Dado ilustrativo de demonstra\xE7\xE3o",sparkline:{values:hp,tone:"ok",ariaLabel:"Sparkline de exemplo"},dataAge:{source:"exemplo",updatedAt:m,state:o,nowMs:s},status:"ok",hostUI:t.hostUI}),_n(a,{label:"EXEMPLO \xB7 TAXA DE SUCESSO",value:"98.4%",delta:"est\xE1vel (ex.)",deltaTone:"info",subtitle:"Dado ilustrativo de demonstra\xE7\xE3o",sparkline:{values:[96,97,98,97.5,98.4],tone:"info",ariaLabel:"Sparkline de exemplo"},dataAge:{source:"exemplo",updatedAt:m,state:o,nowMs:s},status:"degraded",hostUI:t.hostUI}),_n(a,{label:"EXEMPLO \xB7 CUSTO ESTIMADO",value:"$0.0042",delta:"amostra",deltaTone:"warn",subtitle:"Dado ilustrativo de demonstra\xE7\xE3o",sparkline:{values:[50,48,45,44,42],tone:"accent",ariaLabel:"Sparkline de exemplo"},dataAge:{source:"exemplo",updatedAt:m,state:o,nowMs:s},status:"failover",hostUI:t.hostUI})),e("div",{className:"nm-showcase-grid"},Dl(a,{status:r,pulse:r==="failover",padding:"14px 16px",ariaLabel:"Exemplo StatusBorder",children:e("div",{style:{display:"flex",flexDirection:"column",gap:"10px"}},e("div",{style:{display:"flex",alignItems:"center",justifyContent:"space-between",gap:"8px",flexWrap:"wrap"}},e("span",{className:"nm-kpi-label"},`EXEMPLO \xB7 STATUSBORDER (${r})`),e("div",{style:{display:"flex",gap:"4px",flexWrap:"wrap"}},["ok","degraded","failover","idle"].map(u=>e("button",{key:u,type:"button",className:"nm-seg-btn","data-active":r===u?"true":"false",onClick:()=>i(u)},u)))),e("div",{style:{display:"flex",gap:"6px",flexWrap:"wrap"}},Xa(a,{kind:"latency",label:"Lat\xEAncia (ex.)",value:"148ms",tone:"ok"}),Xa(a,{kind:"success",label:"Sucesso (ex.)",value:"98.4%",tone:"info"}),Xa(a,{kind:"cost",label:"Custo (ex.)",value:"$0.004",tone:"warn"}),Xa(a,{kind:"custom",label:"Fallback (ex.)",value:"1 hop",tone:"danger"})),Wr(a,{source:"vitrine-exemplo",updatedAt:m,state:o,nowMs:s,hostUI:t.hostUI}))}),e("div",{className:"ui-card-pad",style:{display:"flex",flexDirection:"column",gap:"10px"}},e("span",{className:"nm-kpi-label"},"EXEMPLO \xB7 AREACHART (SVG PURO)"),ql(a,{points:yp,tone:"accent",formatValue:u=>`${u} (ex.)`,ariaLabel:"Gr\xE1fico de \xE1rea de exemplo"})),e("div",{className:"ui-card-pad",style:{display:"flex",flexDirection:"column",gap:"10px"}},e("span",{className:"nm-kpi-label"},"EXEMPLO \xB7 BARLIST (SVG PURO)"),wn(a,{items:bp,maxValue:100,ariaLabel:"Lista de barras de exemplo"}))),e("div",{className:"nm-showcase-grid"},Tt(a,{title:"Exemplo de EmptyState",description:"Quando ctx.ui.EmptyState existir no host, delega automaticamente; sen\xE3o usa este fallback nativo.",action:e("button",{type:"button",className:"nm-btn","data-variant":"soft",onClick:()=>i("ok")},"A\xE7\xE3o de exemplo"),hostUI:t.hostUI}),e("div",{className:"ui-card-pad",style:{display:"flex",flexDirection:"column",gap:"8px",fontSize:"12px"}},e("span",{className:"nm-kpi-label"},"AUDITORIA RUNTIME \xB7 CTX.UI"),e("div",{className:"nm-kpi-sub"},`Pacote @buzz/author: ${Gr.packageVersion} \xB7 ctx.ui em runtime: ${p.length>0?p.join(", "):"ausente (usando fallback nativo)"}`),e("div",{className:"nm-kpi-sub"},`Design System no pacote (${Gr.existsInBuzzAuthorDesignSystem.length}): PanelHeader, Tabs, EmptyState, Button, InlineChip, Tooltip...`))))}}const Gl=150,ri=25,Vl=Object.freeze([25,50,100]);function Hl(a,e,t){const o=Number.isFinite(a)?Math.max(0,Math.floor(a)):0,n=Number.isFinite(t)&&t>0?Math.floor(t):ri,r=Math.max(1,Math.ceil(o/n)),i=Number.isFinite(e)?Math.floor(e):1,l=Math.min(r,Math.max(1,i)),d=o===0?0:(l-1)*n,s=o===0?0:Math.min(o,d+n),c=o===0?0:d+1,m=s,p=o===0?"Mostrando 0 de 0":`Mostrando ${c}\u2013${m} de ${o}`;return{page:l,pageSize:n,totalItems:o,totalPages:r,startIndex:d,endIndex:s,startDisplay:c,endDisplay:m,summaryText:p}}function Ql(a,e){if(e<=7){const r=[];for(let i=1;i<=e;i++)r.push(i);return r}const t=[1],o=Math.max(2,a-1),n=Math.min(e-1,a+1);o>2&&t.push("ellipsis");for(let r=o;r<=n;r++)t.push(r);return n<e-1&&t.push("ellipsis"),t.push(e),t}function Xl(a,e,t,o){try{const n=o??(typeof localStorage<"u"?localStorage:null);if(!n)return{...e};const r=n.getItem(a);if(!r)return{...e};const i=JSON.parse(r);return!i||typeof i!="object"?{...e}:t(i,e)}catch{return{...e}}}function Jl(a,e,t){try{const o=t??(typeof localStorage<"u"?localStorage:null);if(!o)return;o.setItem(a,JSON.stringify(e))}catch{}}const Yl=`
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
`;function Zl(a,e){const t=a.createElement,o=new Set(e.selectedProviders||[]),n=e.itemNoun||"modelos",r=`${e.matchedCount} de ${e.totalCount} ${n}`,i=Array.isArray(e.facets)&&e.facets.length>0,l=Array.isArray(e.providerChips)&&e.providerChips.length>0,d=Array.isArray(e.groupTabs)&&e.groupTabs.length>0;return t("div",{className:"nm-filterbar","data-filterbar":e.dataFilterBarId||"true"},t("div",{className:"nm-filterbar-row","data-filterbar-row":"true"},t("input",{type:"search",className:"nm-filterbar-search",placeholder:e.searchPlaceholder||"Buscar modelo ou ID","aria-label":e.searchAriaLabel||"Buscar modelo","data-filter-search":"true",value:e.searchValue,onChange:s=>{var c;return e.onSearchChange(String(((c=s?.target)==null?void 0:c.value)??""))}}),(i||d)&&e.onToggleFiltersOpen&&t("button",{type:"button",className:"nm-filterbar-btn","aria-expanded":e.filtersOpen?"true":"false","data-filter-toggle-panel":"true",onClick:e.onToggleFiltersOpen},t("span",null,"Filtros"),typeof e.activeFacetCount=="number"&&e.activeFacetCount>0?t("span",{className:"nm-filterbar-badge","data-active-facets":String(e.activeFacetCount)},String(e.activeFacetCount)):null,t("span",{"aria-hidden":"true"},e.filtersOpen?"\u25B4":"\u25BE")),Array.isArray(e.sortOptions)&&e.sortOptions.length>0&&e.onSortChange&&t("label",{className:"nm-filterbar-select-wrap","data-filter-sort-wrap":"true"},t("span",{className:"nm-filterbar-select-label"},"Ordenar"),t("select",{className:"nm-filterbar-select","aria-label":"Ordenar por","data-filter-sort":"true",value:e.sortValue||e.sortOptions[0].value,onChange:s=>{var c,m;return(m=e.onSortChange)==null?void 0:m.call(e,String(((c=s?.target)==null?void 0:c.value)??""))}},e.sortOptions.map(s=>t("option",{key:s.value,value:s.value,disabled:!!s.disabled},s.label)))),t("span",{className:"nm-filterbar-summary","data-filter-summary":"true","aria-live":"polite"},r),e.hasActiveFilters&&t("button",{type:"button",className:"nm-filterbar-clear","data-filter-clear":"true",onClick:e.onClearFilters},"Limpar filtros"),e.trailingActions||null),l&&t("div",{className:"nm-filterbar-strip",role:"group","aria-label":"Provedor","data-filter-providers":"true"},t("span",{className:"nm-filterbar-strip-label","data-filter-providers-label":"true"},"Provedor"),e.providerChips.map(s=>{const c=o.has(s.value);return t("button",{key:s.value,type:"button",className:"nm-filterbar-chip","aria-pressed":c?"true":"false","data-provider-chip":s.value,disabled:!!s.disabled,title:s.title||s.label,onClick:()=>{var m;s.disabled||(m=e.onToggleProvider)==null||m.call(e,s.value)}},s.brand?st(a,{brand:s.brand,hostIcons:e.hostIcons,size:14}):null,t("span",null,s.label),t("span",{className:"nm-filterbar-chip-count"},String(s.count)))})),(d||i)&&t("div",{className:"nm-filterbar-facets",hidden:!e.filtersOpen,"data-filter-facets-panel":e.filtersOpen?"open":"closed"},d&&t("div",{className:"nm-filterbar-facets-row","data-filter-group-row":"true"},t("span",{className:"nm-filterbar-strip-label","data-filter-group-label":"true"},"Grupo da conta"),t("div",{className:"nm-models-seg-scroll"},t("div",{className:"nm-models-seg",role:"group","aria-label":"Grupo da conta","data-models-group-tabs":"true"},e.groupTabs.map(s=>{const c=e.selectedGroup===s.value;return t("button",{key:s.value,type:"button",className:"nm-models-seg-btn","aria-pressed":c?"true":"false","data-group-tab":s.value,disabled:!!s.disabled,title:s.title||s.label,onClick:()=>{var m;s.disabled||(m=e.onSelectGroup)==null||m.call(e,s.value)}},s.brand?st(a,{brand:s.brand,hostIcons:e.hostIcons,size:15}):null,t("span",null,s.label),t("span",{className:"nm-models-seg-count"},String(s.count)))})))),i&&e.filtersOpen&&t("div",{className:"nm-filterbar-facets-group","data-filter-selects":"true"},e.facets.map(s=>{const c=s.value!==s.defaultValue;return t("label",{key:s.id,className:"nm-filterbar-select-wrap","data-filter-facet":s.id,"data-active":c?"true":"false"},t("span",{className:"nm-filterbar-select-label"},s.label),t("select",{className:"nm-filterbar-select","aria-label":s.ariaLabel||s.label,"data-filter-select":s.id,value:s.value,onChange:m=>{var p;return s.onChange(String(((p=m?.target)==null?void 0:p.value)??""))}},s.options.map(m=>t("option",{key:m.value,value:m.value,disabled:!!m.disabled},typeof m.count=="number"?`${m.label} (${m.count})`:m.label))))}))))}function ed(a,e){const t=a.createElement,{pagination:o}=e;if(o.totalItems===0)return null;const n=Ql(o.page,o.totalPages),r=e.pageSizeOptions||Vl;return t("div",{className:"nm-pagination","data-pagination-bar":"true",role:"navigation","aria-label":"Pagina\xE7\xE3o da lista"},t("span",{"data-pagination-summary":"true"},o.summaryText),t("div",{className:"nm-pagination-controls"},t("label",{className:"nm-filterbar-select-wrap","data-pagination-size-wrap":"true"},t("span",{className:"nm-filterbar-select-label"},"Por p\xE1gina"),t("select",{className:"nm-filterbar-select","aria-label":"Itens por p\xE1gina","data-pagination-size":"true",value:String(o.pageSize),onChange:i=>{var l;const d=Number((l=i?.target)==null?void 0:l.value);(d===25||d===50||d===100)&&e.onPageSizeChange(d)}},r.map(i=>t("option",{key:String(i),value:String(i)},String(i))))),t("button",{type:"button",className:"nm-pagination-btn","data-pagination-prev":"true",disabled:o.page<=1,"aria-label":"P\xE1gina anterior",onClick:()=>e.onPageChange(Math.max(1,o.page-1))},"Anterior"),n.map((i,l)=>i==="ellipsis"?t("span",{key:`el-${l}`,className:"nm-pagination-ellipsis","aria-hidden":"true"},"\u2026"):t("button",{key:`p-${i}`,type:"button",className:"nm-pagination-btn","data-pagination-page":String(i),"aria-current":i===o.page?"page":void 0,onClick:()=>e.onPageChange(i)},String(i))),t("button",{type:"button",className:"nm-pagination-btn","data-pagination-next":"true",disabled:o.page>=o.totalPages,"aria-label":"Pr\xF3xima p\xE1gina",onClick:()=>e.onPageChange(Math.min(o.totalPages,o.page+1))},"Pr\xF3xima")))}const xp=`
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
`;function kp(a){const e=Date.parse(a)-Date.now();if(!Number.isFinite(e)||e<=0)return"expirando";const t=Math.ceil(e/6e4);return t>=60?`${Math.floor(t/60)}h ${t%60}m`:`${t}m`}function td(a){try{return new Date(a).toLocaleTimeString("pt-BR",{hour:"2-digit",minute:"2-digit",second:"2-digit"})}catch{return a}}function ii(a){const e=String(a||"").trim();if(!e)return!1;const t=e.toLowerCase();return t!=="padr\xE3o"&&t!=="padrao"&&t!=="default"&&t!=="none"&&t!=="null"}function ha(a){return String(a||"").trim().toLowerCase()}function Sn(a){const e=new Set,t=[];for(const o of a){if(!ii(o))continue;const n=o.trim(),r=n.toLowerCase();e.has(r)||(e.add(r),t.push(n))}return t}function ad(a,e){const t=a.react,o=t.createElement;return function({models:n,disabledModels:r,vipPolicy:i,onUpdateVipPolicy:l,autopilotCfg:d,onUpdateAutopilotCfg:s,quarantines:c,onRefreshQuarantines:m,qualityBench:p,onUpdateQualityBench:u,failoverLog:g,onRefreshFailoverLog:y,rankingSnapshot:v,onNotify:f,hostUI:x}){const[C,h]=t.useState(!1),[N,b]=t.useState(null),[w,_]=t.useState(""),[A,$]=t.useState(null),[S,L]=t.useState("all"),[R,T]=t.useState(null),[I,F]=t.useState(null),[k,B]=t.useState(()=>(i.vipFallbackChain||[]).join(", ")),[E,Q]=t.useState(()=>(i.vipFallbackChain||[]).join(", ")),[M,P]=t.useState(null),H=t.useCallback(async()=>{const O=await Vi(a);if(!O)return;F(O);const ge=O["tier/vip-iris"].map(he=>he.model),ve=O["tier/diretoria"].map(he=>he.model);ge.length>0&&B(ge.join(", ")),ve.length>0&&Q(ve.join(", "))},[]);t.useEffect(()=>{H()},[H]);const ne=t.useMemo(()=>{var O,ge;try{const ve=((ge=(O=a?.agents)==null?void 0:O.snapshot)==null?void 0:ge.call(O))||{},he=new Set,Ge=[];for(const be of[ve.running,ve.agents])if(Array.isArray(be))for(const Ee of be)!(Ee!=null&&Ee.key)||he.has(Ee.key)||(he.add(Ee.key),Ge.push(Ee));return Ge.sort((be,Ee)=>String(be.name||be.key).localeCompare(String(Ee.name||Ee.key)))}catch{return[]}},[g.length,R]),U=ne.filter(O=>la(O.name||O.key,i)),q=ne.filter(O=>!la(O.name||O.key,i)),ie=t.useMemo(()=>{var O,ge;const ve=new Map;for(const he of n||[]){const Ge=String(he?.id||"").trim(),be=he?.primaryGroup||(Array.isArray(he?.groups)?he.groups[0]:void 0);Ge&&be&&e[be]&&ve.set(Ge.toLowerCase(),be)}for(const he of ne){const Ge=String(((O=he?.config)==null?void 0:O.model)||"").trim(),be=String(((ge=he?.config)==null?void 0:ge.provider)||"").trim();ii(Ge)&&be&&e[be]&&!ve.has(Ge.toLowerCase())&&ve.set(Ge.toLowerCase(),be)}return ve},[n,ne]),D=O=>{if(tn(O))return{id:"nexusmind_router",platformKey:"router",groupName:"Roteador Local",displayName:"NexusMind Local Router (4199)",defaultKey:"local-router",defaultModel:O,defaultCtx:131072,defaultOut:8192};const ge=ie.get(O.toLowerCase());return ge&&e[ge]?e[ge]:(O.includes("/")||O.toLowerCase().includes(":free"))&&e.nexusmind_openai?e.nexusmind_openai:Mt(O,e)},Y=t.useMemo(()=>Sn(U.map(O=>{var ge;return String(((ge=O?.config)==null?void 0:ge.model)||"")})),[U]),te=t.useMemo(()=>Sn(ne.map(O=>{var ge;return String(((ge=O?.config)==null?void 0:ge.model)||"")})),[ne]),de=t.useMemo(()=>{const O=(I?.["tier/vip-iris"]||[]).map(he=>he.model),ge=(I?.["tier/diretoria"]||[]).map(he=>he.model),ve=[...O,...ge];return Sn([...Y,...ve.length>0?ve:i.vipFallbackChain||[],...i.vipModels||[]])},[Y,I,i.vipModels,i.vipFallbackChain]),_e=t.useMemo(()=>new Set(de.map(ha)),[de]),j=t.useMemo(()=>new Set(te.map(ha)),[te]),le=O=>{if(!ii(O))return null;const ge=p[O.trim()];if(ge)return ge;const ve=O.trim().toLowerCase(),he=String(O.split("/").pop()||O).trim().toLowerCase();for(const[Ge,be]of Object.entries(p||{})){const Ee=Ge.toLowerCase();if(Ee===ve||Ee===he||String(Ge.split("/").pop()||Ge).toLowerCase()===he)return be}return null},oe=Object.values(c||{}),ee=Object.values(p||{}).sort((O,ge)=>O.online!==ge.online?O.online?-1:1:O.toolCallOk!==ge.toolCallOk?O.toolCallOk?-1:1:ge.qualityScore-O.qualityScore),ue=ee.filter(O=>O.online&&O.toolCallOk).length,ke=ee.filter(O=>!O.online||!O.toolCallOk).length,xe=ee.filter(O=>_e.has(ha(O.model))).length,Fe=ee.filter(O=>j.has(ha(O.model))).length,We=t.useMemo(()=>ee.filter(O=>S==="vip"?_e.has(ha(O.model)):S==="in_use"?j.has(ha(O.model)):S==="ok"?O.online&&O.toolCallOk:S==="issues"?!O.online||!O.toolCallOk:!0),[ee,S,_e,j]),Pe=async O=>{h(!0),b(O);try{let ge=[],ve="";if(O==="vip_all")ge=de,ve="VIPs (agentes VIP + marcados + cadeia)";else if(O==="in_use")ge=te,ve="modelos em uso nos agentes";else{const Ve=(v?.models||[]).filter(X=>X.accessMode==="auto"&&!X.isDisabled).slice(0,8).map(X=>X.model);ge=Ve.length>0?Ve:Object.values(e).filter(X=>X.id!=="nexusmind_anthropic").map(X=>X.defaultModel),ve="Pool Auto (Top 8)"}if(ge.length===0){f({type:"info",text:`Nenhum modelo encontrado para testar em ${ve}.`});return}const he=ge.map(Ve=>({model:Ve,group:D(Ve)}));L(O==="vip_all"?"vip":O==="in_use"?"in_use":"all"),_(`Testando 0/${he.length} (${ve})...`);const Ge=await yo(a,he,(Ve,X,K)=>{_(`${Ve}/${X} \u2014 ${K.model} (${K.online?K.toolCallOk?`TC OK (${K.qualityScore})`:`Sem TC (${K.qualityScore})`:K.errorKind})`)});u(Ge),await Zn(a,Ge);const be=ge.map(Ve=>Ge[Ve]).filter(Boolean),Ee=be.filter(Ve=>Ve.online&&Ve.toolCallOk).length,Ze=be.filter(Ve=>!Ve.online||!Ve.toolCallOk).length;f({type:Ze>0?"info":"success",text:`Bench ${ve}: ${Ee}/${be.length} OK em Tool-Calling${Ze>0?`, ${Ze} com falha`:""}. Ranking e OrgFy sincronizados.`})}finally{h(!1),b(null),_("")}},G=async O=>{$(O);try{const ge=D(O),ve=await tr(a,O,ge),he={...p||{},[O]:ve};await er(a,he),await Zn(a,he),u(he),f({type:ve.online&&ve.toolCallOk?"success":"error",text:ve.online&&ve.toolCallOk?`${O}: OK (Tool-Calling, ${ve.latencyMs} ms, ${ve.qualityScore}/100).`:`${O}: ${ve.errorMsg||ve.errorKind} (${ve.qualityScore}/100).`})}finally{$(null)}},fe=async()=>{await er(a,{}),u({}),f({type:"info",text:"Hist\xF3rico do benchmark limpo."})},Te=async O=>{T(O.key);try{const ge=await Lo(a,e,{agentKeyOrName:O.key,errorText:"Failover manual acionado no Cockpit NexusMind",trigger:"manual",rankingSnapshot:v,vipPolicy:i,qualityBench:p,disabledModels:r,wakeAfter:d.wakeOnFailover,notify:d.notifyOnFailover});m(),y(),f({type:ge.applied?"success":"error",text:ge.applied?`${ge.agentName}: ${ge.fromModel||"anterior"} \u2192 ${ge.toModel}`:ge.note||`N\xE3o foi poss\xEDvel trocar ${ge.agentName}.`})}finally{T(null)}},Ye=async(O,ge)=>{const ve=Wi(ge,he=>D(he).id);if(ve.length===0){f({type:"error",text:`Informe ao menos 1 modelo para ${O}.`});return}P(O);try{const he=await Hi(a,O,ve);if(!he.ok){f({type:"error",text:he.message});return}const Ge={"tier/vip-iris":O==="tier/vip-iris"?ve:I?.["tier/vip-iris"]||[],"tier/diretoria":O==="tier/diretoria"?ve:I?.["tier/diretoria"]||[],manualTierGroups:Array.from(new Set([...I?.manualTierGroups||[],he.groupKey])),updatedAt:new Date().toISOString()};F(Ge);const be=Sn([...Ge["tier/vip-iris"].map(Ee=>Ee.model),...Ge["tier/diretoria"].map(Ee=>Ee.model)]);be.length>0&&l({...i,vipFallbackChain:be}),f({type:"success",text:he.message})}finally{P(null)}},Ue=()=>{const O=Kn(i,n);l(O),f({type:"success",text:"Escudo VIP aplicado: Anthropic + GPT-6.1 Terra + modelos frontier travados para Iris e Conselho."})};return o("div",{className:"nm-ap-root"},o("style",{"data-autopilot-style":"true"},xp),o("div",{className:"nm-kpi-grid"},o("div",{className:"nm-kpi-card"},o("div",{style:{display:"flex",justifyContent:"space-between",alignItems:"center",gap:"6px"}},o("span",{className:"nm-kpi-label"},"Autopiloto failover"),o("span",{className:"nm-pill","data-tone":d.enabled?"ok":"warn"},d.enabled?"Ativo":"Pausado")),o("div",{className:"nm-kpi-val nm-num"},d.enabled?"Vigil\xE2ncia 24/7":"Manual"),o("div",{className:"nm-num",style:{fontSize:"11px",color:"var(--nm-muted)"}},`Verifica\xE7\xE3o a cada ${d.pollIntervalSec}s, ${g.length} eventos`)),o("div",{className:"nm-kpi-card"},o("span",{className:"nm-kpi-label"},"Escudo VIP (Iris e Conselho)"),o("div",{className:"nm-kpi-val nm-num"},`${U.length} VIP / ${q.length} pool`),o("div",{className:"nm-num",style:{fontSize:"11px",color:"var(--nm-muted)"}},`${de.length} modelos VIP (${Y.length} em uso, ${i.vipModels.length} marcados)`)),o("div",{className:"nm-kpi-card"},o("span",{className:"nm-kpi-label"},"Circuit breaker (quarentena)"),o("div",{className:"nm-kpi-val nm-num",style:{color:oe.length>0?"var(--nm-danger)":"var(--nm-ok)"}},`${oe.length} isolado${oe.length===1?"":"s"}`),o("div",{style:{fontSize:"11px",color:"var(--nm-muted)"}},oe.length>0?"Auto-expira ap\xF3s cooldown":"Nenhum modelo em quarentena")),o("div",{className:"nm-kpi-card"},o("span",{className:"nm-kpi-label"},"Benchmark tool-calling"),o("div",{className:"nm-kpi-val nm-num"},ee.length>0?`${ue}/${ee.length} OK`:"N\xE3o rodado"),o("div",{className:"nm-num",style:{fontSize:"11px",color:"var(--nm-muted)"}},w||(ke>0?`${ke} modelo(s) com erro ou sem TC`:"Valida tool_calls, stream e lat\xEAncia")))),o("div",{className:"nm-card-pad",style:{display:"flex",alignItems:"center",justifyContent:"space-between",flexWrap:"wrap",gap:"10px"}},o("div",{style:{display:"flex",alignItems:"center",gap:"14px",flexWrap:"wrap"}},o("label",{style:{display:"inline-flex",alignItems:"center",gap:"7px",fontSize:"12px",fontWeight:600,cursor:"pointer"}},o("input",{type:"checkbox",className:"nm-check",checked:d.enabled,onChange:O=>s({...d,enabled:!!O.target.checked})}),"Auto-Failover Inteligente"),o("label",{style:{display:"inline-flex",alignItems:"center",gap:"6px",fontSize:"11.5px",color:"var(--nm-fg-secondary)",cursor:"pointer"}},o("input",{type:"checkbox",className:"nm-check",checked:d.wakeOnFailover,onChange:O=>s({...d,wakeOnFailover:!!O.target.checked})}),"Acordar agente ap\xF3s troca"),o("label",{style:{display:"inline-flex",alignItems:"center",gap:"6px",fontSize:"11.5px",color:"var(--nm-fg-secondary)",cursor:"pointer"}},o("input",{type:"checkbox",className:"nm-check",checked:i.autoProtectAnthropic,onChange:O=>l({...i,autoProtectAnthropic:!!O.target.checked})}),"Travar toda Anthropic como VIP")),o("div",{style:{display:"flex",alignItems:"center",gap:"8px",flexWrap:"wrap"}},o("button",{type:"button",className:"nm-btn","data-variant":"soft",onClick:Ue},"Proteger VIPs (1-clique)"),o("button",{type:"button",className:"nm-btn","data-variant":"primary","data-bench-vip-all":"true",disabled:C||de.length===0,onClick:()=>Pe("vip_all"),title:`Testa todos os ${de.length} modelos VIP`},C&&N==="vip_all"?"Testando VIPs...":`Testar VIPs (${de.length})`),o("button",{type:"button",className:"nm-btn","data-variant":"soft","data-bench-in-use":"true",disabled:C||te.length===0,onClick:()=>Pe("in_use"),title:`Testa todos os ${te.length} modelos distintos configurados nos agentes do Buzz agora`},C&&N==="in_use"?"Testando em uso...":`Testar em Uso (${te.length})`),o("button",{type:"button",className:"nm-btn",disabled:C,onClick:()=>Pe("auto_top"),title:"Testa os 8 melhores candidatos do pool autom\xE1tico para workers"},C&&N==="auto_top"?"Testando Pool...":"Bench Pool Auto (Top 8)"))),oe.length>0&&o("div",{className:"nm-card"},o("div",{style:{display:"flex",alignItems:"center",justifyContent:"space-between",padding:"10px 14px",borderBottom:"1px solid var(--nm-border)",flexWrap:"wrap",gap:"8px"}},o("span",{style:{fontSize:"12px",fontWeight:600,color:"var(--nm-danger)"}},`Circuit Breaker \u2014 ${oe.length} modelo(s) em quarentena`),o("button",{type:"button",className:"nm-btn",onClick:()=>{ei(),m(),f({type:"info",text:"Quarentena limpa para todos os modelos."})},style:{padding:"4px 9px",fontSize:"11px"}},"Liberar todos")),oe.map(O=>o("div",{key:O.model,className:"nm-list-row",style:{flexWrap:"wrap",gap:"8px"}},o("div",{style:{display:"flex",flexDirection:"column",gap:"2px",minWidth:0,flex:"1 1 200px"}},o("div",{style:{display:"flex",alignItems:"center",gap:"8px",flexWrap:"wrap"}},st(t,{model:O.model,size:14,hostUI:x}),o("span",{style:{fontSize:"12px",fontWeight:600},title:O.model},at(O.model)),o("span",{className:"nm-pill","data-tone":"danger"},O.errorKind),o("span",{className:"nm-num",style:{fontSize:"11px",color:"var(--nm-muted)"}},`expira em ${kp(O.expiresAt)}`)),o("div",{style:{fontSize:"11px",color:"var(--nm-muted)",wordBreak:"break-word"}},`${O.reason}${O.lastAgent?` (${O.lastAgent})`:""}`)),o("button",{type:"button",className:"nm-btn",onClick:()=>{ei(O.model),m()},style:{padding:"4px 9px",fontSize:"11px"}},"Liberar")))),o("div",{className:"nm-card-pad",style:{display:"flex",flexDirection:"column",gap:"10px",minWidth:0}},o("div",{style:{display:"flex",alignItems:"center",justifyContent:"space-between",flexWrap:"wrap",gap:"8px"}},o("span",{style:{fontSize:"12.5px",fontWeight:600}},"Escadas VIP no roteador local"),o("span",{style:{fontSize:"11px",color:"var(--nm-muted)"}},I?"Sincronizado com group/vip-iris e group/vip-leadership":"Carregando model-control-plane.json...")),o("div",{style:{display:"flex",flexDirection:"column",gap:"8px",minWidth:0}},o("div",{className:"nm-ap-ladder-row"},o("span",{className:"nm-pill","data-tone":"warn",style:{minWidth:"100px",justifyContent:"center"}},"tier/vip-iris"),o("input",{type:"text",className:"nm-input nm-mono nm-ap-ladder-input",value:k,onChange:O=>B(O.target.value),placeholder:"gemini-4-hydrogen-sonar, gemini-4-hydrogen-high, claude-sonnet-4-6"}),o("button",{type:"button",className:"nm-btn","data-variant":"soft",disabled:M==="tier/vip-iris",onClick:()=>Ye("tier/vip-iris",k)},M==="tier/vip-iris"?"Salvando...":"Salvar Iris")),o("div",{className:"nm-ap-ladder-row"},o("span",{className:"nm-pill","data-tone":"info",style:{minWidth:"100px",justifyContent:"center"}},"tier/diretoria"),o("input",{type:"text",className:"nm-input nm-mono nm-ap-ladder-input",value:E,onChange:O=>Q(O.target.value),placeholder:"gemini-4-hydrogen-high, claude-sonnet-4-6, gemini-4-hydrogen-sonar"}),o("button",{type:"button",className:"nm-btn","data-variant":"soft",disabled:M==="tier/diretoria",onClick:()=>Ye("tier/diretoria",E)},M==="tier/diretoria"?"Salvando...":"Salvar Diretoria"))),de.length>0&&o("div",{style:{fontSize:"11px",color:"var(--nm-muted)",lineHeight:"1.45",wordBreak:"break-word"}},o("strong",{style:{color:"var(--nm-fg-secondary)",fontWeight:600}},`Modelos inclu\xEDdos em "Testar VIPs (${de.length})": `),o("span",{className:"nm-mono"},de.join(", "))),ne.length>0&&o("div",{style:{display:"flex",flexWrap:"wrap",gap:"6px",paddingTop:"4px"}},ne.map(O=>{var ge;const ve=la(O.name||O.key,i),he=String(((ge=O.config)==null?void 0:ge.model)||"padr\xE3o"),Ge=at(he),be=le(he),Ee=be?be.online?be.toolCallOk?"var(--nm-ok)":"var(--nm-warn)":"var(--nm-danger)":null,Ze=be?be.online?be.toolCallOk?`Bench OK, Tool-Calling v\xE1lido (${be.latencyMs??"?"} ms, ${be.qualityScore}/100)`:`Respondeu mas falhou em Tool-Calling (${be.qualityScore}/100)`:`Falha no Bench: ${be.errorMsg||be.errorKind}`:"Modelo ainda n\xE3o testado no Bench";return o("div",{key:O.key,className:"nm-surface",title:Ze,style:{display:"inline-flex",alignItems:"center",gap:"7px",padding:"4px 8px",fontSize:"11px",maxWidth:"100%",borderColor:be&&(!be.online||!be.toolCallOk)?"var(--nm-danger)":ve?"var(--nm-warn-border)":"var(--nm-border)"}},Ee&&o("span",{style:{width:"7px",height:"7px",borderRadius:"999px",backgroundColor:Ee,flexShrink:0}}),o("span",{style:{fontWeight:600}},O.name||O.key),o("span",{style:{fontSize:"10.5px",color:"var(--nm-muted)",overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}},Ge),o("button",{type:"button",className:"nm-pill","data-tone":ve?"warn":"info",onClick:()=>l(Vo(i,O.name||O.key)),title:ve?"Agente VIP protegido (clique para mover ao Pool Auto)":"Agente no Pool Auto (clique para promover a VIP)",style:{cursor:"pointer"}},ve?"VIP":"Pool"),o("button",{type:"button",className:"nm-btn","data-variant":"ghost",disabled:R===O.key,onClick:()=>Te(O),title:"For\xE7ar failover inteligente agora",style:{padding:"1px 5px",fontSize:"10px"}},R===O.key?"...":"Trocar"))}))),ee.length>0&&o("div",{className:"nm-card",style:{minWidth:0}},o("div",{style:{padding:"10px 14px",borderBottom:"1px solid var(--nm-border)",display:"flex",alignItems:"center",justifyContent:"space-between",flexWrap:"wrap",gap:"8px"}},o("div",{style:{display:"flex",alignItems:"center",gap:"10px",flexWrap:"wrap"}},o("span",{style:{fontSize:"12px",fontWeight:600}},`Benchmark de qualidade real (${We.length}/${ee.length})`),o("div",{className:"nm-segmented",style:{flexWrap:"wrap"}},[{id:"all",label:`Todos (${ee.length})`},{id:"vip",label:`VIPs (${xe})`},{id:"in_use",label:`Em uso (${Fe})`},{id:"ok",label:`TC OK (${ue})`},{id:"issues",label:`Com problema (${ke})`}].map(O=>o("button",{key:O.id,type:"button",className:"nm-seg-btn","data-active":S===O.id?"true":"false",onClick:()=>L(O.id),style:{fontSize:"10.5px",padding:"3px 7px"}},O.label)))),o("button",{type:"button",className:"nm-btn","data-variant":"ghost",onClick:fe,style:{fontSize:"11px",padding:"3px 8px"}},"Limpar hist\xF3rico")),o("div",{className:"nm-ap-table-wrap"},o("table",{className:"nm-ap-table"},o("colgroup",null,o("col",{style:{width:"31%"}}),o("col",{style:{width:"11%"}}),o("col",{style:{width:"10%"}}),o("col",{style:{width:"10%"}}),o("col",{style:{width:"10%"}}),o("col",{style:{width:"18%"}}),o("col",{style:{width:"10%"}})),o("thead",null,o("tr",null,o("th",null,"Modelo"),o("th",null,"Escopo"),o("th",{className:"nm-ap-num"},"Nota"),o("th",null,"TC / Stream"),o("th",{className:"nm-ap-num"},"Lat\xEAncia"),o("th",null,"Estado / erro"),o("th",{className:"nm-ap-num"},"A\xE7\xE3o"))),o("tbody",null,We.length===0?o("tr",null,o("td",{colSpan:7,style:{padding:"18px",textAlign:"center",color:"var(--nm-muted)",fontSize:"11.5px"}},"Nenhum modelo testado neste filtro.")):We.slice(0,30).map(O=>{const ge=_e.has(ha(O.model)),ve=j.has(ha(O.model)),he=A===O.model;return o("tr",{key:O.model},o("td",{title:O.model},o("div",{style:{display:"flex",alignItems:"center",gap:"6px",minWidth:0}},st(t,{model:O.model,groupId:O.group,size:14,hostUI:x}),o("span",{style:{fontWeight:500,overflow:"hidden",textOverflow:"ellipsis"}},at(O.model)))),o("td",null,ge?o("span",{className:"nm-pill","data-tone":"warn",style:{fontSize:"9.5px"}},"VIP"):ve?o("span",{className:"nm-pill","data-tone":"info",style:{fontSize:"9.5px"}},"Em uso"):o("span",{style:{fontSize:"10px",color:"var(--nm-muted)"}},"Pool")),o("td",{className:"nm-ap-num",style:{fontWeight:700,color:O.qualityScore>=75?"var(--nm-ok)":O.qualityScore>=40?"var(--nm-warn)":"var(--nm-danger)"}},`${O.qualityScore}/100`),o("td",null,o("span",{className:"nm-pill","data-tone":O.toolCallOk?"ok":"danger"},O.toolCallOk?"TC OK":"Sem TC")),o("td",{className:"nm-ap-num",style:{color:"var(--nm-muted)"}},O.latencyMs!==null?`${O.latencyMs}ms`:"\u2014"),o("td",{style:{fontSize:"11px",color:O.online?"var(--nm-muted)":"var(--nm-danger)"},title:O.errorMsg||"Saud\xE1vel"},O.errorMsg||"Saud\xE1vel"),o("td",{className:"nm-ap-num"},o("button",{type:"button",className:"nm-btn",disabled:he||C,onClick:()=>G(O.model),style:{padding:"3px 7px",fontSize:"10px"}},he?"...":"Testar")))})))),o("div",{className:"nm-ap-cards"},We.slice(0,30).map(O=>{const ge=A===O.model;return o("div",{key:`bcard-${O.model}`,className:"nm-ap-card"},o("div",{style:{display:"flex",justifyContent:"space-between",alignItems:"center",gap:"8px"}},o("div",{style:{display:"flex",alignItems:"center",gap:"6px",minWidth:0}},st(t,{model:O.model,groupId:O.group,size:14,hostUI:x}),o("span",{style:{fontSize:"12px",fontWeight:600,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"},title:O.model},at(O.model))),o("span",{className:"nm-num",style:{fontWeight:700,fontSize:"12px"}},`${O.qualityScore}/100`)),o("div",{style:{display:"flex",justifyContent:"space-between",alignItems:"center",gap:"6px",flexWrap:"wrap",fontSize:"11px",color:"var(--nm-muted)"}},o("span",null,`${O.toolCallOk?"TC OK":"Sem TC"} / ${O.latencyMs!==null?`${O.latencyMs}ms`:"\u2014"} / ${O.errorMsg||"Saud\xE1vel"}`),o("button",{type:"button",className:"nm-btn",disabled:ge||C,onClick:()=>G(O.model),style:{padding:"2px 7px",fontSize:"10px"}},ge?"...":"Re-testar")))}))),o("div",{className:"nm-card",style:{minWidth:0}},o("div",{style:{padding:"10px 14px",borderBottom:"1px solid var(--nm-border)",fontSize:"12px",fontWeight:600}},`Telemetria de failovers (${g.length})`),g.length===0?o("div",{style:{padding:"20px",textAlign:"center",fontSize:"12px",color:"var(--nm-muted)"}},"Nenhum failover disparado ainda. O watchdog monitora erros reais (404, weekly limit, stream ended, malformed_function_call) e troca automaticamente."):o(t.Fragment,null,o("div",{className:"nm-ap-table-wrap"},o("table",{className:"nm-ap-table"},o("colgroup",null,o("col",{style:{width:"11%"}}),o("col",{style:{width:"16%"}}),o("col",{style:{width:"28%"}}),o("col",{style:{width:"22%"}}),o("col",{style:{width:"10%"}}),o("col",{style:{width:"13%"}})),o("thead",null,o("tr",null,["Hora","Agente","Troca","Erro","Origem","Resultado"].map(O=>o("th",{key:O},O)))),o("tbody",null,g.slice(0,15).map(O=>{const ge=Yr(O),ve=`${O.fromModel?at(O.fromModel):"\u2014"} \u2192 ${O.toModel?at(O.toModel):"bloqueado"}`;return o("tr",{key:O.id},o("td",{className:"nm-num",style:{fontSize:"11.5px",color:"var(--nm-muted)"}},td(O.timestamp)),o("td",null,o("span",{style:{fontWeight:600}},O.agentName),O.isVip&&o("span",{className:"nm-pill","data-tone":"warn",style:{marginLeft:"6px",fontSize:"9.5px"}},"VIP")),o("td",{style:{fontSize:"11px"},title:`${O.fromModel||"\u2014"} \u2192 ${O.toModel||"bloqueado"}`},ve),o("td",{title:ge.detail},o("span",{className:"nm-pill","data-tone":ge.badge==="manual"?"info":"danger"},ge.badge)),o("td",{style:{fontSize:"11.5px",color:"var(--nm-muted)"}},O.trigger),o("td",null,o("span",{className:"nm-pill","data-tone":O.applied?"ok":"warn"},O.applied?O.wokeAgent?"Aplicado + Wake":"Aplicado":"Protegido")))})))),o("div",{className:"nm-ap-cards"},g.slice(0,15).map(O=>{const ge=Yr(O);return o("div",{key:`fcard-${O.id}`,className:"nm-ap-card"},o("div",{style:{display:"flex",justifyContent:"space-between",alignItems:"center",gap:"8px"}},o("span",{style:{fontWeight:600,fontSize:"12px"}},O.agentName),o("span",{className:"nm-pill","data-tone":O.applied?"ok":"warn",style:{fontSize:"10px"}},O.applied?"Aplicado":"Protegido")),o("div",{style:{fontSize:"11px",color:"var(--nm-fg-secondary)",wordBreak:"break-word"}},`${O.fromModel?at(O.fromModel):"\u2014"} \u2192 ${O.toModel?at(O.toModel):"bloqueado"}`),o("div",{style:{fontSize:"10.5px",color:"var(--nm-muted)"}},`${td(O.timestamp)} / ${ge.badge} / ${O.trigger}`))})))))}}const wp=`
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
`,_p=[{alias:"tier/vip-iris",groupKey:"group/vip-iris",label:"VIP Iris (CEO)",badge:"VIP (Sticky Retry 2\xD75s)"},{alias:"tier/diretoria",groupKey:"group/vip-leadership",label:"Diretoria e Conselho",badge:"VIP"},{alias:"tier/frontier",groupKey:"group/frontier",label:"Frontier / Arquitetura (Pool Auto)"},{alias:"tier/reasoning",groupKey:"group/reasoning",label:"Racioc\xEDnio / QA (Pool Auto)"},{alias:"tier/code",groupKey:"group/code",label:"C\xF3digo / Dev (Pool Auto)"},{alias:"tier/fast",groupKey:"group/fast",label:"R\xE1pido / Opera\xE7\xF5es (Pool Auto)"}],od=[{id:"nexusmind_openai",shortLabel:"OpenAI",label:"OpenAI / Nvidia / Mistral (nexusmind_openai)"},{id:"nexusmind_anthropic",shortLabel:"Anthropic",label:"Anthropic Claude (nexusmind_anthropic)"},{id:"nexusmind_antigravity",shortLabel:"Antigravity",label:"Antigravity / Gemini (nexusmind_antigravity)"},{id:"nexusmind_grok",shortLabel:"Grok",label:"xAI Grok (nexusmind_grok)"}];function si(a){const e=od.find(t=>t.id===a);return e?e.shortLabel:String(a||"OpenAI").replace(/^nexusmind_/,"")}function Sp(a){if(!a||a<0)return"\u2014";if(a<60)return`${Math.round(a)}s`;if(a<3600)return`${Math.floor(a/60)}m ${Math.round(a%60)}s`;const e=Math.floor(a/3600),t=Math.floor(a%3600/60);return`${e}h ${t}m`}function li(a){if(!a)return"\u2014";try{return new Date(a).toLocaleTimeString("pt-BR",{hour:"2-digit",minute:"2-digit",second:"2-digit"})}catch{return a.slice(11,19)||"\u2014"}}function nd(a){const e=a.react,t=e.createElement;return function(o){const[n,r]=e.useState(null),[i,l]=e.useState(null),[d,s]=e.useState(null),[c,m]=e.useState({}),[p,u]=e.useState(null),[g,y]=e.useState(null),[v,f]=e.useState("nexusmind_anthropic"),[x,C]=e.useState(""),[h,N]=e.useState(""),[b,w]=e.useState("0"),[_,A]=e.useState(null),$=e.useMemo(()=>{if(Array.isArray(o.models)&&o.models.length>0)return o.models;try{const D=localStorage.getItem("nexusmind_cached_models");return D?JSON.parse(D):[]}catch{return[]}},[o.models]),S=e.useMemo(()=>{const D=$.filter(te=>(Array.isArray(te?.groups)?te.groups:te!=null&&te.primaryGroup?[te.primaryGroup]:[]).includes(v)).map(te=>String(te?.id||"").trim()).filter(Boolean),Y=Array.from(new Set(D)).sort((te,de)=>te.localeCompare(de));return Y.length>0?Y:v==="nexusmind_anthropic"?["claude-sonnet-4-6","claude-opus-4-6","claude-sonnet-5-5","claude-opus-5-5","claude-haiku-5-5"]:v==="nexusmind_antigravity"?["gemini-2.5-flash","gemini-2.5-pro","gemini-3.8-flash","claude-opus-4-6-thinking"]:v==="nexusmind_grok"?["grok-4.5","grok-4","grok-3"]:["nvidia/nvidia/nemotron-3.5-super-vl-120b-a12b","nvidia/nvidia/nemotron-3.5-bolt-e4b","nvidia/mistralai/mistral-large-4-1t-a52b","gpt-6.1-terra","gpt-6.2-sol"]},[$,v]);e.useEffect(()=>{S.includes(x)||C(S[0]||"")},[S,x]);const L=e.useCallback(async()=>{const[D,Y]=await Promise.all([Ko(a),po(a)]);r(D),l(Y)},[]);e.useEffect(()=>{L();const D=setInterval(()=>{L()},8e3);return()=>clearInterval(D)},[L]);const R=async(D,Y)=>{var te;s(D);try{const de=await Y();(te=o.onNotify)==null||te.call(o,{type:de.ok?"success":"error",text:de.message}),await L()}finally{s(null)}},T=async D=>{var Y;u(D);try{const te=await Ui(a,D);m(de=>({...de,[D]:te})),(Y=o.onNotify)==null||Y.call(o,{type:te.ok?"success":"error",text:te.ok?`${D} \u2192 ${te.actualModel||"OK"} (${te.provider||"router"}, hop ${te.hop}, ${te.latencyMs}ms)`:`${D} falhou: ${te.error||`HTTP ${te.status}`}`}),await L()}finally{u(null)}},I=async(D,Y)=>{var te;A(D);try{const de=await Di(a,D,Y);(te=o.onNotify)==null||te.call(o,{type:de.ok?"success":"error",text:de.message}),await L()}finally{A(null)}},F=async(D,Y,te,de)=>{const _e=te+de;if(_e<0||_e>=Y.length)return;const j=Y.map(oe=>({model:oe.model,provider:oe.provider})),[le]=j.splice(te,1);j.splice(_e,0,le),await I(D,j)},k=async(D,Y,te)=>{var de;if(Y.length<=1){(de=o.onNotify)==null||de.call(o,{type:"error",text:"Mantenha pelo menos 1 modelo no tier ou clique em 'Voltar p/ Auto'."});return}const _e=Y.filter((j,le)=>le!==te).map(j=>({model:j.model,provider:j.provider}));await I(D,_e)},B=async(D,Y)=>{var te;const de=h.trim()||x.trim();if(!de){(te=o.onNotify)==null||te.call(o,{type:"error",text:"Selecione ou digite um modelo para adicionar."});return}const _e=Y.filter(le=>!(le.model.toLowerCase()===de.toLowerCase()&&le.provider.toLowerCase()===v.toLowerCase())).map(le=>({model:le.model,provider:le.provider})),j={model:de,provider:v};if(b==="last")_e.push(j);else{const le=Math.max(0,Math.min(_e.length,Number(b)||0));_e.splice(le,0,j)}N(""),await I(D,_e)},E=async D=>{var Y;A(D);try{const te=await Iu(a,D);(Y=o.onNotify)==null||Y.call(o,{type:te.ok?"success":"error",text:te.message}),await L()}finally{A(null)}},Q=!!(n!=null&&n.online),M=n?.open_circuits||{},P=n?.open_provider_circuits||{},H=new Set(n?.manualTierGroups||[]),ne=Object.keys(M).length+Object.keys(P).length,U=Object.entries(i?.absorbed_errors||{}),q=U.reduce((D,[,Y])=>D+Number(Y||0),0),ie=(i?.recent_events||[]).slice(0,15);return t("div",{className:"nm-lr-root"},t("style",{"data-local-router-style":"true"},wp),t("div",{className:"nm-surface",style:{padding:"12px 14px",display:"flex",alignItems:"center",justifyContent:"space-between",flexWrap:"wrap",gap:"10px",minWidth:0}},t("div",{style:{display:"flex",alignItems:"center",gap:"10px",flexWrap:"wrap",minWidth:0}},t("span",{className:"nm-pill","data-tone":Q?"ok":"err",style:{fontSize:"11px",fontWeight:600}},Q?"Online":"Offline"),t("span",{className:"nm-mono",style:{fontSize:"12px",fontWeight:600,color:"var(--nm-fg)",wordBreak:"break-all"}},wu),Q&&t("span",{className:"nm-num",style:{fontSize:"11.5px",color:"var(--nm-muted)"}},`v${n?.version||"2.0"}, PID ${n?.pid||"\u2014"}, uptime ${Sp(n?.uptime_sec)}`)),t("div",{style:{display:"flex",gap:"6px",flexWrap:"wrap"}},t("button",{type:"button",className:"nm-btn","data-variant":"primary",disabled:d!==null,onClick:()=>R("start",()=>Su(a))},d==="start"?"Iniciando...":Q?"Reiniciar":"Iniciar Roteador"),Q&&t("button",{type:"button",className:"nm-btn",disabled:d!==null,onClick:()=>R("stop",()=>Cu(a))},d==="stop"?"Parando...":"Parar"),t("button",{type:"button",className:"nm-btn",disabled:d!==null||!Q,onClick:()=>R("reset",()=>Ei(a))},d==="reset"?"Limpando...":"Resetar Circuitos"),t("button",{type:"button",className:"nm-btn",disabled:d!==null,onClick:()=>R("register",()=>Pi(a))},d==="register"?"Registrando...":"Registrar Goose e Pi"),t("button",{type:"button",className:"nm-btn",disabled:d!==null,onClick:()=>R("discover",()=>Nu(a,{maxModels:80}))},d==="discover"?"Testando 4 APIs...":"Descobrir e Testar (4 APIs)"),t("button",{type:"button",className:"nm-btn",disabled:d!==null,onClick:()=>R("launchagent",()=>Mu(a))},d==="launchagent"?"Instalando...":"Auto-Start macOS"),t("button",{type:"button",className:"nm-btn","data-variant":"ghost",onClick:()=>void L()},"Atualizar"))),t("div",{className:"nm-kpi-grid"},t("div",{className:"nm-kpi-card"},t("span",{className:"nm-kpi-label"},"Taxa de sucesso"),t("div",{className:"nm-kpi-val nm-num"},`${(i?.success_rate_pct??100).toFixed(1)}%`),t("div",{className:"nm-num",style:{fontSize:"11px",color:"var(--nm-muted)"}},`${i?.ok_count??0}/${i?.window_size??0} HTTP 200, ${i?.failed_count??0} falhas`)),t("div",{className:"nm-kpi-card"},t("span",{className:"nm-kpi-label"},"Recupera\xE7\xF5es em voo"),t("div",{className:"nm-kpi-val nm-num"},String(i?.hops_recovered??0)),t("div",{className:"nm-num",style:{fontSize:"11px",color:"var(--nm-muted)"}},`${q} erro(s) upstream absorvidos`)),t("div",{className:"nm-kpi-card"},t("span",{className:"nm-kpi-label"},"Lat\xEAncia mediana (p50)"),t("div",{className:"nm-kpi-val nm-num"},i!=null&&i.p50_latency_ms?`${(i.p50_latency_ms/1e3).toFixed(2)}s`:"\u2014"),t("div",{className:"nm-num",style:{fontSize:"11px",color:"var(--nm-muted)"}},"Circuit breaker de lat\xEAncia ativo (60s/120s)")),t("div",{className:"nm-kpi-card"},t("span",{className:"nm-kpi-label"},"Circuitos abertos"),t("div",{className:"nm-kpi-val nm-num"},String(ne)),t("div",{className:"nm-num",style:{fontSize:"11px",color:"var(--nm-muted)"}},`${Object.keys(M).length} modelo(s), ${Object.keys(P).length} provedor(es)`))),ne>0&&t("div",{className:"nm-surface",style:{padding:"12px 14px",borderColor:"var(--nm-warn-border)",display:"flex",flexDirection:"column",gap:"8px"}},t("div",{style:{fontSize:"12px",fontWeight:600,color:"var(--nm-warn)"}},"Circuit breakers ativos (cooldown 180s)"),t("div",{style:{display:"flex",flexWrap:"wrap",gap:"8px"}},...Object.entries(P).map(([D,Y])=>t("span",{key:`prov-${D}`,className:"nm-pill nm-num","data-tone":"err",title:Y.reason},`Provedor ${D} (${Math.round(Y.remaining_sec)}s)`)),...Object.entries(M).map(([D,Y])=>t("span",{key:`mod-${D}`,className:"nm-pill nm-num","data-tone":"warn",title:Y.reason},`${at(D)} (${Math.round(Y.remaining_sec)}s)`)))),n?.discovery_report&&t("div",{className:"nm-surface",style:{padding:"10px 14px",display:"flex",alignItems:"center",justifyContent:"space-between",flexWrap:"wrap",gap:"8px",fontSize:"11.5px"}},t("div",{style:{display:"flex",alignItems:"center",gap:"8px",flexWrap:"wrap"}},t("span",{style:{fontWeight:600,color:"var(--nm-fg)"}},"Cobertura 4 APIs:"),...(n.discovery_report.apis||[]).map(D=>t("span",{key:D.provider,className:"nm-pill nm-num","data-tone":(D.approvedCount||0)>0?"ok":D.online?void 0:"err",style:{fontSize:"10.5px",display:"inline-flex",alignItems:"center",gap:"5px"}},st(e,{platform:D.platform,groupId:D.provider,size:12,hostUI:o.hostUI}),`${D.platform}: ${D.approvedCount??0} aprov. / ${D.rawCount} cat.`))),t("span",{className:"nm-num",style:{fontSize:"11px",color:"var(--nm-muted)"}},`${n.discovery_report.autoApprovedCount??0} auto, ${n.discovery_report.vipApprovedCount??0} VIP (${li(n.discovery_report.updatedAt)})`)),t("div",{className:"nm-surface","data-tier-ladder-editor":"true",style:{padding:"12px 14px",display:"flex",flexDirection:"column",gap:"10px",minWidth:0}},t("div",{style:{display:"flex",justifyContent:"space-between",alignItems:"center",flexWrap:"wrap",gap:"6px"}},t("span",{style:{fontSize:"13px",fontWeight:600,color:"var(--nm-fg)"}},"Escadas de failover por tier"),t("span",{style:{fontSize:"11px",color:"var(--nm-muted)"}},"Clique em Editar em qualquer tier para escolher API, modelo e posi\xE7\xE3o (#1 ao \xFAltimo)")),t("div",{style:{display:"flex",flexDirection:"column",gap:"8px",minWidth:0}},_p.map(D=>{var Y;const te=((Y=n?.tierFallbackGroups)==null?void 0:Y[D.groupKey])||[],de=c[D.alias],_e=p===D.alias,j=g===D.groupKey,le=H.has(D.groupKey),oe=_===D.groupKey;return t("div",{key:D.alias,style:{display:"flex",flexDirection:"column",gap:"8px",padding:"10px 12px",borderRadius:"8px",backgroundColor:"var(--surface-inset, var(--nm-inset))",border:`1px solid ${j?"var(--nm-primary)":"var(--border-primary, var(--nm-border))"}`,minWidth:0}},t("div",{style:{display:"flex",alignItems:"center",justifyContent:"space-between",flexWrap:"wrap",gap:"10px",minWidth:0}},t("div",{style:{display:"flex",flexDirection:"column",gap:"6px",minWidth:0,flex:"1 1 220px"}},t("div",{style:{display:"flex",alignItems:"center",gap:"8px",flexWrap:"wrap"}},t("code",{className:"nm-mono",style:{fontSize:"12px",fontWeight:600,color:"var(--nm-fg)"}},D.alias),t("span",{style:{fontSize:"11px",color:"var(--nm-muted)"}},D.label),D.badge&&t("span",{className:"nm-pill","data-tone":"accent",style:{fontSize:"10px"}},D.badge),le&&t("span",{className:"nm-pill","data-tone":"ok",style:{fontSize:"10px"}},"Ordem manual")),t("div",{style:{display:"flex",gap:"6px",flexWrap:"wrap",minWidth:0}},te.length===0?t("span",{style:{fontSize:"11px",color:"var(--nm-muted)"}},"Aguardando Control Plane..."):te.slice(0,8).map((ee,ue)=>{const ke=!!M[ee.model.toLowerCase()],xe=!!P[ee.provider.toLowerCase()],Fe=ke||xe?"warn":ue===0?"ok":void 0,We=at(ee.model);return t("span",{key:`${D.alias}-${ee.provider}-${ee.model}-${ue}`,className:"nm-pill nm-lr-pill-model","data-tone":Fe,style:{fontSize:"10.5px",padding:j?"2px 6px":void 0},title:`${ee.model} (${ee.provider})${ke?" \u2014 circuito modelo aberto":xe?" \u2014 circuito provedor aberto":""}`},st(e,{model:ee.model,groupId:ee.provider,size:12,hostUI:o.hostUI}),t("span",{className:"nm-lr-pill-text"},`#${ue+1} ${We}`),t("span",{style:{opacity:.72,fontSize:"9.5px",flexShrink:0}},`(${si(ee.provider)})`),j&&t("span",{style:{display:"inline-flex",alignItems:"center",gap:"2px",marginLeft:"3px",flexShrink:0}},t("button",{type:"button",disabled:oe||ue===0,onClick:()=>void F(D.groupKey,te,ue,-1),title:"Subir coloca\xE7\xE3o",style:{background:"transparent",border:"none",color:"inherit",cursor:ue===0?"default":"pointer",opacity:ue===0?.3:.9,padding:"0 2px",fontSize:"10px"}},"\u25C0"),t("button",{type:"button",disabled:oe||ue===te.length-1,onClick:()=>void F(D.groupKey,te,ue,1),title:"Descer coloca\xE7\xE3o",style:{background:"transparent",border:"none",color:"inherit",cursor:ue===te.length-1?"default":"pointer",opacity:ue===te.length-1?.3:.9,padding:"0 2px",fontSize:"10px"}},"\u25B6"),t("button",{type:"button",disabled:oe,onClick:()=>void k(D.groupKey,te,ue),title:"Remover deste tier",style:{background:"transparent",border:"none",color:"var(--nm-danger)",cursor:"pointer",padding:"0 2px",fontSize:"11px",fontWeight:700}},"\xD7")))}))),t("div",{style:{display:"flex",alignItems:"center",gap:"6px",flexWrap:"wrap"}},de&&t("span",{className:"nm-pill nm-num","data-tone":de.ok?"ok":"err",style:{fontSize:"10.5px"}},de.ok?`${at(de.actualModel||"OK")} (hop ${de.hop}, ${de.latencyMs}ms)`:`HTTP ${de.status||"erro"}`),le&&t("button",{type:"button",className:"nm-btn","data-variant":"ghost",disabled:oe,onClick:()=>void E(D.groupKey),style:{fontSize:"10.5px",padding:"4px 8px"}},"Voltar p/ Auto"),t("button",{type:"button",className:"nm-btn","data-variant":j?"primary":void 0,onClick:()=>y(j?null:D.groupKey),style:{fontSize:"11px",padding:"4px 10px"}},j?"Concluir":"Editar"),t("button",{type:"button",className:"nm-btn",disabled:!Q||_e,onClick:()=>void T(D.alias),style:{fontSize:"11px",padding:"4px 10px"}},_e?"Testando...":"Testar"))),j&&t("div",{style:{display:"flex",flexWrap:"wrap",alignItems:"center",gap:"8px",paddingTop:"8px",borderTop:"1px dashed var(--border-primary, var(--nm-border))",minWidth:0}},t("select",{className:"nm-select",value:v,onChange:ee=>f(String(ee.target.value)),title:"API / Provedor",style:{backgroundColor:"var(--bg-panel, var(--nm-surface))",border:"1px solid var(--border-primary, var(--nm-border))",color:"var(--text-primary, var(--nm-fg))",borderRadius:"6px",padding:"5px 8px",fontSize:"11.5px",maxWidth:"100%"}},od.map(ee=>t("option",{key:ee.id,value:ee.id},ee.label))),t("select",{className:"nm-select",value:x,onChange:ee=>C(String(ee.target.value)),title:"Modelo do cat\xE1logo desta API",style:{backgroundColor:"var(--bg-panel, var(--nm-surface))",border:"1px solid var(--border-primary, var(--nm-border))",color:"var(--text-primary, var(--nm-fg))",borderRadius:"6px",padding:"5px 8px",fontSize:"11.5px",flex:"1 1 180px",minWidth:0,maxWidth:"100%"}},S.map(ee=>t("option",{key:ee,value:ee},ee))),t("input",{type:"text",className:"nm-input",placeholder:"ou digite ID exato do modelo...",value:h,onChange:ee=>N(String(ee.target.value)),style:{backgroundColor:"var(--bg-panel, var(--nm-surface))",border:"1px solid var(--border-primary, var(--nm-border))",color:"var(--text-primary, var(--nm-fg))",borderRadius:"6px",padding:"5px 8px",fontSize:"11.5px",flex:"1 1 160px",minWidth:0,maxWidth:"100%"}}),t("select",{className:"nm-select",value:b,onChange:ee=>w(String(ee.target.value)),title:"Posi\xE7\xE3o na escada",style:{backgroundColor:"var(--bg-panel, var(--nm-surface))",border:"1px solid var(--border-primary, var(--nm-border))",color:"var(--text-primary, var(--nm-fg))",borderRadius:"6px",padding:"5px 8px",fontSize:"11.5px"}},[{v:"0",label:"#1 (Primeiro)"},...Array.from({length:Math.max(4,te.length)},(ee,ue)=>({v:String(ue+1),label:`#${ue+2}`})),{v:"last",label:"\xDAltimo"}].map(ee=>t("option",{key:ee.v,value:ee.v},ee.label))),t("button",{type:"button",className:"nm-btn","data-variant":"primary",disabled:oe,onClick:()=>void B(D.groupKey,te),style:{fontSize:"11px",padding:"5px 12px"}},oe?"Salvando...":"+ Adicionar na Posi\xE7\xE3o")))}))),t("div",{className:"nm-surface",style:{padding:"12px 14px",display:"flex",flexDirection:"column",gap:"8px",minWidth:0}},t("div",{style:{display:"flex",justifyContent:"space-between",alignItems:"center",flexWrap:"wrap",gap:"6px"}},t("span",{style:{fontSize:"13px",fontWeight:600,color:"var(--nm-fg)"}},"\xDAltimas requisi\xE7\xF5es no roteador"),U.length>0&&t("span",{className:"nm-num",style:{fontSize:"11px",color:"var(--nm-muted)"}},`Erros absorvidos: ${U.slice(0,3).map(([D,Y])=>`${D} (${Y}\xD7)`).join(", ")}`)),ie.length===0?t("div",{style:{fontSize:"12px",color:"var(--nm-muted)",padding:"12px 0"}},"Nenhuma requisi\xE7\xE3o registrada ainda em router-telemetry.jsonl."):t(e.Fragment,null,t("div",{className:"nm-lr-table-wrap"},t("table",{className:"nm-lr-table"},t("colgroup",null,t("col",{style:{width:"11%"}}),t("col",{style:{width:"17%"}}),t("col",{style:{width:"30%"}}),t("col",{style:{width:"14%"}}),t("col",{style:{width:"10%"}}),t("col",{style:{width:"8%"}}),t("col",{style:{width:"10%"}})),t("thead",null,t("tr",null,t("th",null,"Hora"),t("th",null,"Tier"),t("th",null,"Modelo real"),t("th",null,"Provedor"),t("th",null,"Hop"),t("th",null,"Estado"),t("th",{className:"nm-lr-num"},"Lat\xEAncia"))),t("tbody",null,ie.map((D,Y)=>t("tr",{key:`${D.ts}-${Y}`},t("td",{className:"nm-num",style:{color:"var(--nm-muted)"}},li(D.ts)),t("td",{className:"nm-mono",style:{color:"var(--nm-fg)"},title:D.requested_model},D.requested_model),t("td",{title:D.actual_model||"\u2014"},t("div",{style:{display:"flex",alignItems:"center",gap:"6px",minWidth:0}},D.actual_model&&st(e,{model:D.actual_model,groupId:D.provider||void 0,size:13,hostUI:o.hostUI}),t("span",{style:{overflow:"hidden",textOverflow:"ellipsis",color:"var(--nm-fg-secondary)"}},D.actual_model?at(D.actual_model):"\u2014"))),t("td",{style:{color:"var(--nm-muted)"}},si(D.provider)),t("td",null,t("span",{className:"nm-pill nm-num","data-tone":D.hop>0?"warn":"ok",style:{fontSize:"10.5px"}},D.sticky_attempt&&D.sticky_attempt>0?`sticky #${D.sticky_attempt}`:`hop ${D.hop}`)),t("td",null,t("span",{className:"nm-pill nm-num","data-tone":D.status===200?"ok":"err",style:{fontSize:"10.5px"}},String(D.status))),t("td",{className:"nm-lr-num",style:{color:"var(--nm-muted)"}},`${D.latency_ms}ms`)))))),t("div",{className:"nm-lr-cards"},ie.map((D,Y)=>t("div",{key:`card-${D.ts}-${Y}`,className:"nm-lr-card"},t("div",{style:{display:"flex",justifyContent:"space-between",alignItems:"center",gap:"8px"}},t("div",{style:{display:"flex",alignItems:"center",gap:"6px",minWidth:0}},D.actual_model&&st(e,{model:D.actual_model,groupId:D.provider||void 0,size:14,hostUI:o.hostUI}),t("span",{style:{fontSize:"12px",fontWeight:600,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"},title:D.actual_model||D.requested_model},D.actual_model?at(D.actual_model):D.requested_model)),t("span",{className:"nm-pill nm-num","data-tone":D.status===200?"ok":"err",style:{fontSize:"10px"}},String(D.status))),t("div",{style:{display:"flex",justifyContent:"space-between",gap:"8px",fontSize:"11px",color:"var(--nm-muted)",flexWrap:"wrap"}},t("span",{className:"nm-mono"},D.requested_model),t("span",{className:"nm-num"},`${si(D.provider)} / hop ${D.hop} / ${D.latency_ms}ms / ${li(D.ts)}`))))))))}}const Jt={ok:"#22c55e",warn:"#f59e0b",error:"#ef4444"};function Ya(a){const e=String(a||"").toLowerCase();return e==="healthy"||e==="ok"?"ok":e==="warning"||e==="degraded"?"warn":e==="critical"||e==="error"?"error":"neutral"}function di(a){const e=String(a||"").toLowerCase();return e==="healthy"||e==="ok"?"Saud\xE1vel":e==="warning"||e==="degraded"?"Alerta":e==="critical"||e==="error"?"Cr\xEDtico":"Sem amostra"}function Cp(a){return a==="live"||a==="local_bench"?"ok":a==="stale"?"warn":a==="error"?"error":"neutral"}function Np(a){return a==="live"?"Ao vivo":a==="local_bench"?"Benchmark local":a==="stale"?"Em cache":a==="error"?"Erro":"Sem dados"}function Oo(a){return a==="ok"?Jt.ok:a==="warn"?Jt.warn:a==="error"?Jt.error:"var(--text-secondary)"}const Eo={backgroundColor:"var(--bg-panel)",border:"1px solid var(--border-primary)",borderRadius:"16px",padding:"12px 14px",fontFamily:"inherit"},Ea={fontVariantNumeric:"tabular-nums",fontFamily:"inherit"};function rd(a,e){const t=e&&typeof e=="object"?Object.values(e).filter(Boolean):[];let o=null,n=0;for(const s of t)if(s!=null&&s.testedAt){const c=Date.parse(s.testedAt);Number.isFinite(c)&&c>n&&(n=c,o=s.testedAt)}if(!a)return t.length>0?{status:"local_bench",fetched_at:o}:{status:"empty",fetched_at:null};const r=[a.models,a.snapshot,a.matrix,a.errors],i=r.find(s=>s.status==="live");if(i)return{status:"live",fetched_at:i.fetched_at,http_status:i.http_status};const l=r.find(s=>s.status==="stale");if(l)return{status:"stale",fetched_at:l.fetched_at,error:l.error,http_status:l.http_status};const d=r.find(s=>s.status==="error");return d?{status:"error",fetched_at:d.fetched_at,error:d.error,http_status:d.http_status}:t.length>0?{status:"local_bench",fetched_at:o||a.models.fetched_at||a.snapshot.fetched_at}:{status:"empty",fetched_at:a.models.fetched_at||a.snapshot.fetched_at}}function id(a){const e=a.react,t=e.createElement;function o(s){const c=Oo(s.tone);return t("span",{title:s.title,style:{display:"inline-flex",alignItems:"center",gap:"5px",padding:"2px 8px",borderRadius:"999px",fontSize:"11px",fontWeight:600,lineHeight:"16px",color:c,backgroundColor:"var(--affordance-subtle)",border:`1px solid ${s.tone==="neutral"?"var(--border-primary)":c}`,whiteSpace:"nowrap",...Ea}},t("span",{style:{width:"6px",height:"6px",borderRadius:"50%",backgroundColor:c,flexShrink:0}}),s.label)}function n(s){const{aggStatus:c}=s,m=Cp(c.status);return t("div",{"data-quality-status-bar":"true",className:"ui-card",style:{...Eo,display:"flex",flexDirection:"column",gap:"10px"}},t("div",{style:{display:"flex",alignItems:"center",justifyContent:"space-between",flexWrap:"wrap",gap:"10px"}},t("div",{style:{display:"flex",alignItems:"center",gap:"8px",flexWrap:"wrap"}},t("span",{style:{fontSize:"14px",fontWeight:600,color:"var(--text-primary)"}},"Qualidade do gateway"),t(o,{tone:m,label:Np(c.status),title:c.error||(c.status==="local_bench"?"Fonte: benchmark local de tool-calling (channel-monitor-v2 indispon\xEDvel via token MCP)":"Fonte: /api/v1/channel-monitor-v2")}),t("span",{"data-quality-summary-meta":"true",title:c.status==="local_bench"?"Fonte: benchmark local de tool-calling":"Fonte: /api/v1/channel-monitor-v2",style:{fontSize:"11.5px",color:"var(--text-secondary)",...Ea}},`${s.measuredCount} ${s.measuredCount===1?"modelo medido":"modelos medidos"}, \xFAltima medi\xE7\xE3o ${s.lastMeasuredIso?un(s.lastMeasuredIso):"nunca"}, ${s.approvedCount} aprovados e ${s.rejectedCount} reprovados`)),t("div",{style:{display:"flex",alignItems:"center",gap:"6px",flexWrap:"wrap"}},t("div",{role:"group","aria-label":"Per\xEDodo",style:{display:"inline-flex",flexWrap:"nowrap",overflowX:"auto",maxWidth:"100%",backgroundColor:"var(--surface-inset)",border:"1px solid var(--border-primary)",borderRadius:"8px",padding:"2px",gap:"2px"}},Vs.map(p=>{const u=s.range===p.value;return t("button",{key:p.value,type:"button","data-range":p.value,"data-active":u?"true":"false",onClick:()=>s.onChangeRange(p.value),style:{fontFamily:"inherit",fontSize:"11px",fontWeight:u?600:500,padding:"4px 8px",borderRadius:"6px",border:"none",cursor:"pointer",whiteSpace:"nowrap",backgroundColor:u?"var(--affordance-selected)":"transparent",color:u?"var(--text-primary)":"var(--text-secondary)"}},p.label)})),s.platforms.length>0&&t("select",{"aria-label":"Filtrar plataforma",value:s.platform,onChange:p=>s.onChangePlatform(String(p.target.value)),style:{fontFamily:"inherit",fontSize:"11px",padding:"5px 8px",borderRadius:"8px",backgroundColor:"var(--surface-inset)",color:"var(--text-primary)",border:"1px solid var(--border-primary)"}},t("option",{value:"all"},"Todas plataformas"),s.platforms.map(p=>t("option",{key:p.value,value:p.value},p.label||p.value))),t("button",{type:"button","data-quality-measure-now":"true",disabled:s.measuring,onClick:s.onMeasureNow,style:{fontFamily:"inherit",fontSize:"11.5px",fontWeight:600,padding:"5px 11px",borderRadius:"8px",border:"1px solid var(--affordance-accent-prominent, var(--border-primary))",backgroundColor:"var(--affordance-accent-prominent, var(--affordance-selected))",color:"var(--text-on-accent, var(--text-primary))",cursor:s.measuring?"not-allowed":"pointer",opacity:s.measuring?.65:1,whiteSpace:"nowrap"}},s.measuring?s.measureProgress||"Medindo...":"Medir agora"),t("button",{type:"button",disabled:s.loading||s.measuring,onClick:s.onRefresh,style:{fontFamily:"inherit",fontSize:"11px",fontWeight:500,padding:"5px 10px",borderRadius:"8px",border:"1px solid var(--border-primary)",backgroundColor:"var(--affordance-subtle)",color:"var(--text-primary)",cursor:s.loading||s.measuring?"not-allowed":"pointer"}},s.loading?"Atualizando...":"Atualizar"))),c.error&&t("div",{"data-quality-error-banner":"true",style:{fontSize:"11.5px",color:c.status==="stale"?Jt.warn:Jt.error,backgroundColor:"var(--surface-inset)",border:`1px solid ${c.status==="stale"?Jt.warn:Jt.error}`,borderRadius:"8px",padding:"7px 10px"}},c.status==="stale"?`Exibindo \xFAltimo snapshot em cache (${un(c.fetched_at)}) \u2014 falha ao atualizar: ${c.error}`:`N\xE3o foi poss\xEDvel carregar channel-monitor-v2: ${c.error}`))}function r(s){var c,m,p,u,g,y,v,f,x;const C=(c=s.snapshot)==null?void 0:c.data,h=C?.metrics,N=C?.health,b=!!h&&typeof h?.success_rate=="number"&&(h.success_rate>0||typeof h.error_rate=="number"&&h.error_rate>0||h.request_count>0),w=Object.values(s.qualityBench||{}).filter(Boolean),_=!b&&w.length>0,A=w.filter(k=>k.online&&k.toolCallOk).length,$=w.length>0?A/w.length*100:null,S=w.map(k=>k.latencyMs).filter(k=>typeof k=="number"&&Number.isFinite(k)&&k>0).sort((k,B)=>k-B),L=S.length>0?S[Math.floor(S.length*.5)]:null,R=S.length>0?S[Math.min(S.length-1,Math.floor(S.length*.95))]:null,T=w.length>0?Math.round(w.reduce((k,B)=>k+(Number(B.qualityScore)||0),0)/w.length):null,I=$===null?"neutral":$>=80?"ok":$>=50?"warn":"error",F=[{label:"Disponibilidade",value:b?zr(h?.success_rate):_&&$!==null?`${$.toFixed(1)}%`:"\u2014",sub:b?`Erro: ${$r(h?.error_rate)}`:_?`${A}/${w.length} aprovados (benchmark local)`:"Sem amostras no per\xEDodo",tone:b?Ya(N?.error_rate):I},{label:"TTFT p50 / p95",value:h?`${ht((m=h.ttft)==null?void 0:m.p50_ms)} / ${ht((p=h.ttft)==null?void 0:p.p95_ms)}`:"\u2014",sub:((u=h?.ttft)==null?void 0:u.avg_ms)!==null&&((g=h?.ttft)==null?void 0:g.avg_ms)!==void 0?`M\xE9dia: ${ht(h.ttft.avg_ms)}`:_?"Indispon\xEDvel via token MCP":"Primeiro token",tone:Ya(N?.ttft)},{label:"Dura\xE7\xE3o p50 / p95",value:h?`${ht((y=h.duration)==null?void 0:y.p50_ms)} / ${ht((v=h.duration)==null?void 0:v.p95_ms)}`:_&&L!==null?`${ht(L)} / ${ht(R)}`:"\u2014",sub:((f=h?.duration)==null?void 0:f.avg_ms)!==null&&((x=h?.duration)==null?void 0:x.avg_ms)!==void 0?`M\xE9dia: ${ht(h.duration.avg_ms)}`:_?"Lat\xEAncia do benchmark local":"Resposta completa"},{label:"Sa\xFAde geral",value:typeof N?.score=="number"?`${Math.round(N.score)}/100`:_&&T!==null?`${T}/100`:di(N?.overall),sub:C!=null&&C.coverage&&typeof C.coverage.aggregation_lag_seconds=="number"?`Atraso de agrega\xE7\xE3o: ${C.coverage.aggregation_lag_seconds}s`:_?"Score m\xE9dio (benchmark local)":"Monitor de canais",tone:b?Ya(N?.overall):I}];return t("div",{"data-quality-kpi-strip":"true",style:{display:"grid",gridTemplateColumns:"repeat(auto-fit, minmax(150px, 1fr))",gap:"12px"}},F.map(k=>t("div",{key:k.label,className:"ui-card",style:{...Eo,borderLeft:k.tone&&k.tone!=="neutral"?`3px solid ${Oo(k.tone)}`:"1px solid var(--border-primary)",display:"flex",flexDirection:"column",gap:"4px"}},t("span",{style:{display:"inline-flex",alignItems:"center",gap:"6px",fontSize:"11.5px",fontWeight:500,color:"var(--text-secondary)"}},k.tone&&k.tone!=="neutral"?t("span",{style:{width:"6px",height:"6px",borderRadius:"50%",backgroundColor:Oo(k.tone),flexShrink:0}}):null,k.label),t("div",{style:{fontSize:"17px",fontWeight:700,color:"var(--text-primary)",...Ea}},k.value),t("span",{style:{fontSize:"11px",color:"var(--text-secondary)",...Ea}},k.sub))))}function i(s){return t("div",{"data-quality-models-table":"true",className:"ui-card",style:{...Eo,display:"flex",flexDirection:"column",gap:"10px"}},t("div",{style:{display:"flex",alignItems:"center",justifyContent:"space-between",flexWrap:"wrap",gap:"8px"}},t("span",{style:{fontSize:"13px",fontWeight:600,color:"var(--text-primary)"}},`Modelos (${s.rows.length})`),t("span",{style:{fontSize:"11px",color:"var(--text-secondary)"}},"Disponibilidade e lat\xEAncia do gateway com benchmark local de tool-calling")),s.rows.length===0?t("div",{"data-quality-empty-state":"true",style:{display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",gap:"10px",padding:"24px 16px",borderRadius:"12px",backgroundColor:"var(--surface-inset)",border:"1px dashed var(--border-primary)",textAlign:"center"}},t("span",{style:{fontSize:"13px",fontWeight:500,color:"var(--text-primary)"}},"Nenhuma medi\xE7\xE3o ainda. Medir agora leva ~1 min."),t("button",{type:"button","data-quality-empty-measure":"true",disabled:s.measuring,onClick:s.onMeasureNow,style:{fontFamily:"inherit",fontSize:"12px",fontWeight:600,padding:"6px 14px",borderRadius:"8px",border:"1px solid var(--affordance-accent-prominent, var(--border-primary))",backgroundColor:"var(--affordance-accent-prominent, var(--affordance-selected))",color:"var(--text-on-accent, var(--text-primary))",cursor:s.measuring?"not-allowed":"pointer"}},s.measuring?s.measureProgress||"Medindo...":"Medir agora")):t("div",{style:{overflowX:"auto"}},t("table",{style:{width:"100%",borderCollapse:"collapse",fontSize:"12px",...Ea}},t("thead",null,t("tr",{style:{textAlign:"left",color:"var(--text-secondary)",borderBottom:"1px solid var(--border-primary)"}},["Modelo","Canal","Score","Disponibilidade","TTFT p50 / p95","Dura\xE7\xE3o p50 / p95","Erros","Tool-calling"].map(c=>t("th",{key:c,style:{padding:"7px 8px",fontWeight:600,fontSize:"11px",whiteSpace:"nowrap"}},c)))),t("tbody",null,s.rows.map(c=>{const m=Ya(c.healthBand),p=c.bench,u=p?p.toolCallOk&&p.online?"ok":p.online||p.errorKind==="auth_error"?"warn":"error":"neutral",g=p?p.errorKind==="auth_error"?"Sem chave local":p.toolCallOk?`OK (${p.qualityScore}/100)`:`Falha (${p.qualityScore}/100)`:"Sem bench",y=typeof p?.qualityScore=="number"?Math.max(0,Math.min(100,Math.round(p.qualityScore))):typeof c.healthScore=="number"?Math.max(0,Math.min(100,Math.round(c.healthScore))):typeof c.availabilityPct=="number"?Math.max(0,Math.min(100,Math.round(c.availabilityPct))):null,v=y===null?"neutral":y>=80?"ok":y>=50?"warn":"error";return t("tr",{key:c.key,style:{borderBottom:"1px solid var(--border-primary)"}},t("td",{style:{padding:"8px",fontWeight:500,color:"var(--text-primary)",whiteSpace:"nowrap"}},c.model),t("td",{style:{padding:"8px",color:"var(--text-secondary)",whiteSpace:"nowrap"}},c.platform||"\u2014"),t("td",{style:{padding:"8px",whiteSpace:"nowrap",minWidth:"116px"}},t("div",{style:{display:"flex",alignItems:"center",gap:"8px"}},t("div",{"data-quality-score-bar":"true",style:{width:"64px",height:"5px",borderRadius:"999px",backgroundColor:"var(--surface-inset)",overflow:"hidden",flexShrink:0}},y!==null&&t("div",{style:{width:`${Math.max(4,y)}%`,height:"100%",borderRadius:"999px",backgroundColor:Oo(v)}})),t("span",{style:{fontSize:"11.5px",fontWeight:600,color:"var(--text-primary)"}},y!==null?`${y}`:"\u2014"))),t("td",{style:{padding:"8px",whiteSpace:"nowrap"}},t("div",{style:{display:"inline-flex",alignItems:"center",gap:"6px"}},t("span",{style:{fontWeight:600,color:"var(--text-primary)"}},c.availabilityPct!==null?`${c.availabilityPct.toFixed(1)}%`:"\u2014"),c.hasGatewayData&&t(o,{tone:m,label:c.healthScore!==null?`${Math.round(c.healthScore)}`:di(c.healthBand)}))),t("td",{style:{padding:"8px",color:"var(--text-primary)",whiteSpace:"nowrap"}},`${ht(c.ttftP50Ms)} / ${ht(c.ttftP95Ms)}`),t("td",{style:{padding:"8px",color:"var(--text-secondary)",whiteSpace:"nowrap"}},c.durationP50Ms!==null||c.durationP95Ms!==null?`${ht(c.durationP50Ms)} / ${ht(c.durationP95Ms)}`:typeof p?.latencyMs=="number"&&p.latencyMs>0?`${ht(p.latencyMs)} (bench)`:"\u2014"),t("td",{style:{padding:"8px",color:c.errorRatePct!==null&&c.errorRatePct>=5?Jt.error:c.errorRatePct!==null&&c.errorRatePct>0?Jt.warn:"var(--text-secondary)",whiteSpace:"nowrap"}},c.errorRatePct!==null?`${c.errorRatePct.toFixed(2)}%`:"\u2014"),t("td",{style:{padding:"8px",whiteSpace:"nowrap"}},t(o,{tone:u,label:g,title:p?`${p.errorMsg||"Tool-calling verificado"} (${un(p.testedAt)})`:"Execute o benchmark local na aba Ranking ou Autopiloto"})))})))))}function l(s){var c;const m=el((c=s.matrixState)==null?void 0:c.data);return t("div",{"data-quality-matrix":"true",className:"ui-card",style:{...Eo,display:"flex",flexDirection:"column",gap:"10px"}},t("div",{style:{display:"flex",alignItems:"center",justifyContent:"space-between",flexWrap:"wrap",gap:"8px"}},t("span",{style:{fontSize:"13px",fontWeight:600,color:"var(--text-primary)"}},"Matriz Canal \xD7 Modelo"),t("div",{style:{display:"inline-flex",gap:"4px"}},[{id:"platform_model",label:"Plataforma \xD7 Modelo"},{id:"platform_group_model",label:"Canal/Grupo \xD7 Modelo"}].map(p=>{const u=s.groupBy===p.id;return t("button",{key:p.id,type:"button",onClick:()=>s.onChangeGroupBy(p.id),style:{fontFamily:"inherit",fontSize:"11px",fontWeight:u?600:500,padding:"4px 8px",borderRadius:"6px",border:"1px solid var(--border-primary)",backgroundColor:u?"var(--affordance-selected)":"transparent",color:u?"var(--text-primary)":"var(--text-secondary)",cursor:"pointer"}},p.label)}))),m.channels.length===0||m.models.length===0?t("div",{style:{fontSize:"12px",color:"var(--text-secondary)",padding:"10px 0"}},"Sem combina\xE7\xF5es canal \xD7 modelo registradas neste per\xEDodo."):t("div",{style:{overflowX:"auto"}},t("table",{style:{width:"100%",borderCollapse:"separate",borderSpacing:"4px",fontSize:"11.5px",...Ea}},t("thead",null,t("tr",null,t("th",{style:{textAlign:"left",padding:"6px 8px",color:"var(--text-secondary)",fontWeight:600}},"Canal"),m.models.map(p=>t("th",{key:p,style:{textAlign:"center",padding:"6px 8px",color:"var(--text-secondary)",fontWeight:600,whiteSpace:"nowrap"}},p)))),t("tbody",null,m.channels.map(p=>t("tr",{key:p},t("td",{style:{padding:"6px 8px",fontWeight:600,color:"var(--text-primary)",whiteSpace:"nowrap"}},p),m.models.map(u=>{var g,y,v,f,x,C,h,N;const b=(g=m.cells[p])==null?void 0:g[u];if(!b)return t("td",{key:`${p}::${u}`,style:{textAlign:"center",padding:"6px 8px",borderRadius:"8px",backgroundColor:"var(--surface-inset)",color:"var(--text-secondary)"}},"\u2014");const w=Ya((y=b.health)==null?void 0:y.overall),_=w==="neutral"?"var(--border-primary)":Oo(w);return t("td",{key:`${p}::${u}`,title:`${p} / ${u} \u2014 Sa\xFAde: ${di((v=b.health)==null?void 0:v.overall)}`,style:{textAlign:"center",padding:"6px 8px",borderRadius:"8px",backgroundColor:"var(--surface-inset)",border:`1px solid ${_}`,whiteSpace:"nowrap"}},t("div",{style:{fontWeight:600,color:"var(--text-primary)"}},zr((f=b.metrics)==null?void 0:f.success_rate)),t("div",{style:{fontSize:"10.5px",color:"var(--text-secondary)"}},`p50 ${ht(((C=(x=b.metrics)==null?void 0:x.ttft)==null?void 0:C.p50_ms)??((N=(h=b.metrics)==null?void 0:h.duration)==null?void 0:N.p50_ms))}`))})))))))}function d(s){var c,m;const p=((m=(c=s.errorsState)==null?void 0:c.data)==null?void 0:m.items)||[];return t("div",{"data-quality-errors":"true",className:"ui-card",style:{...Eo,display:"flex",flexDirection:"column",gap:"8px"}},t("div",{style:{display:"flex",alignItems:"center",justifyContent:"space-between",flexWrap:"wrap",gap:"6px"}},t("span",{style:{fontSize:"13px",fontWeight:600,color:"var(--text-primary)"}},`Erros recentes (${p.length})`),t("span",{style:{fontSize:"11px",color:"var(--text-secondary)"}},"Taxonomia do monitor de canais")),p.length===0?t("div",{style:{fontSize:"12px",color:"var(--text-secondary)",padding:"8px 0"}},"Nenhum erro registrado no per\xEDodo."):t("div",{style:{display:"flex",flexDirection:"column",gap:"6px"}},p.map(u=>t("div",{key:u.category,style:{display:"flex",alignItems:"center",justifyContent:"space-between",flexWrap:"wrap",gap:"8px",padding:"7px 10px",borderRadius:"8px",backgroundColor:"var(--surface-inset)",border:"1px solid var(--border-primary)",opacity:u.ignored?.65:1,...Ea}},t("div",{style:{display:"flex",alignItems:"center",gap:"8px",flexWrap:"wrap"}},t("span",{style:{fontSize:"12px",fontWeight:600,color:"var(--text-primary)"}},u.category),u.ignored&&t(o,{tone:"neutral",label:"Ignorado no score"}),u.details&&u.details.length>0&&t("span",{style:{fontSize:"11px",color:"var(--text-secondary)"}},u.details.slice(0,2).map(g=>[g.platform,g.model,g.status_code?`HTTP ${g.status_code}`:null].filter(Boolean).join(" \u2014 ")).filter(Boolean).join(", "))),t("div",{style:{display:"flex",alignItems:"center",gap:"8px"}},u.count>0&&t("span",{style:{fontSize:"11px",color:"var(--text-secondary)"}},`${u.count}\xD7`),t("span",{style:{fontSize:"12px",fontWeight:600,color:u.ignored?"var(--text-secondary)":Jt.error}},$r(u.rate)))))))}return function(s){const[c,m]=e.useState("24h"),[p,u]=e.useState("all"),[g,y]=e.useState("platform_model"),[v,f]=e.useState(!1),[x,C]=e.useState(!1),[h,N]=e.useState(null),[b,w]=e.useState(()=>s.initialBundle??null),_=e.useCallback(async()=>{if(!(s.initialBundle&&!s.token&&!s.loadToken)){f(!0);try{let T=String(s.token||"").trim();!T&&typeof s.loadToken=="function"&&(T=String(await s.loadToken()||"").trim());const I={range:c,...p!=="all"?{platforms:[p]}:{}},F=await Ir(a,T,I,g);w(F)}finally{f(!1)}}},[c,p,g,s.token]),A=e.useCallback(async()=>{var T,I;if(!x){C(!0),N("Medindo...");try{typeof s.onMeasureNow=="function"?await s.onMeasureNow(F=>N(F)):(T=s.onNotify)==null||T.call(s,{type:"info",text:"Medi\xE7\xE3o local indispon\xEDvel neste contexto."}),await _()}catch(F){(I=s.onNotify)==null||I.call(s,{type:"error",text:`Erro ao medir modelos: ${F?.message||"falha inesperada"}`})}finally{C(!1),N(null)}}},[x,s.onMeasureNow,s.onNotify,_]);e.useEffect(()=>{s.initialBundle||_()},[_,s.initialBundle]);const $=e.useMemo(()=>{var T,I,F,k;const B=((I=(T=b?.dimensions)==null?void 0:T.data)==null?void 0:I.platforms)||[];return B.length>0?B.map(E=>({value:E.value,label:E.label||E.value})):Array.from(new Set((((k=(F=b?.models)==null?void 0:F.data)==null?void 0:k.items)||[]).map(E=>E.platform).filter(Boolean))).map(E=>({value:E,label:E}))},[b]),S=e.useMemo(()=>{var T,I;return Ys((I=(T=b?.models)==null?void 0:T.data)==null?void 0:I.items,s.qualityBench)},[b,s.qualityBench]),L=e.useMemo(()=>rd(b,s.qualityBench),[b,s.qualityBench]),R=e.useMemo(()=>{let T=0,I=0,F=0,k=L.fetched_at||null;if(k){const B=Date.parse(k);Number.isFinite(B)&&(F=B)}for(const B of S){const E=B.bench;if(E!=null&&E.testedAt){const Q=Date.parse(E.testedAt);Number.isFinite(Q)&&Q>F&&(F=Q,k=E.testedAt)}if(E)E.online&&E.toolCallOk?T+=1:I+=1;else{const Q=Ya(B.healthBand);Q==="ok"?T+=1:Q==="error"&&(I+=1)}}return{measuredCount:S.length,approvedCount:T,rejectedCount:I,lastMeasuredIso:k}},[S,L.fetched_at]);return t("div",{"data-quality-tab":"true",style:{display:"flex",flexDirection:"column",gap:"12px",fontFamily:"inherit"}},t(n,{range:c,onChangeRange:m,platform:p,platforms:$,onChangePlatform:u,loading:v,measuring:x,measureProgress:h,onMeasureNow:()=>void A(),onRefresh:()=>void _(),aggStatus:L,measuredCount:R.measuredCount,approvedCount:R.approvedCount,rejectedCount:R.rejectedCount,lastMeasuredIso:R.lastMeasuredIso}),t(r,{snapshot:b?.snapshot??null,qualityBench:s.qualityBench}),t(i,{rows:S,modelsState:b?.models??null,measuring:x,measureProgress:h,onMeasureNow:()=>void A()}),t(l,{matrixState:b?.matrix??null,groupBy:g,onChangeGroupBy:y}),t(d,{errorsState:b?.errors??null}))}}const Cn=[{id:"ranking",label:"Ranking",title:"Ranking de modelos",description:"Compara disponibilidade, lat\xEAncia, custo e qualidade dos modelos dispon\xEDveis para escolha autom\xE1tica."},{id:"router",label:"Roteador local",title:"Roteador local",description:"Gerencia os tiers locais, cobertura das APIs, circuit breakers e registros recentes de failover."},{id:"autopilot",label:"Autopiloto e VIP",title:"Autopiloto e VIP",description:"Controla a troca autom\xE1tica em caso de falha, prote\xE7\xE3o priorit\xE1ria dos agentes VIP e quarentenas ativas."}];function sd(a,e){var t;const o=a.createElement,n=(t=e.hostUI)==null?void 0:t.Tabs,r=Number(e.quarantinesCount),i=Number.isFinite(r)&&r>0?Math.trunc(r):0,l=Cn.map(s=>({value:s.id,label:s.id==="autopilot"&&i>0?`${s.label} (${i})`:s.label})),d={display:"flex",alignItems:"center",flexWrap:"nowrap",overflowX:"auto",maxWidth:"100%"};return typeof n=="function"?o("div",{className:"nm-routing-subnav","data-testid":"routing-subnav","data-host-ui-segmented":"true",style:d},o(n,{value:e.active,items:l,label:"Subse\xE7\xF5es de Roteamento",onValueChange:e.onChange,variant:"segmented"})):o("div",{className:"nm-routing-subnav","data-testid":"routing-subnav","data-host-ui-segmented":"false",style:d},o("div",{className:"nm-segmented",role:"tablist","aria-label":"Subse\xE7\xF5es de Roteamento",style:{display:"inline-flex",flexWrap:"nowrap",whiteSpace:"nowrap",flexShrink:0}},l.map(s=>{const c=e.active===s.value;return o("button",{key:s.value,type:"button",role:"tab",className:"nm-seg-btn","aria-selected":c?"true":"false","data-active":c?"true":"false",onClick:()=>e.onChange(s.value),style:{display:"inline-flex",alignItems:"center",height:"28px",fontFamily:"inherit",fontSize:"12px",lineHeight:1.2,whiteSpace:"nowrap",flexShrink:0}},s.label)})))}function ld(a){const e=a.react,t=e.createElement;return function(o){const[n,r]=e.useState(o.initialSubsection??"ranking"),i=Cn.find(d=>d.id===n)??Cn[0],l=n==="router"?o.routerElement:n==="autopilot"?o.autopilotElement:o.rankingElement;return t("section",{className:"nm-routing-tab","data-testid":"routing-tab","data-active-subsection":n,style:{display:"flex",flexDirection:"column",gap:"14px",minWidth:0,maxWidth:"100%"}},sd(e,{active:n,onChange:r,quarantinesCount:o.quarantinesCount,hostUI:o.hostUI}),t("header",{className:"nm-routing-sub-header","data-testid":"routing-subsection-header",style:{display:"flex",flexDirection:"column",gap:"2px"}},t("h3",{"data-testid":"routing-subsection-title",style:{margin:0,fontSize:"15px",fontWeight:600,lineHeight:"20px",color:"var(--text-primary, var(--nm-fg))"}},i.title),t("p",{"data-testid":"routing-subsection-description",style:{margin:0,fontSize:"12.5px",lineHeight:"18px",color:"var(--text-secondary, var(--nm-muted))"}},i.description)),l)}}const Yt=Object.freeze({dark:{ok:"#4cc38a",warn:"#e0a43a",err:"#e5484d"},light:{ok:"#1f9d63",warn:"#b7791f",err:"#d13438"}}),dd=`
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
`;function Mp(a,e,t,o){const n=a.createElement,r=zo(t),i=e?.RelativeTime;return typeof i=="function"&&r!==null?n(i,{timestamp:r}):fn(t,o)}function ud(a,e){return e==="tokens"?a.tokens:e==="requests"?a.requests:a.cost}function cd(a,e){return e==="tokens"?cn(a):e==="requests"?oa(a):Ia(a)}function Ap(a,e){var t;const o=(t=a?.trend.data)==null?void 0:t.average7d;return o?e==="tokens"?o.avgDailyTokens:e==="requests"?o.avgDailyRequests:o.avgDailyCost:null}function pd(a){const e=a.react,t=e.createElement,o=vn(a);function n(l){var d,s,c,m;const p=((d=l.block)==null?void 0:d.status)??"empty",u=((s=l.block)==null?void 0:s.source)==="cache"&&(p==="live"||p==="empty")?"stale":p,g=u==="live"?"ok":u==="stale"?"warn":u==="error"?"err":"neutral",y=u==="live"?"Ao vivo":u==="stale"?"Em cache":u==="error"?"Erro":"Sem leitura";return t("span",{className:"ov-meta-line","data-block-status":u,"data-block-source":((c=l.block)==null?void 0:c.source)??"none",title:l.sourceLabel},t("span",{className:"ov-meta-status"},t("span",{className:"ov-dot","data-tone":g,"aria-hidden":"true"}),t("span",null,y)),((m=l.block)==null?void 0:m.fetched_at)&&t("span",{className:"ov-num"},Mp(e,o,l.block.fetched_at,l.nowMs)))}const r=ni(e);function i(l){const d=e.useMemo(()=>l.points.length<=l.range?l.points:l.points.slice(-l.range),[l.points,l.range]).map(c=>({id:c.date,label:c.labelShort,value:ud(c,l.metric),isPartialToday:c.isPartialToday,tooltipTitle:c.isPartialToday?`${c.labelShort} (hoje, parcial)`:c.labelShort,tooltipValue:cd(ud(c,l.metric),l.metric),tooltipSub:`${cn(c.tokens)} tokens, ${oa(c.requests)} requisi\xE7\xF5es`})),s=l.avgValue!==null&&Number.isFinite(l.avgValue)&&l.avgValue>0?`m\xE9dia 7d ${cd(l.avgValue,l.metric)}`:void 0;return t(r,{points:d,width:680,height:160,accentColor:"var(--ov-accent)",panelBgColor:"var(--ov-bg-panel)",gridColor:"var(--ov-border)",mutedColor:"var(--ov-fg-ter)",borderStrongColor:"var(--ov-border-strong)",surfaceInsetColor:"var(--ov-surface-inset)",avgValue:l.avgValue,avgLabel:s,ariaLabel:`Curva de ${l.metric} dos \xFAltimos ${l.range} dias`,emptyLabel:"Sem pontos de uso registrados neste per\xEDodo.",wrapperAttr:{"data-overview-chart":"true"}})}return function(l){var d,s,c,m,p,u,g,y;const[v,f]=e.useState(()=>l.initialSnapshot??null),[x,C]=e.useState(()=>l.initialLoading??(!l.initialSnapshot&&!!(l.token||l.loadToken))),[h,N]=e.useState("cost"),[b,w]=e.useState(30),[_,A]=e.useState("group"),$=l.nowMs??Date.now(),S=e.useCallback(async()=>{if(!(l.initialSnapshot&&!l.token&&!l.loadToken)){C(!0);try{let j=String(l.token||"").trim();!j&&typeof l.loadToken=="function"&&(j=String(await l.loadToken()||"").trim());const le=await il(a,{token:j,nowMs:l.nowMs,catalogSnapshot:l.catalogSnapshot});f(le),typeof l.onRefresh=="function"&&l.onRefresh()}finally{C(!1)}}},[l.token,l.loadToken,l.initialSnapshot,l.nowMs,l.catalogSnapshot]);e.useEffect(()=>{if(l.initialSnapshot){f(l.initialSnapshot),C(!!l.initialLoading);return}!l.token&&!l.loadToken||S()},[l.initialSnapshot,l.initialLoading,l.token,S]);const L=x&&!v,R=v?.balance??null,T=v?.trend??null,I=Ap(v,h),F=((d=T?.data)==null?void 0:d.runway.sentence)||"Ainda sem hist\xF3rico para estimar a dura\xE7\xE3o do saldo",k=t("section",{className:"ov-card","data-overview-block":"autonomy"},L?t(e.Fragment,null,t("span",{className:"ov-skel",style:{width:"120px",height:"14px"}}),t("span",{className:"ov-skel",style:{width:"210px",height:"36px"}}),t("span",{className:"ov-skel",style:{width:"68%",height:"16px"}}),t("span",{className:"ov-skel",style:{width:"100%",height:"148px"}})):t(e.Fragment,null,t("div",{className:"ov-hero-top"},t("div",{className:"ov-hero-balance-wrap"},t("span",{className:"ov-hero-kicker"},"Saldo dispon\xEDvel"),R?.status==="error"?t("div",{className:"ov-block-error","data-block-error":"balance"},za("o saldo",R.error)):t("div",{className:"ov-hero-balance","data-overview-balance":"true"},Ia(((s=R?.data)==null?void 0:s.balanceUsd)??null)),t("p",{className:"ov-hero-sentence","data-overview-runway":"true"},F)),t("div",{className:"ov-controls-row"},t("div",{className:"ov-seg",role:"group","aria-label":"M\xE9trica da curva"},[{id:"cost",label:"Custo"},{id:"tokens",label:"Tokens"},{id:"requests",label:"Requisi\xE7\xF5es"}].map(j=>t("button",{key:j.id,type:"button",className:"ov-seg-btn","data-metric":j.id,"data-active":h===j.id?"true":"false",onClick:()=>N(j.id)},j.label))),t("div",{className:"ov-seg",role:"group","aria-label":"Janela da curva"},[{id:7,label:"7 dias"},{id:30,label:"30 dias"}].map(j=>t("button",{key:j.id,type:"button",className:"ov-seg-btn","data-range":String(j.id),"data-active":b===j.id?"true":"false",onClick:()=>w(j.id)},j.label))),t("button",{type:"button",className:"ov-refresh-btn",disabled:x,onClick:()=>void S()},x?"Atualizando...":"Atualizar"))),T?.status==="error"?t("div",{className:"ov-block-error","data-block-error":"trend"},za("a curva de gasto",T.error)):t(i,{points:((c=T?.data)==null?void 0:c.points)||[],metric:h,range:b,avgValue:I}),t("div",{className:"ov-hero-foot"},t(n,{block:T??R,sourceLabel:"NexusMind API",nowMs:$}),((p=(m=T?.data)==null?void 0:m.average7d)==null?void 0:p.hasHistory)&&t("span",{className:"ov-hint"},"M\xE9dia de 7 dias completos (exclui hoje parcial)"),(R?.status==="stale"||T?.status==="stale")&&t("span",{className:"ov-stale-note"},"Exibindo \xFAltimo snapshot em cache enquanto o gateway responde.")))),B=v?.today??null,E=B?.data??null,Q=t("section",{className:"ov-today-wrap","data-overview-block":"today"},t("div",{className:"ov-today-head"},t("div",{style:{display:"flex",alignItems:"baseline",gap:"8px",flexWrap:"wrap"}},t("h2",{className:"ov-section-title"},"Hoje"),t("span",{className:"ov-hint"},"Total real do servidor (hoje, parcial)")),t(n,{block:B,sourceLabel:"dashboard/stats",nowMs:$})),L?t("div",{style:{padding:"14px 18px",display:"grid",gridTemplateColumns:"repeat(4, 1fr)",gap:"12px"}},[0,1,2,3].map(j=>t("span",{key:j,className:"ov-skel",style:{height:"54px"}}))):B?.status==="error"?t("div",{style:{padding:"14px 18px"}},t("div",{className:"ov-block-error","data-block-error":"today"},za("os dados de hoje",B.error))):t("div",{className:"ov-today"},t("div",{className:"ov-today-cell"},t("span",{className:"ov-today-label"},"Gasto at\xE9 agora"),t("span",{className:"ov-today-val"},Ia(E?.costUsd??null)),E!=null&&E.costDelta.label?t("span",{className:"ov-today-delta","data-tone":E.costDelta.tone},E.costDelta.label):null),t("div",{className:"ov-today-cell"},t("span",{className:"ov-today-label"},"Tokens"),t("span",{className:"ov-today-val"},cn(E?.tokens??null)),E!=null&&E.tokensDelta.label?t("span",{className:"ov-today-delta","data-tone":E.tokensDelta.tone},E.tokensDelta.label):null),t("div",{className:"ov-today-cell"},t("span",{className:"ov-today-label"},"Requisi\xE7\xF5es"),t("span",{className:"ov-today-val"},oa(E?.requests??null)),E!=null&&E.requestsDelta.label?t("span",{className:"ov-today-delta","data-tone":E.requestsDelta.tone},E.requestsDelta.label):null),t("div",{className:"ov-today-cell"},t("span",{className:"ov-today-label"},"At\xE9 o primeiro token"),t("span",{className:"ov-today-val"},pn(E?.ttftMs??null)),t("span",{className:"ov-today-delta","data-tone":"neutral"},"mediana p50")))),M=v?.money??null,P=_==="group"?((u=M?.data)==null?void 0:u.groups)||[]:((g=M?.data)==null?void 0:g.models)||[],H=P.reduce((j,le)=>Math.max(j,le.costUsd),0),ne=t("section",{className:"ov-card","data-overview-block":"money"},t("div",{className:"ov-section-head"},t("div",{style:{display:"flex",flexDirection:"column",gap:"2px"}},t("h2",{className:"ov-section-title"},"Para onde vai o dinheiro"),t("span",{className:"ov-hint"},(y=M?.data)!=null&&y.sampleNotice?`\xDAltimos 30 dias (${M.data.sampleNotice})`:"\xDAltimos 30 dias")),t("div",{className:"ov-seg",role:"group","aria-label":"Agrupar gasto"},[{id:"group",label:"Grupo"},{id:"model",label:"Modelo"}].map(j=>t("button",{key:j.id,type:"button",className:"ov-seg-btn","data-money-mode":j.id,"data-active":_===j.id?"true":"false",onClick:()=>A(j.id)},j.label)))),L?t("div",{style:{display:"flex",flexDirection:"column",gap:"12px"}},[0,1,2,3].map(j=>t("span",{key:j,className:"ov-skel",style:{height:"28px"}}))):M?.status==="error"?t("div",{className:"ov-block-error","data-block-error":"money"},za("a distribui\xE7\xE3o de gasto",M.error)):P.length===0?t("div",{style:{fontSize:"12.5px",color:"var(--ov-fg-ter)",padding:"8px 0"}},"Nenhum gasto registrado nos \xFAltimos 30 dias."):t("div",{className:"ov-bars"},P.slice(0,8).map(j=>{const le=H>0&&j.costUsd>0?Math.max(3,Math.min(100,j.costUsd/H*100)):0;return t("div",{key:j.id,className:"ov-bar-row","data-money-item":j.name},t("div",{className:"ov-bar-head"},t("span",{className:"ov-bar-name","data-unused":j.unused?"true":"false"},j.name),t("span",{className:"ov-bar-right"},!j.unused&&t("span",{className:"ov-bar-cost"},Ia(j.costUsd)),t("span",{className:"ov-bar-sub"},j.subtitle))),t("div",{className:"ov-bar-track"},t("div",{className:"ov-bar-fill",style:{width:`${le.toFixed(1)}%`}})))}))),U=v?.health??null,q=U?.data||[],ie=t("section",{className:"ov-card","data-overview-block":"health"},t("div",{className:"ov-section-head"},t("div",{style:{display:"flex",flexDirection:"column",gap:"2px"}},t("h2",{className:"ov-section-title"},"Sa\xFAde dos grupos"),t("span",{className:"ov-hint"},"\xDAltimas 24 horas")),t(n,{block:U,sourceLabel:"channel-monitor-v2",nowMs:$})),L?t("div",{style:{display:"flex",flexDirection:"column",gap:"12px"}},[0,1,2,3].map(j=>t("span",{key:j,className:"ov-skel",style:{height:"30px"}}))):U?.status==="error"?t("div",{className:"ov-block-error","data-block-error":"health"},za("a sa\xFAde dos grupos",U.error)):q.length===0?t("div",{style:{fontSize:"12.5px",color:"var(--ov-fg-ter)",padding:"8px 0"}},"Sem medi\xE7\xE3o de sa\xFAde ainda"):t("div",{className:"ov-health-list"},q.map(j=>t("div",{key:j.id,className:"ov-health-row","data-health-group":j.name},t("div",{className:"ov-health-main"},t("span",{className:"ov-health-name-wrap"},t("span",{className:"ov-dot","data-tone":j.tone,"aria-hidden":"true"}),t("span",{className:"ov-health-name"},j.name)),t("span",{className:"ov-health-metrics"},t("span",null,Io(j.availabilityPct,1)),t("span",{style:{color:"var(--ov-fg-ter)"}},pn(j.ttftP50Ms)))),j.cause&&t("div",{className:"ov-health-cause","data-tone":j.tone},j.cause))))),D=v?.agents??null,Y=D?.data??null,te=(Y?.report.agents||[]).filter(j=>j.agent!==da),de=te.reduce((j,le)=>Math.max(j,le.actual_cost),0),_e=t("section",{className:"ov-card","data-overview-block":"agents"},t("div",{className:"ov-section-head"},t("div",{style:{display:"flex",flexDirection:"column",gap:"2px"}},t("h2",{className:"ov-section-title"},"Gasto por agente"),t("span",{className:"ov-hint"},Y!=null&&Y.sampleNotice?`Quem do Buzz est\xE1 consumindo o saldo (${Y.sampleNotice})`:"Quem do Buzz est\xE1 consumindo o saldo")),t(n,{block:D,sourceLabel:"usage",nowMs:$})),L?t("span",{className:"ov-skel",style:{height:"72px"}}):D?.status==="error"?t("div",{className:"ov-block-error","data-block-error":"agents"},za("o gasto por agente",D.error)):!(Y!=null&&Y.hasAttributedAgents)||te.length===0?t("div",{className:"ov-empty-agents","data-agents-empty-state":"true"},t("p",null,t("strong",null,"Os agentes ainda n\xE3o se identificam ao roteador. "),"Ative a identifica\xE7\xE3o para ver o gasto de cada agente aqui e nos KPIs do OrgFy. A sincroniza\xE7\xE3o grava uma chave local por agente; nada muda na sua conta do NexusMind."),t("div",{className:"ov-empty-agents-cta"},t("button",{type:"button",className:"ov-btn-disabled",disabled:!0,"aria-disabled":"true"},"Ativar identifica\xE7\xE3o"),t("span",{className:"ov-hint"},"Aguardando libera\xE7\xE3o"))):t("div",{className:"ov-bars"},te.map(j=>{const le=de>0&&j.actual_cost>0?Math.max(3,Math.min(100,j.actual_cost/de*100)):0;return t("div",{key:j.agent,className:"ov-bar-row","data-agent-row":j.agent},t("div",{className:"ov-bar-head"},t("span",{className:"ov-bar-name"},j.agent),t("span",{className:"ov-bar-right"},t("span",{className:"ov-bar-cost"},Ia(j.actual_cost)),t("span",{className:"ov-bar-sub"},`${oa(j.requests)} ${j.requests===1?"requisi\xE7\xE3o":"requisi\xE7\xF5es"}`))),t("div",{className:"ov-bar-track"},t("div",{className:"ov-bar-fill",style:{width:`${le.toFixed(1)}%`}})))})));return t("div",{className:"ov-root","data-overview-tab":"true"},t("style",{"data-overview-tab-css":"true"},dd),k,Q,t("div",{className:"ov-grid2"},ne,ie),_e)}}const md="nexusmind.models.filters.v1",gd=5*60*1e3,Nn=Object.freeze({search:"",providers:[],group:"all",state:"active",designation:"all",quality:"all",cost:"all",sort:"most_used_30d",pageSize:ri}),Ip=new Set(["active","disabled","all"]),zp=new Set(["all","auto","vip","blocked"]),$p=new Set(["all","approved","rejected","unmeasured"]),Tp=new Set(["all","free","up_to_1","up_to_5","above_5"]),Fp=new Set(["most_used_30d","name","cost","latency","score"]),Lp=new Set([25,50,100]);function fd(a,e={...Nn,providers:[]}){const t=Array.isArray(a.providers)?Array.from(new Set(a.providers.map(c=>String(c||"").trim().toLowerCase()).filter(c=>!!c&&c in Ht))):[...e.providers],o=Ip.has(a.state)?a.state:e.state,n=zp.has(a.designation)?a.designation:e.designation,r=$p.has(a.quality)?a.quality:e.quality,i=Tp.has(a.cost)?a.cost:e.cost,l=Fp.has(a.sort)?a.sort:e.sort,d=Number(a.pageSize),s=Lp.has(d)?d:e.pageSize;return{search:typeof a.search=="string"?a.search:e.search,providers:t,group:typeof a.group=="string"&&a.group.trim()?a.group.trim():e.group,state:o,designation:n,quality:r,cost:i,sort:l,pageSize:s}}function vd(a){return a.search.trim()!==""||a.providers.length>0||a.group!=="all"||a.state!=="active"||a.designation!=="all"||a.quality!=="all"||a.cost!=="all"||a.sort!=="most_used_30d"}function ui(a){let e=0;return a.group!=="all"&&(e+=1),a.state!=="active"&&(e+=1),a.designation!=="all"&&(e+=1),a.quality!=="all"&&(e+=1),a.cost!=="all"&&(e+=1),e}const Mn=new Map;function hd(a){const e=a.trim();return e?`${e.slice(0,12)}:${e.length}`:""}function ci(a,e=Date.now()){const t=hd(a);if(!t)return null;const o=Mn.get(t);return o?e-o.fetchedAt>gd?(Mn.delete(t),null):o:null}function yd(a,e,t=Date.now()){const o=hd(a);o&&Mn.set(o,{...e,fetchedAt:t})}function Op(){Mn.clear()}const pi=Object.freeze([{id:"enable_filtered",label:"Ativar filtrados",destructive:!1},{id:"disable_filtered",label:"Desativar filtrados",destructive:!0,confirmTitle:"Desativar modelos filtrados?",confirmDescription:"Os modelos ativos no filtro atual ser\xE3o ocultados do cat\xE1logo e removidos na pr\xF3xima sincroniza\xE7\xE3o."},{id:"disable_free",label:"Desativar modelos :free",destructive:!0,confirmTitle:"Desativar modelos :free?",confirmDescription:"Todos os modelos gratuitos (:free) do cat\xE1logo ser\xE3o desativados para evitar limites de taxa."},{id:"test_visible",label:"Testar vis\xEDveis",destructive:!1},{id:"qualify_visible",label:"Qualificar vis\xEDveis",destructive:!1},{id:"protect_vips",label:"Proteger VIPs",destructive:!1},{id:"disable_unavailable",label:"Desativar com erro",destructive:!0,confirmTitle:"Desativar modelos com falha no teste?",confirmDescription:"Modelos que falharam nos testes recentes ser\xE3o desativados do cat\xE1logo local."},{id:"refresh_catalog",label:"Atualizar cat\xE1logo",destructive:!1}]),bd=Object.freeze([{value:"most_used_30d",label:"Mais usado (30 d)"},{value:"name",label:"Nome"},{value:"cost",label:"Custo"},{value:"latency",label:"Lat\xEAncia"},{value:"score",label:"Nota"}]);function xd(a){const e=Number.isFinite(a)?Math.max(0,Math.floor(a)):0;return e===0?"Ainda n\xE3o usado":e===1?"Usado por 1 agente":`Usado por ${e} agentes`}function kd(a){return typeof a!="number"||!Number.isFinite(a)||a<=0?"\u2014":ti(a)}function wd(a){return typeof a!="number"||!Number.isFinite(a)||a<0?"\u2014":a===0?"Gr\xE1tis":`${ti(a)}/M`}function _d(a){return typeof a!="number"||!Number.isFinite(a)||a<=0?"\u2014":a<1e3?`${Math.round(a)} ms`:`${(a/1e3).toLocaleString("pt-BR",{minimumFractionDigits:1,maximumFractionDigits:1})} s`}function Sd(a,e){const t=Math.max(0,Math.floor(a));return e?{text:t===1?"1 modelo desativado exibido ao final da lista.":`${t} modelos desativados exibidos ao final da lista.`,actionLabel:"Ocultar desativados"}:{text:t===1?"1 modelo desativado est\xE1 oculto.":`${t} modelos desativados est\xE3o ocultos.`,actionLabel:"Mostrar desativados"}}function An(a){var e,t;const o={};try{const n=((t=(e=a?.agents)==null?void 0:e.snapshot)==null?void 0:t.call(e))||{},r=new Set;for(const i of[n.agents,n.running])if(Array.isArray(i))for(const l of i){const d=String(l?.key||"");if(!d||r.has(d))continue;r.add(d);const s=l!=null&&l.config&&typeof l.config=="object"?l.config:{},c=String(s?.model||"").trim();c&&(o[c]=(o[c]??0)+1)}}catch{}return o}function Cd(a,e,t,o){var n;const r=String(a?.id||"").trim().toLowerCase();if(r.includes(":free")||r.endsWith("-free")||r.endsWith("/free"))return 0;if(t){const l=Mr(a.id,o||a.primaryGroup,t);if(l)return l.source==="none"||l.input_per_mtok===null?null:l.output_per_mtok!==null?l.input_per_mtok*.7+l.output_per_mtok*.3:l.input_per_mtok}const i=[a.costPerMillion,a.price_per_m,(n=a.pricing)==null?void 0:n.per_million];for(const l of i){const d=typeof l=="string"?Number(l):l;if(typeof d=="number"&&Number.isFinite(d)&&d>=0)return d}if(a.pricing&&(a.pricing.prompt!==void 0||a.pricing.completion!==void 0)){const l=Number(a.pricing.prompt??0),d=Number(a.pricing.completion??0);if(Number.isFinite(l)&&Number.isFinite(d)&&l>=0&&d>=0){if(l===0&&d===0)return 0;const s=d>0?l*.7+d*.3:l;return s<.01?s*1e6:s}}if(e&&typeof e=="object"){const l=Number(e.costPerMillion??e.cost_per_m);if(Number.isFinite(l)&&l>=0)return l;const d=Number(e.actual_cost??e.cost),s=Number(e.total_tokens??e.tokens);if(Number.isFinite(d)&&Number.isFinite(s)&&s>0&&d>=0)return d/s*1e6}return null}function Nd(a){return a===null||!Number.isFinite(a)?"unknown":a<=0?"free":a<=1?"up_to_1":a<=5?"up_to_5":"above_5"}function Md(a,e){const t=typeof a?.score=="number"&&Number.isFinite(a.score)?a.score:typeof e?.qualityScore=="number"&&Number.isFinite(e.qualityScore)?e.qualityScore:null;return a?.status==="approved"||e?.toolCallOk===!0?{bucket:"approved",score:t}:a?.status==="rejected"||e?.toolCallOk===!1||e&&e.online===!1?{bucket:"rejected",score:t}:{bucket:"unmeasured",score:t}}function Ad(a){var e,t,o,n,r,i,l,d,s;if(a.isDisabled)return{state:"disabled",label:"Desativado",tone:"disabled"};if(((e=a.testRes)==null?void 0:e.status)==="testing"||((t=a.qualRes)==null?void 0:t.status)==="testing")return{state:"testing",label:"Testando...",tone:"info"};if(((o=a.testRes)==null?void 0:o.status)==="error")return{state:"error",label:"Falha no teste",tone:"danger",detail:a.testRes.errorMsg||"Falha no teste de conectividade"};if(((n=a.qualRes)==null?void 0:n.status)==="rejected")return{state:"error",label:"Falha no teste",tone:"danger",detail:a.qualRes.error||"Reprovado na qualifica\xE7\xE3o de Tier"};const c=String(((r=a.monitor)==null?void 0:r.health)||"").trim().toLowerCase(),m=typeof((i=a.monitor)==null?void 0:i.errorRate)=="number"?a.monitor.errorRate:0,p=(l=a.quarantine)!=null&&l.expiresAt?Date.parse(a.quarantine.expiresAt):NaN,u=!!(a.quarantine&&(!Number.isFinite(p)||p>Date.now())),g=!!(a.qualityBench&&(!a.qualityBench.online||a.qualityBench.toolCallOk===!1));return u||c==="degraded"||c==="warning"||c==="critical"||m>=.05||g?{state:"unstable",label:"Inst\xE1vel",tone:"warn",detail:u?((d=a.quarantine)==null?void 0:d.reason)||"Modelo em quarentena tempor\xE1ria":m>=.05?`Taxa de erro de ${Math.round(m*100)}% nas \xFAltimas 24 h`:g?((s=a.qualityBench)==null?void 0:s.errorMsg)||"Instabilidade detectada no benchmark":"Canal degradado nas \xFAltimas 24 h"}:{state:"active",label:"Ativo",tone:"ok"}}function In(a,e){const t=e[a],o=String(t?.groupName||t?.platformLabel||a.replace(/^nexusmind_/,"")||"Geral").trim();return o.replace(/^saldo\s+/i,"").replace(/[-\s]+saldo$/i,"").trim()||t?.platformLabel||o||"Geral"}function Id(a,e,t){switch(t){case"name":return a.id.localeCompare(e.id);case"cost":{const o=a.costPerMillionUsd===null?Number.POSITIVE_INFINITY:a.costPerMillionUsd,n=e.costPerMillionUsd===null?Number.POSITIVE_INFINITY:e.costPerMillionUsd;return o!==n?o-n:a.id.localeCompare(e.id)}case"latency":{const o=a.latencyP50Ms===null?Number.POSITIVE_INFINITY:a.latencyP50Ms,n=e.latencyP50Ms===null?Number.POSITIVE_INFINITY:e.latencyP50Ms;return o!==n?o-n:a.id.localeCompare(e.id)}case"score":{const o=a.qualityScore===null?Number.NEGATIVE_INFINITY:a.qualityScore,n=e.qualityScore===null?Number.NEGATIVE_INFINITY:e.qualityScore;return n!==o?n-o:a.id.localeCompare(e.id)}case"most_used_30d":default:{const o=a.spend30dUsd??0,n=e.spend30dUsd??0;return n!==o?n-o:e.agentCount!==a.agentCount?e.agentCount-a.agentCount:a.id.localeCompare(e.id)}}}function zd(a){const e=new Set(a.disabledModels||[]),t=a.spendByModel||{},o=a.monitorByModel||{},n=a.agentCountsByModel||{},r=a.usageByModelCache||{},i=a.modelTests||{},l=a.modelQualifications||{},d=a.qualityBench||{},s=a.quarantines||{},c=String(a.searchQuery||"").trim().toLowerCase(),m=Array.isArray(a.selectedProviders)?a.selectedProviders:[],p=new Set(m),u=a.stateFilter??(a.showDisabled?"all":"active"),g=a.designationFilter??"all",y=a.qualityFilter??"all",v=a.costFilter??"all",f=a.sortBy??"most_used_30d",x=a.catalogSnapshot?pa(a.catalogSnapshot):[],C=x.length>0,h=C?Mo(x):a.activeGroups,N=C?Object.fromEntries(h.map(M=>[M.id,M])):a.activeGroupsMap;let b=a.models||[];if(C&&a.catalogSnapshot){const M=new Map;for(const P of x)for(const H of No(P.provider_id,a.catalogSnapshot)){const ne=M.get(H.id);if(ne){const U=Array.isArray(ne.groups)?[...ne.groups]:[];U.includes(P.provider_id)||U.push(P.provider_id),ne.groups=U}else M.set(H.id,{id:H.id,name:H.name,primaryGroup:P.provider_id,groups:[P.provider_id]})}b=Array.from(M.values())}const w=[],_={};for(const M of b){const P=String(M?.id||"").trim();if(!P)continue;const H=C&&Array.isArray(M.groups)&&M.groups.length>0?M.groups:a.getModelGroups(M,N),ne=e.has(P),U=(a.selectedGroup!=="all"&&H.includes(a.selectedGroup)?a.selectedGroup:null)||(M.primaryGroup&&N[M.primaryGroup]?M.primaryGroup:null)||H[0]||"nexusmind_openai",q=In(U,N),ie=N[U],D=Fa({model:P,platform:ie?.platformKey,groupId:U,groupLabel:q});_[D]=(_[D]??0)+1;const Y=Number(n[P]??0),te=r[P],de=typeof t[P]=="number"?t[P]:typeof te?.actual_cost=="number"?te.actual_cost:typeof te?.cost=="number"?te.cost:null,_e=typeof de=="number"&&Number.isFinite(de)&&de>0?de:null,j=Cd(M,te,a.catalogSnapshot,U),le=Nd(j),oe=i[P],ee=l[P],ue=o[P],ke=d[P],xe=typeof ue?.p50Ms=="number"&&ue.p50Ms>0?ue.p50Ms:typeof oe?.latency=="number"&&oe.latency>0?oe.latency:typeof ke?.latencyMs=="number"&&ke.latencyMs>0?ke.latencyMs:typeof te?.avgLatencyMs=="number"&&te.avgLatencyMs>0?te.avgLatencyMs:null,Fe=Md(ee,ke),We=Ad({isDisabled:ne,testRes:oe,qualRes:ee,monitor:ue,qualityBench:ke,quarantine:s[P]}),Pe=a.vipPolicy?Da(P,U,a.vipPolicy,a.disabledModels):ne?"blocked":"auto";w.push({id:P,item:M,brand:D,isDisabled:ne,groupId:U,groups:H,groupLabel:q,agentCount:Y,usageSubtext:xd(Y),spend30dUsd:_e,costPerMillionUsd:j,costBucket:le,latencyP50Ms:xe,qualityBucket:Fe.bucket,qualityScore:Fe.score,status:We,accessMode:Pe,testRes:oe,qualRes:ee})}const A=M=>!c||M.id.toLowerCase().includes(c)||M.groupLabel.toLowerCase().includes(c)||(Ht[M.brand]||"").toLowerCase().includes(c),$=M=>p.size===0||p.has(M.brand),S=M=>a.selectedGroup==="all"||M.groups.includes(a.selectedGroup),L=M=>u==="all"||(u==="active"?!M.isDisabled:M.isDisabled),R=M=>g==="all"||M.accessMode===g,T=M=>y==="all"||M.qualityBucket===y,I=M=>v==="all"||M.costBucket===v,F={providers:{},groups:{all:0},state:{active:0,disabled:0,all:0},designation:{all:0,auto:0,vip:0,blocked:0},quality:{all:0,approved:0,rejected:0,unmeasured:0},cost:{all:0,free:0,up_to_1:0,up_to_5:0,above_5:0}};for(const M of h)F.groups[M.id]=0;const k=[],B=[];for(const M of w){const P=A(M),H=$(M),ne=S(M),U=L(M),q=R(M),ie=T(M),D=I(M);if(P&&ne&&U&&q&&ie&&D&&(F.providers[M.brand]=(F.providers[M.brand]??0)+1),P&&H&&U&&q&&ie&&D){F.groups.all+=1;for(const Y of M.groups)F.groups[Y]=(F.groups[Y]??0)+1}P&&H&&ne&&q&&ie&&D&&(F.state.all+=1,M.isDisabled?F.state.disabled+=1:F.state.active+=1),P&&H&&ne&&U&&ie&&D&&(F.designation.all+=1,F.designation[M.accessMode]+=1),P&&H&&ne&&U&&q&&D&&(F.quality.all+=1,F.quality[M.qualityBucket]+=1),P&&H&&ne&&U&&q&&ie&&(F.cost.all+=1,M.costBucket!=="unknown"&&(F.cost[M.costBucket]+=1)),P&&H&&ne&&q&&ie&&D&&(M.isDisabled?B.push(M):k.push(M))}k.sort((M,P)=>Id(M,P,f)),B.sort((M,P)=>f==="most_used_30d"?M.id.localeCompare(P.id):Id(M,P,f));let E;u==="disabled"?E=[...B]:u==="all"?E=[...k,...B]:E=[...k];const Q=Object.keys(_).sort((M,P)=>{const H=F.providers[M]??0,ne=F.providers[P]??0;if(ne!==H)return ne-H;const U=_[M]??0,q=_[P]??0;return q!==U?q-U:(Ht[M]||M).localeCompare(Ht[P]||P)});return{visibleRows:E,activeRows:k,disabledRows:B,activeCount:k.length,disabledCount:B.length,totalInScope:k.length+B.length,totalCatalogCount:w.length,groupCounts:F.groups,facetCounts:F,availableProviders:Q}}function Ep(a=new Date){const e=new Date(a.getTime()),t=new Date(a.getTime());t.setDate(t.getDate()-29);const o=n=>`${n.getFullYear()}-${String(n.getMonth()+1).padStart(2,"0")}-${String(n.getDate()).padStart(2,"0")}`;return{start_date:o(t),end_date:o(e)}}const $d=`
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
`+Yl+gn;function Pp(a,e){if(a.confirmAction!==e.confirmAction||a.hostUI!==e.hostUI||a.hostIcons!==e.hostIcons)return!1;const t=a.row,o=e.row;return t.id===o.id&&t.brand===o.brand&&t.isDisabled===o.isDisabled&&t.groupLabel===o.groupLabel&&t.agentCount===o.agentCount&&t.spend30dUsd===o.spend30dUsd&&t.costPerMillionUsd===o.costPerMillionUsd&&t.latencyP50Ms===o.latencyP50Ms&&t.status.state===o.status.state&&t.status.label===o.status.label&&t.status.tone===o.status.tone&&t.status.detail===o.status.detail&&t.accessMode===o.accessMode&&t.testRes===o.testRes&&t.qualRes===o.qualRes}function Td(a){const e=a.react,t=e.createElement;function o(i){var l,d,s,c,m,p,u,g,y,v;const{row:f,confirmAction:x,hostIcons:C,hostUI:h}=i,N=kd(f.spend30dUsd),b=_d(f.latencyP50Ms),w=f.status.tone==="ok"?"ok":f.status.tone==="warn"?"warn":f.status.tone==="danger"?"danger":void 0;return t("div",{key:f.id,className:`nm-models-row nm-num${f.isDisabled?" is-disabled":""}`,"data-model-row":f.id,"data-model-disabled":f.isDisabled?"true":"false","data-model-state":f.status.state,"data-model-brand":f.brand,"data-model-price":wd(f.costPerMillionUsd)},t("div",{className:"nm-models-name-wrap"},st(e,{brand:f.brand,model:f.id,platform:f.groupLabel,hostIcons:C,size:18}),t("div",{className:"nm-models-name-col"},t("div",{className:"nm-models-name-line"},t("span",{className:"nm-models-name",title:f.id},f.id),f.accessMode==="vip"&&!f.isDisabled&&t("span",{className:"nm-pill","data-tone":"warn"},"VIP")),t("span",{className:"nm-models-sub"},f.usageSubtext))),t("span",{className:"nm-models-col-group nm-models-cell-muted",title:f.groupLabel},f.groupLabel),t("span",{className:"nm-models-col-spend"},N),t("span",{className:"nm-models-col-latency nm-models-cell-muted"},b),t("span",{className:"nm-models-col-status nm-models-status",title:f.status.detail||f.status.label},t("i",{className:"nm-led","data-tone":w,"aria-hidden":"true"}),t("span",null,f.status.label)),t("div",{className:"nm-models-row-actions"},x?t("div",{className:"nm-models-row-confirm","data-row-confirm":f.id},t("span",null,x==="block"?"Bloquear?":"Desativar?"),t("button",{type:"button",className:"nm-btn","data-row-confirm-cancel":"true",onClick:i.onCancelConfirm},"Cancelar"),t("button",{type:"button",className:"nm-btn","data-variant":"danger","data-row-confirm-accept":x,onClick:()=>i.onAcceptConfirm(f.id,x)},"Confirmar")):t(e.Fragment,null,ct(e,{kind:"test","aria-label":((l=f.testRes)==null?void 0:l.status)==="testing"?"Testando modelo":"Testar modelo",title:((d=f.testRes)==null?void 0:d.status)==="ok"&&typeof f.testRes.latency=="number"?`Testado (${f.testRes.latency} ms)`:((s=f.testRes)==null?void 0:s.status)==="error"?f.testRes.errorMsg||"Falha no teste":"Testar modelo",active:((c=f.testRes)==null?void 0:c.status)==="ok",busy:((m=f.testRes)==null?void 0:m.status)==="testing",hostUI:h,dataAttrs:{"data-row-action":"test","data-model-id":f.id},onClick:()=>i.onTest(f.id)}),ct(e,{kind:"qualify","aria-label":((p=f.qualRes)==null?void 0:p.status)==="testing"?"Qualificando modelo":"Qualificar modelo",title:((u=f.qualRes)==null?void 0:u.status)==="approved"?`Qualificado (${f.qualRes.score??100} pts)`:((g=f.qualRes)==null?void 0:g.status)==="rejected"?f.qualRes.error||"N\xE3o qualificado":"Qualificar para Tiers",active:((y=f.qualRes)==null?void 0:y.status)==="approved",busy:((v=f.qualRes)==null?void 0:v.status)==="testing",hostUI:h,dataAttrs:{"data-row-action":"qualify","data-model-id":f.id},onClick:()=>i.onQualify(f.id)}),Kr(e,`Modo de acesso de ${f.id}`,[ct(e,{kind:"auto","aria-label":"Modo Autom\xE1tico",title:"Modo Autom\xE1tico",active:f.accessMode==="auto",hostUI:h,dataAttrs:{"data-row-mode":"auto","data-model-id":f.id},onClick:()=>i.onSetAccessMode(f.id,"auto")}),ct(e,{kind:"vip","aria-label":"Modo VIP",title:"Modo VIP",active:f.accessMode==="vip",hostUI:h,dataAttrs:{"data-row-mode":"vip","data-model-id":f.id},onClick:()=>i.onSetAccessMode(f.id,"vip")}),ct(e,{kind:"block","aria-label":"Bloquear modelo",title:"Bloquear modelo",active:f.accessMode==="blocked",destructive:!0,hostUI:h,dataAttrs:{"data-row-mode":"blocked","data-model-id":f.id},onClick:()=>{f.accessMode!=="blocked"&&i.onRequestConfirm(f.id,"block")}})]),ct(e,{kind:"power","aria-label":f.isDisabled?"Ativar modelo":"Desativar modelo",title:f.isDisabled?"Ativar modelo":"Desativar modelo",active:!f.isDisabled,destructive:!f.isDisabled,hostUI:h,dataAttrs:{"data-row-action":"toggle","data-model-id":f.id},onClick:()=>{f.isDisabled?i.onToggleEnable(f.id):i.onRequestConfirm(f.id,"toggle")}}))),t("div",{className:"nm-models-mobile-meta"},t("span",null,f.groupLabel),t("span",null,N),t("span",null,b),t("span",{className:"nm-models-status"},t("i",{className:"nm-led","data-tone":w,"aria-hidden":"true"}),t("span",null,f.status.label))))}const n=typeof e.memo=="function",r=n?e.memo(o,Pp):o;return function(i){const l=i.storageKey||md,d=i.persistFilters!==!1,[s,c]=e.useState(()=>{const G={...Nn,providers:[],state:i.initialShowDisabled?"all":"active"},fe=d?Xl(l,G,fd):G;return typeof i.initialShowDisabled=="boolean"&&(fe.state=i.initialShowDisabled?"all":"active"),fe}),[m,p]=e.useState(s.search),[u,g]=e.useState(1),[y,v]=e.useState(()=>typeof i.initialFiltersOpen=="boolean"?i.initialFiltersOpen:ui(s)>0),[f,x]=e.useState(!!i.initialBulkMenuOpen),[C,h]=e.useState(null),[N,b]=e.useState(i.initialPendingConfirmAction??null),w=e.useMemo(()=>Qa(a),[]);e.useEffect(()=>{if(m===s.search)return;const G=setTimeout(()=>{c(fe=>fe.search===m?fe:{...fe,search:m}),g(1)},Gl);return()=>clearTimeout(G)},[m,s.search]),e.useEffect(()=>{d&&Jl(l,s)},[d,l,s]);const _=!i.initialSpendByModel&&i.token?ci(i.token):null,[A,$]=e.useState(()=>i.initialSpendByModel||_?.spendByModel||{}),[S,L]=e.useState(()=>i.initialMonitorByModel||_?.monitorByModel||{}),[R,T]=e.useState(()=>_?.telemetryNote??null),[I,F]=e.useState(()=>i.initialAgentCountsByModel||An(a));e.useEffect(()=>{if(i.initialAgentCountsByModel)return;F(An(a));const G=a?.agents;if(typeof G?.subscribe=="function")try{const fe=G.subscribe(()=>{F(An(a))});return()=>{typeof fe=="function"&&fe()}}catch{}},[i.initialAgentCountsByModel]),e.useEffect(()=>{if(i.initialSpendByModel&&i.initialMonitorByModel)return;let G=!1;return(async()=>{var fe,Te,Ye,Ue,O,ge;let ve=String(i.token||"").trim();if(!ve&&typeof i.loadToken=="function")try{ve=String(await i.loadToken()||"").trim()}catch{}if(!ve||G)return;const he=ci(ve);if(he){$(he.spendByModel),L(he.monitorByModel),T(he.telemetryNote);return}const{start_date:Ge,end_date:be}=Ep();let Ee={},Ze={},Ve=null;if(zt(ve)){const X=$t(a,{getToken:()=>ve}),[K,ce]=await Promise.all([X.fetchPaginatedUsageLogs({start_date:Ge,end_date:be,pageSize:100,maxPages:5}).catch(()=>null),po(a).catch(()=>null)]);if(G)return;if(K!=null&&K.data&&Array.isArray(K.data.byModel)){for(const me of K.data.byModel){if(!(me!=null&&me.model))continue;const $e=typeof me.actual_cost=="number"?me.actual_cost:me.cost;typeof $e=="number"&&Number.isFinite($e)&&(Ee[me.model]=$e)}K.data.notice?Ve=`Gasto de 30 dias (${K.data.notice})`:K.status==="stale"&&(Ve="Gasto de 30 dias em cache local")}const Ce=ce?.by_model;if(Ce&&typeof Ce=="object")for(const[me,$e]of Object.entries(Ce)){const ot=typeof $e?.p50_latency_ms=="number"?$e.p50_latency_ms:null,je=typeof $e?.total=="number"?$e.total:0,Me=typeof $e?.ok=="number"?$e.ok:je,pt=je>0?Math.max(0,(je-Me)/je):null;Ze[me]={p50Ms:ot,health:pt!==null&&pt>=.05?"degraded":"healthy",errorRate:pt}}}else{const X=Gt(a,{getToken:()=>ve}),K=Ur(a),[ce,Ce]=await Promise.all([X.getDashboardModels({start_date:Ge,end_date:be}).catch(()=>null),Ar(K,ve,{range:"24h"}).catch(()=>null)]);if(G)return;if(ce!=null&&ce.data&&Array.isArray(ce.data.models)){for(const me of ce.data.models){if(!(me!=null&&me.model))continue;const $e=typeof me.actual_cost=="number"?me.actual_cost:me.cost;typeof $e=="number"&&Number.isFinite($e)&&(Ee[me.model]=$e)}ce.status==="stale"&&(Ve="Gasto de 30 dias em cache (API indispon\xEDvel no momento)")}if(Ce!=null&&Ce.data&&Array.isArray(Ce.data.items))for(const me of Ce.data.items){const $e=String(me?.model||"").trim();if(!$e)continue;const ot=typeof((Te=(fe=me?.metrics)==null?void 0:fe.ttft)==null?void 0:Te.p50_ms)=="number"?me.metrics.ttft.p50_ms:typeof((Ue=(Ye=me?.metrics)==null?void 0:Ye.duration)==null?void 0:Ue.p50_ms)=="number"?me.metrics.duration.p50_ms:null;Ze[$e]={p50Ms:ot,health:((O=me?.health)==null?void 0:O.overall)??null,errorRate:typeof((ge=me?.metrics)==null?void 0:ge.error_rate)=="number"?me.metrics.error_rate:null}}}yd(ve,{spendByModel:Ee,monitorByModel:Ze,telemetryNote:Ve}),$(Ee),L(Ze),T(Ve)})(),()=>{G=!0}},[i.token]);const[k,B]=e.useState({}),E=e.useMemo(()=>i.catalogSnapshot?pa(i.catalogSnapshot):[],[i.catalogSnapshot]),Q=e.useMemo(()=>E.filter(G=>G.needs_key_paste),[E]),M=e.useMemo(()=>E.filter(G=>!G.has_key),[E]),P=e.useMemo(()=>new Set(Q.map(G=>G.provider_id)),[Q]),H=e.useMemo(()=>E.length>0?Mo(E):i.activeGroups,[E,i.activeGroups]),ne=e.useMemo(()=>{if(E.length===0)return i.activeGroupsMap;const G={};for(const fe of H)G[fe.id]=fe;return G},[E.length,H,i.activeGroupsMap]),U=e.useMemo(()=>zd({models:i.models,disabledModels:i.disabledModels,activeGroups:H,activeGroupsMap:ne,getModelGroups:i.getModelGroups,selectedGroup:s.group,searchQuery:s.search,showDisabled:s.state==="all",selectedProviders:s.providers,stateFilter:s.state,designationFilter:s.designation,qualityFilter:s.quality,costFilter:s.cost,sortBy:s.sort,spendByModel:A,monitorByModel:S,agentCountsByModel:I,usageByModelCache:i.usageByModelCache,modelTests:i.modelTests,modelQualifications:i.modelQualifications,qualityBench:i.qualityBench,quarantines:i.quarantines,vipPolicy:i.vipPolicy,catalogSnapshot:i.catalogSnapshot}),[i.models,i.disabledModels,H,ne,i.getModelGroups,s,A,S,I,i.usageByModelCache,i.modelTests,i.modelQualifications,i.qualityBench,i.quarantines,i.vipPolicy,i.catalogSnapshot]),q=e.useMemo(()=>Hl(U.visibleRows.length,u,s.pageSize),[U.visibleRows.length,u,s.pageSize]),ie=e.useMemo(()=>U.visibleRows.slice(q.startIndex,q.endIndex),[U.visibleRows,q.startIndex,q.endIndex]),D=e.useRef(i);D.current=i;const Y=e.useMemo(()=>({onTest:G=>void D.current.onTestSingleModel(G),onQualify:G=>void D.current.onQualifySingleModel(G),onSetAccessMode:(G,fe)=>{h(null),D.current.onSetModelAccessMode(G,fe)},onRequestConfirm:(G,fe)=>{x(!1),h({modelId:G,action:fe})},onCancelConfirm:()=>h(null),onAcceptConfirm:(G,fe)=>{h(null),fe==="block"?D.current.onSetModelAccessMode(G,"blocked"):D.current.onToggleModel(G)},onToggleEnable:G=>{x(!1),D.current.onToggleModel(G)}}),[]),te=(G,fe)=>{c(Te=>({...Te,[G]:fe})),g(1)},de=G=>{const fe=G;c(Te=>{const Ye=Te.providers.includes(fe)?Te.providers.filter(Ue=>Ue!==fe):[...Te.providers,fe];return{...Te,providers:Ye}}),g(1)},_e=()=>{p(""),c(G=>({...Nn,providers:[],pageSize:G.pageSize})),g(1)},j=G=>{const fe=[...U.activeRows,...U.disabledRows].map(Ye=>Ye.id),Te=U.activeRows.map(Ye=>Ye.id);switch(x(!1),b(null),G){case"enable_filtered":i.onEnableFilteredBulk(fe);break;case"disable_filtered":i.onDisableFilteredBulk(Te.length>0?Te:fe);break;case"disable_free":i.onDisableFreeBulk();break;case"test_visible":i.onBatchTestVisible(Te);break;case"qualify_visible":i.onBatchQualifyVisible(Te);break;case"protect_vips":i.onQuickProtectVips();break;case"disable_unavailable":i.onBatchDisableUnavailable();break;case"refresh_catalog":i.onPullModels&&i.onPullModels();break}},le=G=>{if(x(!1),G.destructive){b(G.id);return}j(G.id)},oe=U.availableProviders.map(G=>({value:G,label:Ht[G]||G,brand:G,count:U.facetCounts.providers[G]??0})),ee=[{value:"all",label:"Todos",count:U.facetCounts.groups.all??0},...H.map(G=>{const fe=P.has(G.id);return{value:G.id,label:In(G.id,ne),brand:Fa({platform:G.platformKey,groupId:G.id,groupLabel:G.groupName}),count:U.facetCounts.groups[G.id]??0,disabled:!G.enabled&&!fe,title:!G.enabled&&G.disabledReason?G.disabledReason:In(G.id,ne)}})],ue=[{id:"state",label:"Estado",value:s.state,defaultValue:"active",onChange:G=>te("state",G),options:[{value:"active",label:"Ativos",count:U.facetCounts.state.active},{value:"disabled",label:"Desativados",count:U.facetCounts.state.disabled},{value:"all",label:"Todos",count:U.facetCounts.state.all}]},{id:"designation",label:"Designa\xE7\xE3o",value:s.designation,defaultValue:"all",onChange:G=>te("designation",G),options:[{value:"all",label:"Todas",count:U.facetCounts.designation.all},{value:"auto",label:"Auto",count:U.facetCounts.designation.auto},{value:"vip",label:"VIP",count:U.facetCounts.designation.vip},{value:"blocked",label:"Bloqueado",count:U.facetCounts.designation.blocked}]},{id:"quality",label:"Qualidade",value:s.quality,defaultValue:"all",onChange:G=>te("quality",G),options:[{value:"all",label:"Todas",count:U.facetCounts.quality.all},{value:"approved",label:"Aprovado tool-calling",count:U.facetCounts.quality.approved},{value:"rejected",label:"Reprovado",count:U.facetCounts.quality.rejected},{value:"unmeasured",label:"Sem medi\xE7\xE3o",count:U.facetCounts.quality.unmeasured}]},{id:"cost",label:"Custo",value:s.cost,defaultValue:"all",onChange:G=>te("cost",G),options:[{value:"all",label:"Todos",count:U.facetCounts.cost.all},{value:"free",label:"Gr\xE1tis",count:U.facetCounts.cost.free},{value:"up_to_1",label:"At\xE9 US$ 1/M",count:U.facetCounts.cost.up_to_1},{value:"up_to_5",label:"At\xE9 US$ 5/M",count:U.facetCounts.cost.up_to_5},{value:"above_5",label:"Acima de US$ 5/M",count:U.facetCounts.cost.above_5}]}],ke=m.trim()!==""||vd(s),xe=t(e.Fragment,null,i.isOfflineGroups&&t("span",{className:"nm-pill","data-tone":"warn",title:"Usando lista m\xEDnima offline porque a API da conta est\xE1 indispon\xEDvel"},"Sem conex\xE3o"),t("div",{className:"nm-models-actions-anchor"},t("button",{type:"button",className:"nm-models-menu-trigger","aria-haspopup":"menu","aria-expanded":f?"true":"false","data-models-bulk-trigger":"true",onClick:()=>{h(null),x(G=>!G)}},"A\xE7\xF5es \u25BE"),f&&t("div",{className:"nm-models-popover",role:"menu","aria-label":"A\xE7\xF5es em massa","data-models-bulk-menu":"true"},pi.map((G,fe)=>t(e.Fragment,{key:G.id},fe===3||fe===6?t("div",{className:"nm-models-menu-sep"}):null,t("button",{type:"button",role:"menuitem",className:"nm-models-menu-item","data-action-id":G.id,"data-destructive":G.destructive?"true":void 0,onClick:()=>le(G)},G.label)))))),Fe=N&&pi.find(G=>G.id===N)||null,We=U.disabledCount>0&&s.state!=="disabled",Pe=Sd(U.disabledCount,s.state==="all");return t("div",{className:"nm-models-wrap","data-models-tab-v3":"true"},t("style",{"data-models-tab-css":"true"},$d),Zl(e,{dataFilterBarId:"models",searchValue:m,onSearchChange:G=>p(G),searchPlaceholder:"Buscar modelo ou ID",searchAriaLabel:"Buscar modelo",providerChips:oe,selectedProviders:s.providers,onToggleProvider:de,groupTabs:ee,selectedGroup:s.group,onSelectGroup:G=>te("group",G),facets:ue,filtersOpen:y,onToggleFiltersOpen:()=>v(G=>!G),activeFacetCount:ui(s),sortValue:s.sort,sortOptions:bd,onSortChange:G=>te("sort",G),matchedCount:U.visibleRows.length,totalCount:U.totalCatalogCount,itemNoun:"modelos",hasActiveFilters:ke,onClearFilters:_e,trailingActions:xe,hostIcons:w}),i.isConnected&&M.length>0&&t("div",{className:"nm-keyless-groups-list","data-keyless-groups-panel":"true",style:{display:"flex",flexDirection:"column",gap:"8px",marginBottom:"10px"}},...M.map(G=>{const fe=i.creatingKeyGroup===G.provider_id;return t("div",{key:`keyless-${G.provider_id}`,className:"nm-status-banner","data-tone":"info","data-keyless-group":G.provider_id,style:{display:"flex",flexWrap:"wrap",alignItems:"center",justifyContent:"space-between",gap:"10px",padding:"10px 12px",borderRadius:"var(--radius-md, 8px)",border:"1px solid var(--nm-border, currentColor)",background:"var(--nm-surface, transparent)"}},t("div",{style:{display:"flex",flexDirection:"column",gap:"2px",minWidth:"220px",flex:"1 1 240px"}},t("strong",{style:{fontSize:"13px"}},G.name),t("span",{style:{fontSize:"12px",color:"var(--nm-fg-secondary)"}},"Este grupo ainda n\xE3o tem uma chave ativa na sua conta.")),t("button",{type:"button",className:"nm-btn","data-variant":"primary","data-create-key-btn":G.provider_id,disabled:fe,onClick:()=>{i.onCreateGroupKey&&i.onCreateGroupKey(G)}},fe?"Criando chave...":`Criar chave para ${G.name}`))})),!i.isConnected&&Q.length>0&&t("div",{className:"nm-missing-secrets-list","data-missing-secrets-panel":"true",style:{display:"flex",flexDirection:"column",gap:"8px",marginBottom:"10px"}},...Q.map(G=>{const fe=k[G.provider_id]||"",Te=i.savingLocalSecretGroup===G.provider_id;return t("div",{key:G.provider_id,className:"nm-status-banner","data-tone":"warn","data-missing-secret-group":G.provider_id,style:{display:"flex",flexWrap:"wrap",alignItems:"center",justifyContent:"space-between",gap:"10px",padding:"10px 12px",borderRadius:"var(--radius-md, 8px)",border:"1px solid var(--nm-border, currentColor)",background:"var(--nm-surface, transparent)"}},t("div",{style:{display:"flex",flexDirection:"column",gap:"2px",minWidth:"220px",flex:"1 1 240px"}},t("strong",{style:{fontSize:"13px"}},G.name),t("span",{style:{fontSize:"12px",opacity:.9}},`${G.warning||Wa} \xB7 ${G.models.length} modelos no cat\xE1logo`)),t("details",{"data-manual-key-fallback":G.provider_id},t("summary",{style:{cursor:"pointer",fontSize:"12.5px",fontWeight:500,color:"var(--nm-fg)",userSelect:"none"}},"Usar outra chave"),t("div",{style:{display:"flex",alignItems:"center",gap:"8px",flexWrap:"wrap",marginTop:"8px"}},t("input",{type:"password",className:"nm-input","data-paste-secret-input":G.provider_id,"aria-label":`Colar chave do grupo ${G.name}`,placeholder:"Chave de API",value:fe,onChange:Ye=>B(Ue=>{var O;return{...Ue,[G.provider_id]:String(((O=Ye?.target)==null?void 0:O.value)??"")}}),style:{minWidth:"180px",padding:"6px 10px",fontSize:"12px"}}),t("button",{type:"button",className:"nm-btn","data-variant":"primary","data-save-secret-btn":G.provider_id,disabled:Te||!fe.trim(),onClick:()=>{i.onSaveGroupLocalSecret&&fe.trim()&&i.onSaveGroupLocalSecret(G.provider_id,fe.trim())}},Te?"Salvando...":"Salvar chave"))))})),Fe&&t("div",{className:"nm-models-confirm",role:"alertdialog","aria-label":Fe.confirmTitle||Fe.label,"data-models-confirm-dialog":Fe.id},t("div",{className:"nm-models-confirm-text"},t("span",{className:"nm-models-confirm-title"},Fe.confirmTitle||Fe.label),t("span",{className:"nm-models-confirm-desc"},Fe.confirmDescription||"Confirme para aplicar esta a\xE7\xE3o em massa.")),t("div",{className:"nm-models-confirm-btns"},t("button",{type:"button",className:"nm-btn","data-confirm-cancel":"true",onClick:()=>b(null)},"Cancelar"),t("button",{type:"button",className:"nm-btn","data-variant":"danger","data-confirm-accept":Fe.id,onClick:()=>j(Fe.id)},"Confirmar"))),t("section",{className:"nm-models-panel","aria-label":"Lista de modelos"},t("div",{className:"nm-models-row is-head",role:"row","data-models-table-head":"true"},t("span",null,"Modelo"),t("span",null,"Grupo"),t("span",null,"Gasto 30 d"),t("span",null,"Lat\xEAncia"),t("span",null,"Estado"),t("span",{className:"nm-models-head-actions"},"A\xE7\xF5es")),i.loadingCatalog&&i.models.length===0?[0,1,2,3,4].map(G=>t("div",{key:`skel-${G}`,className:"nm-models-skel-row"},t("span",{className:"nm-skeleton",style:{height:"16px",width:"70%"}}),t("span",{className:"nm-skeleton",style:{height:"14px",width:"80%"}}),t("span",{className:"nm-skeleton",style:{height:"14px",width:"75%"}}),t("span",{className:"nm-skeleton",style:{height:"14px",width:"65%"}}),t("span",{className:"nm-skeleton",style:{height:"14px",width:"70%"}}),t("span",{className:"nm-skeleton",style:{height:"20px",width:"20px"}}))):ie.length===0?t("div",{className:"nm-models-empty","data-models-empty":"true"},t("span",{className:"nm-models-empty-title"},i.models.length===0?"Nenhum modelo carregado ainda.":"Nenhum modelo com esses filtros"),t("div",{style:{display:"flex",gap:"8px",flexWrap:"wrap",justifyContent:"center"}},ke&&t("button",{type:"button",className:"nm-btn","data-empty-clear-filters":"true",onClick:_e},"Limpar filtros"),U.disabledCount>0&&s.state==="active"&&t("button",{type:"button",className:"nm-btn","data-empty-show-disabled":"true",onClick:()=>te("state","all")},"Mostrar desativados"),i.models.length===0&&i.onPullModels&&t("button",{type:"button",className:"nm-btn","data-variant":"primary",onClick:()=>{var G;return void((G=i.onPullModels)==null?void 0:G.call(i))}},"Atualizar cat\xE1logo"))):ie.map(G=>{const fe={row:G,confirmAction:C&&C.modelId===G.id?C.action:null,hostIcons:w,hostUI:i.hostUI,onTest:Y.onTest,onQualify:Y.onQualify,onSetAccessMode:Y.onSetAccessMode,onRequestConfirm:Y.onRequestConfirm,onCancelConfirm:Y.onCancelConfirm,onAcceptConfirm:Y.onAcceptConfirm,onToggleEnable:Y.onToggleEnable};return n?t(r,{key:G.id,...fe}):o(fe)}),ed(e,{pagination:q,onPageChange:G=>g(G),onPageSizeChange:G=>te("pageSize",G)}),We&&t("div",{className:"nm-models-footer","data-models-disabled-footer":"true"},t("span",{className:"nm-num"},Pe.text),t("button",{type:"button",className:"nm-models-linkbtn","data-models-toggle-disabled":"true",onClick:()=>te("state",s.state==="all"?"active":"all")},Pe.actionLabel))),R&&t("div",{className:"nm-models-source-note"},R))}}const Up=`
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
`,Za=["actual_cost","requests","total_tokens"],mi=[{id:"today",label:"Hoje"},{id:"7d",label:"7 d"},{id:"30d",label:"30 d"}];function gi(a,e,t){if(e==="all")return[...Za];if(!(t!=null&&t.multi))return[e];const o=new Set(a.length>0?a:Za);if(o.has(e)){if(o.size===1)return[e];o.delete(e)}else o.add(e);return Za.filter(n=>o.has(n))}function zn(a){return a<10?`0${a}`:String(a)}function Fd(a){return`${a.getFullYear()}-${zn(a.getMonth()+1)}-${zn(a.getDate())}`}function Ld(){try{const a=Intl.DateTimeFormat().resolvedOptions().timeZone;if(a&&typeof a=="string")return a}catch{}return"UTC"}function eo(a,e=new Date,t=Ld()){const o=new Date(e.getTime()),n=new Date(e.getTime());let r="day";return a==="today"?r="hour":a==="7d"?(n.setDate(n.getDate()-6),r="day"):(n.setDate(n.getDate()-29),r="day"),{period:a,start_date:Fd(n),end_date:Fd(o),granularity:r,timezone:t}}function fi(a){const e=Tn(a.start_date),t=Tn(a.end_date);if(!e||!t)return{...a};const o=Date.UTC(e.year,e.month-1,e.day),n=Date.UTC(t.year,t.month-1,t.day),r=Math.max(1,Math.round((n-o)/864e5)+1),i=o-864e5,l=i-(r-1)*864e5,d=s=>{const c=new Date(s);return`${c.getUTCFullYear()}-${zn(c.getUTCMonth()+1)}-${zn(c.getUTCDate())}`};return{period:a.period,start_date:d(l),end_date:d(i),granularity:a.granularity,timezone:a.timezone}}function $n(a,e,t=!0){if(typeof a!="number"||!Number.isFinite(a)||typeof e!="number"||!Number.isFinite(e)||e<=0)return{pct:null,label:null,tone:"neutral"};const o=Math.round((a-e)/e*100),n=`${o>0?"+":o<0?"\u2212":""}${Math.abs(o)}% vs per\xEDodo anterior`,r=o===0?"neutral":t?o<0?"ok":"warn":o>0?"ok":"warn";return{pct:o,label:n,tone:r}}const Dp=new Intl.PluralRules("pt-BR");function Zt(a){return typeof a!="number"||!Number.isFinite(a)?"\u2014":Math.round(a).toLocaleString("pt-BR")}function to(a,e,t){const o=typeof a=="number"&&Number.isFinite(a)?Math.abs(Math.round(a)):0;return Dp.select(o)==="one"&&o===1?e:t}function ao(a,e,t){return`${Zt(a)} ${to(a,e,t)}`}function Ft(a){if(typeof a!="number"||!Number.isFinite(a))return"\u2014";const e=Math.abs(a),t=a<0?"-":"";return e>=1e9?`${t}${new Intl.NumberFormat("pt-BR",{minimumFractionDigits:2,maximumFractionDigits:2}).format(e/1e9)}B`:e>=1e6?`${t}${new Intl.NumberFormat("pt-BR",{minimumFractionDigits:2,maximumFractionDigits:2}).format(e/1e6)}M`:e>=1e3?`${t}${new Intl.NumberFormat("pt-BR",{minimumFractionDigits:1,maximumFractionDigits:1}).format(e/1e3)}k`:Zt(a)}function kt(a){if(typeof a!="number"||!Number.isFinite(a))return"\u2014";const e=Math.abs(a),t=e>0&&e<.01?4:2,o=new Intl.NumberFormat("pt-BR",{minimumFractionDigits:t,maximumFractionDigits:t}).format(e);return a<0?`-US$ ${o}`:`US$ ${o}`}function vi(a){return typeof a!="number"||!Number.isFinite(a)||a<0?"\u2014":a>=1e3?`${new Intl.NumberFormat("pt-BR",{minimumFractionDigits:2,maximumFractionDigits:2}).format(a/1e3)} s`:`${Math.round(a)} ms`}function Od(a){if(!a)return"\u2014";const e=Date.parse(a);if(!Number.isFinite(e))return"\u2014";try{return new Date(e).toLocaleString("pt-BR",{day:"2-digit",month:"2-digit",hour:"2-digit",minute:"2-digit"})}catch{return a.slice(0,16).replace("T"," ")}}const Ed=["jan.","fev.","mar.","abr.","mai.","jun.","jul.","ago.","set.","out.","nov.","dez."];function Tn(a){const e=/^(\d{4})-(\d{2})-(\d{2})$/.exec(String(a||"").trim());return e?{year:Number(e[1]),month:Number(e[2]),day:Number(e[3])}:null}function Po(a,e){const t=Tn(a),o=Tn(e);if(!t||!o)return a&&e&&a===e?a:`${a} a ${e}`;const n=Ed[t.month-1]||String(t.month),r=Ed[o.month-1]||String(o.month);return t.year===o.year&&t.month===o.month&&t.day===o.day?`${t.day} de ${n}`:t.year===o.year&&t.month===o.month?`${t.day} a ${o.day} de ${r}`:t.year===o.year?`${t.day} de ${n} a ${o.day} de ${r}`:`${t.day} de ${n} de ${t.year} a ${o.day} de ${r} de ${o.year}`}function wt(a){var e,t,o,n;return!a||a.status!=="error"?null:Ma((e=a.error)==null?void 0:e.http_status,(t=a.error)==null?void 0:t.message)?Nt:(o=a.error)!=null&&o.http_status?`erro: ${a.error.http_status}`:`erro: ${((n=a.error)==null?void 0:n.message)||"indispon\xEDvel"}`}function oo(a){return a?a.status==="error"?"error":a.status==="stale"||a.source==="cache"?"stale":a.status==="live"||a.status==="empty"?"live":"error":"stale"}function hi(a,e,t){return e>0?Number.isFinite(a)&&a>0?a:0:Number.isFinite(t)&&t>0?t:0}function Pd(a){if(!Array.isArray(a)||a.length===0)return[];const e=new Map;for(const t of a){const o=typeof t?.status_code=="number"&&Number.isFinite(t.status_code)?t.status_code:0;let n=e.get(o);n||(n={status_code:o,count:0,categories:{},latest_at:null,sample_message:null},e.set(o,n)),n.count+=1;const r=(t?.category||t?.error_type||t?.error_phase||"outro").trim()||"outro";n.categories[r]=(n.categories[r]||0)+1,t!=null&&t.created_at&&(!n.latest_at||t.created_at>n.latest_at)&&(n.latest_at=t.created_at),!n.sample_message&&t!=null&&t.message&&t.message.trim()&&(n.sample_message=t.message.trim())}return Array.from(e.values()).sort((t,o)=>o.count-t.count||o.status_code-t.status_code)}function Ud(a,e){if(!Array.isArray(a)||a.length===0)return[];const t=e&&typeof e=="object"?e:null;return a.map(o=>{var n;const r=t?t[String(o.id)]:void 0,i=typeof o.usage_1d=="number"&&Number.isFinite(o.usage_1d)?Number(o.usage_1d):null,l=typeof o.quota=="number"&&Number.isFinite(o.quota)?o.quota:null,d=typeof o.quota_used=="number"&&Number.isFinite(o.quota_used)?o.quota_used:null,s=r&&typeof r.today_actual_cost=="number"&&Number.isFinite(r.today_actual_cost)?r.today_actual_cost:i,c=r&&typeof r.total_actual_cost=="number"&&Number.isFinite(r.total_actual_cost)?r.total_actual_cost:d!==null&&d>0?d:null;return{id:o.id,name:o.name||`Chave #${o.id}`,status:o.status||"unknown",group_name:((n=o.group)==null?void 0:n.name)||null,today_cost:s,total_cost:c,quota:l,quota_used:d,last_used_at:o.last_used_at||null}}).sort((o,n)=>{const r=o.total_cost??-1,i=n.total_cost??-1;if(i!==r)return i-r;const l=o.today_cost??-1,d=n.today_cost??-1;return d!==l?d-l:o.name.localeCompare(n.name)})}function Dd(a){var e,t,o;if(!a)return[];const n=(e=a.snapshot.data)==null?void 0:e.trend;if(Array.isArray(n)&&n.length>0)return n;const r=(o=(t=a.trendFallback)==null?void 0:t.data)==null?void 0:o.trend;return Array.isArray(r)&&r.length>0?r:[]}function Rd(a){var e;const t=(e=a?.snapshot.data)==null?void 0:e.models;return!Array.isArray(t)||t.length===0?[]:[...t].sort((o,n)=>(n.actual_cost||0)-(o.actual_cost||0)||(n.requests||0)-(o.requests||0))}function qd(a,e){if(!a)return"";if(e==="hour"){const o=a.match(/(\d{2}:\d{2})/);return o?o[1]:a.slice(-5)}const t=a.match(/(\d{4})-(\d{2})-(\d{2})/);return t?`${t[3]}/${t[2]}`:a}function Bd(a){return a>=500?"danger":a===429||a>=400?"warn":"info"}function Rp(a){const e=a.toLowerCase();return e==="active"?"ok":e==="inactive"||e==="disabled"?"warn":e==="revoked"||e==="expired"?"danger":"neutral"}function Uo(a,e){var t;const o=e.state==="live"?"ok":e.state==="stale"?"warn":"danger",n=e.label||(e.state==="live"?"Ao vivo":e.state==="stale"?e.revalidating?"Em cache (atualizando\u2026)":"Em cache":"Erro"),r=zo(e.updatedAt),i=(t=e.hostUI)==null?void 0:t.RelativeTime,l=e.updatedAt&&typeof i=="function"&&r!==null?a.createElement(i,{timestamp:r}):e.updatedAt?`atualizado ${fn(e.updatedAt)}`:null;return a.createElement("span",{className:"ut-meta","data-state":e.state,title:e.source},a.createElement("span",{className:"ut-meta-status"},a.createElement("span",{className:"ut-dot","data-tone":o,"aria-hidden":"true"}),a.createElement("span",null,n)),l?a.createElement("span",{className:"nm-num"},l):null)}function yi(a,e,t){return`usage_above_fold_v1:${a}:${e}:${t}`}function ya(a,e){return{status:"empty",data:e,fetched_at:null,source:"none",route:a}}function qp(a){let e=0,t=0,o=0,n=0,r=0,i=0,l=0,d=0,s=0;for(const c of a){const m=Number(c.cache_creation_tokens||0),p=Number(c.cache_read_tokens||0);e+=Number(c.requests||0),t+=Number(c.input_tokens||0),o+=Number(c.output_tokens||0),n+=m,r+=p,i+=m+p,l+=Number(c.total_tokens||0),d+=Number(c.cost||0),s+=Number(c.actual_cost??c.cost??0)}return{total_requests:e,total_input_tokens:t,total_output_tokens:o,total_cache_creation_tokens:n,total_cache_read_tokens:r,total_cache_tokens:i,total_tokens:l,total_cost:d,total_actual_cost:s,average_duration_ms:0}}function bi(a,e,t){var o,n,r;const i=t?.now||new Date,l=eo(e,i,t?.timezone),d=t?.granularity||l.granularity,s=ks(a,{start_date:l.start_date,end_date:l.end_date,timezone:l.timezone}),c=ws(a,yi(e,l.start_date,l.end_date));if(!s&&!(c!=null&&c.data))return null;const m=s?.points||[],p=s?.fetched_at||c?.fetched_at||i.toISOString(),u=((o=c?.data)==null?void 0:o.stats)??(m.length>0?qp(m):null),g=((n=c?.data)==null?void 0:n.previousStats)??null,y=Array.isArray((r=c?.data)==null?void 0:r.models)?c.data.models:[];return{period:e,granularity:d,range:l,stats:{status:u?"stale":"empty",data:u,fetched_at:p,source:"cache",route:"cache:shared"},previousStats:g?{status:"stale",data:g,fetched_at:p,source:"cache",route:"cache:shared"}:null,snapshot:{status:m.length>0||y.length>0?"stale":"empty",data:{generated_at:p,start_date:l.start_date,end_date:l.end_date,granularity:d,trend:m,models:y},fetched_at:p,source:"cache",route:"cache:shared_daily_curve"},trendFallback:null,apiKeys:ya("lazy:api_keys",{items:[],total:0,page:1,page_size:100,pages:0}),apiKeysUsage:ya("lazy:api_keys_usage",{stats:{}}),errors:ya("lazy:errors",{items:[],total:0,page:1,page_size:100,pages:0}),logs:ya("lazy:logs",{items:[],total:0,page:1,page_size:100,pages:0}),logsNotice:null,belowFoldLoaded:!1}}async function xi(a,e,t){var o;const n=t?.now||new Date,r=eo(e,n,t?.timezone),i=fi(r),l=t?.granularity||r.granularity,d=t?.mcpClient||$t(a,{getToken:t?.getToken||(()=>null),storage:t?.storage,now:()=>n.getTime()}),s={start_date:r.start_date,end_date:r.end_date,timezone:r.timezone},c=Vt(n.getTime()),[m,p,u]=await Promise.all([d.getUsageStats({...s,todayDateKey:c}),d.fetchDailyUsageCurve({start_date:r.start_date,end_date:r.end_date,timezone:r.timezone,concurrency:t?.maxConcurrency??6,todayDateKey:c}),d.getUsageStats({start_date:i.start_date,end_date:i.end_date,timezone:i.timezone,todayDateKey:c})]),g=((o=p.data)==null?void 0:o.trend)||[],y=p.status==="error"?"error":p.status==="stale"?"stale":g.length>0?"live":"empty",v={status:y,data:y==="error"?null:{generated_at:p.fetched_at||n.toISOString(),start_date:r.start_date,end_date:r.end_date,granularity:l,trend:g,models:[]},fetched_at:p.fetched_at||m.fetched_at,source:p.source,route:"mcp:user_get_usage_stats(above_fold)",error:y==="error"?p.error:void 0};return(m.data||u.data)&&pr(t?.storage,yi(e,r.start_date,r.end_date),{stats:m.data,previousStats:u.data},m.fetched_at||p.fetched_at||n.toISOString(),"mcp:above_fold"),{period:e,granularity:l,range:r,stats:m,previousStats:u,snapshot:v,trendFallback:null}}async function ki(a,e,t){var o,n,r,i,l,d,s,c;const m=t?.now||new Date,p=t?.mcpClient||$t(a,{getToken:t?.getToken||(()=>null),storage:t?.storage,now:()=>m.getTime()}),u={start_date:e.start_date,end_date:e.end_date,timezone:e.timezone},[g,y]=await Promise.all([p.fetchPaginatedUsageLogs({...u,pageSize:100,maxPages:t?.maxLogPages??5}),p.listApiKeys({page:1,page_size:100})]),v=((o=g.data)==null?void 0:o.byModel)||[],f=Vt(m.getTime()),x={},C=((n=g.data)==null?void 0:n.byApiKey)||{},h=Array.isArray((r=y.data)==null?void 0:r.items)?y.data.items:[],N=L=>{if(!L)return!1;const R=Date.parse(L);return Number.isFinite(R)?Vt(R)===f:String(L).slice(0,10)===f},b=h.filter(L=>typeof L.usage_1d=="number"&&Number.isFinite(L.usage_1d)?!1:N(L.last_used_at)||!!C[L.id]).slice(0,12),w=new Map;b.length>0&&typeof p.getUsageStats=="function"&&await dn(b,4,async L=>{try{const R=await p.getUsageStats({api_key_id:L.id,start_date:f,end_date:f,timezone:e.timezone,todayDateKey:f});R.status!=="error"&&R.data&&typeof R.data.total_actual_cost=="number"&&Number.isFinite(R.data.total_actual_cost)&&w.set(L.id,R.data.total_actual_cost)}catch{}});const _=new Set;for(const L of h){_.add(L.id);const R=C[L.id],T=typeof L.usage_1d=="number"&&Number.isFinite(L.usage_1d)?Number(L.usage_1d):null,I=w.has(L.id)?w.get(L.id):null,F=R&&typeof R.today_actual_cost=="number"&&(R.today_requests>0||e.start_date===f)?R.today_actual_cost:null,k=N(L.last_used_at),B=T??I??F??(L.last_used_at&&!k?0:null),E=typeof L.quota_used=="number"&&Number.isFinite(L.quota_used)?L.quota_used:null,Q=R&&Number.isFinite(R.actual_cost)?R.actual_cost:null;let M=null;E!==null&&E>0?M=Math.max(E,B??0):Q!==null?M=Math.max(Q,B??0):B!==null&&(M=B),(B!==null||M!==null)&&(x[String(L.id)]={api_key_id:L.id,today_actual_cost:B??null,total_actual_cost:M??null})}for(const[L,R]of Object.entries(C)){const T=Number(L);_.has(T)||(x[L]={api_key_id:T,today_actual_cost:R.today_requests>0||e.start_date===f?R.today_actual_cost:0,total_actual_cost:R.actual_cost})}const A={status:y.status==="error"?"error":Object.keys(x).length>0?g.status==="stale"?"stale":"live":"empty",data:y.status==="error"?null:{stats:x},fetched_at:g.fetched_at||y.fetched_at,source:g.source,route:"mcp:user_list_usage",error:y.status==="error"?y.error:void 0},$={status:"empty",data:{items:[],total:0,page:1,page_size:100,pages:0},fetched_at:g.fetched_at||y.fetched_at,source:g.source,route:"mcp:unavailable"},S=g.status==="error"?{status:"error",data:null,fetched_at:g.fetched_at,source:g.source,route:g.route,error:g.error}:{status:g.status,data:{items:((i=g.data)==null?void 0:i.items)||[],total:((l=g.data)==null?void 0:l.total)||0,page:1,page_size:((d=g.data)==null?void 0:d.pageSize)||100,pages:((s=g.data)==null?void 0:s.pagesFetched)||1},fetched_at:g.fetched_at,source:g.source,route:g.route,error:g.error};return{models:v,apiKeys:y,apiKeysUsage:A,errors:$,logs:S,logsNotice:((c=g.data)==null?void 0:c.notice)??null,fetchedAt:g.fetched_at||y.fetched_at||m.toISOString()}}async function wi(a,e,t){var o,n,r,i,l;const d=t?.now||new Date,s=eo(e,d,t?.timezone),c=fi(s),m=t?.granularity||s.granularity,p={start_date:s.start_date,end_date:s.end_date,timezone:s.timezone},[u,g,y]=await Promise.all([a.getUsageStats(p),a.getDashboardSnapshotV2({...p,granularity:m,include_trend:!0,include_model_stats:!0,include_group_stats:!1}),a.getUsageStats({start_date:c.start_date,end_date:c.end_date,timezone:c.timezone})]);let v=null;g.status!=="error"&&(!Array.isArray((o=g.data)==null?void 0:o.trend)||g.data.trend.length===0)&&(v=await a.getDashboardTrend({...p,granularity:m}));const f=(r=(n=g.data)==null?void 0:n.trend)!=null&&r.length?g.data.trend:(i=v?.data)==null?void 0:i.trend;return m==="day"&&Array.isArray(f)&&f.length>0&&cr(t?.storage,f,{timezone:s.timezone},g.fetched_at||v?.fetched_at||d.toISOString(),g.route),(u.data||y.data)&&pr(t?.storage,yi(e,s.start_date,s.end_date),{stats:u.data,previousStats:y.data,models:((l=g.data)==null?void 0:l.models)||[]},u.fetched_at||g.fetched_at||d.toISOString(),"rest:above_fold"),{period:e,granularity:m,range:s,stats:u,previousStats:y,snapshot:g,trendFallback:v}}async function _i(a,e){var t;const o={start_date:e.start_date,end_date:e.end_date,timezone:e.timezone},[n,r,i]=await Promise.all([a.listApiKeys({page:1,page_size:100}),a.listUsageErrors({...o,page:1,page_size:100}),a.listUsage({...o,page:1,page_size:100})]);let l;const d=Array.isArray((t=n.data)==null?void 0:t.items)?n.data.items.map(s=>s.id).filter(s=>typeof s=="number"&&Number.isFinite(s)):[];return d.length>0?l=await a.getApiKeysUsage(d):l={status:n.status==="error"?"error":"empty",data:n.status==="error"?null:{stats:{}},fetched_at:n.fetched_at,source:n.source,route:"/usage/dashboard/api-keys-usage",error:n.error},{models:[],apiKeys:n,apiKeysUsage:l,errors:r,logs:i,logsNotice:null,fetchedAt:l.fetched_at||i.fetched_at||r.fetched_at}}async function Bp(a,e,t){const o=eo(e,t?.now,t?.timezone),[n,r]=await Promise.all([wi(a,e,t),_i(a,o)]);return{period:n.period,granularity:n.granularity,range:n.range,stats:n.stats,previousStats:n.previousStats,snapshot:n.snapshot,trendFallback:n.trendFallback,apiKeys:r.apiKeys,apiKeysUsage:r.apiKeysUsage,errors:r.errors,logs:r.logs,logsNotice:r.logsNotice,belowFoldLoaded:!0}}async function jp(a,e,t){var o;const n=t?.now||new Date,r=eo(e,n,t?.timezone),i=t?.mcpClient||$t(a,{getToken:t?.getToken||(()=>null),storage:t?.storage,now:()=>n.getTime()}),[l,d]=await Promise.all([xi(a,e,{granularity:t?.granularity,now:n,timezone:t?.timezone,mcpClient:i,storage:t?.storage,maxConcurrency:t?.maxConcurrency}),ki(a,r,{now:n,mcpClient:i,storage:t?.storage,maxLogPages:t?.maxLogPages})]),s=((o=l.snapshot.data)==null?void 0:o.trend)||[],c=d.models,m=l.snapshot.status==="error"&&d.logs.status==="error"?"error":l.snapshot.status==="stale"||d.logs.status==="stale"?"stale":s.length>0||c.length>0?"live":"empty",p={status:m,data:m==="error"?null:{generated_at:l.snapshot.fetched_at||d.fetchedAt||n.toISOString(),start_date:l.range.start_date,end_date:l.range.end_date,granularity:l.granularity,trend:s,models:c},fetched_at:l.snapshot.fetched_at||d.fetchedAt||l.stats.fetched_at,source:l.snapshot.source!=="none"?l.snapshot.source:d.logs.source,route:"mcp:user_get_usage_stats+user_list_usage",error:m==="error"?l.snapshot.error||d.logs.error:void 0};return{period:l.period,granularity:l.granularity,range:l.range,stats:l.stats,previousStats:l.previousStats,snapshot:p,trendFallback:null,apiKeys:d.apiKeys,apiKeysUsage:d.apiKeysUsage,errors:d.errors,logs:d.logs,logsNotice:d.logsNotice,belowFoldLoaded:!0}}function jd(a){const e=a?.react,t=ni(e),o=jl(e);return function(n){var r,i,l,d,s,c,m,p,u,g,y,v,f,x;const{token:C,loadToken:h,hostUI:N=null,apiClient:b,mcpClient:w,storage:_,now:A}=n,$=A||(()=>new Date),[S,L]=e.useState("7d"),[R,T]=e.useState(null),[I,F]=e.useState(()=>[...Za]),[k,B]=e.useState(()=>bi(_,"7d",{now:$()})),[E,Q]=e.useState(!1),[M,P]=e.useState(!1),[H,ne]=e.useState(()=>typeof IntersectionObserver>"u"),U=e.useRef(null),q=e.useRef(0),ie=R||(S==="today"?"hour":"day"),D=e.useCallback(async()=>C&&C.trim()?C.trim():h?h():null,[C,h]),Y=e.useRef(null);Y.current?b&&Y.current!==b&&(Y.current=b):Y.current=b||Gt(a,{getToken:D,storage:_}),e.useEffect(()=>{if(H)return;if(typeof IntersectionObserver>"u"){ne(!0);return}const V=U.current;if(!V)return;const Le=new IntersectionObserver(Oe=>{Oe.some(Qe=>Qe.isIntersecting)&&(ne(!0),Le.disconnect())},{rootMargin:"120px 0px"});return Le.observe(V),()=>Le.disconnect()},[H]);const te=e.useCallback(async(V,Le)=>{P(!0);try{let Oe;if(!b&&(w||zt(await D()))){const Qe=w?null:await D();Oe=await ki(a,V,{now:$(),getToken:()=>Qe,mcpClient:w,storage:_})}else if(Y.current)Oe=await _i(Y.current,V);else return;if(q.current!==Le)return;B(Qe=>{var z;if(!Qe)return Qe;const ae=((z=Qe.snapshot.data)==null?void 0:z.models)||[],J=Oe.models.length>0?Oe.models:ae,ye=Qe.snapshot.data?{...Qe.snapshot.data,models:J}:J.length>0?{generated_at:Oe.fetchedAt||$().toISOString(),start_date:Qe.range.start_date,end_date:Qe.range.end_date,granularity:Qe.granularity,trend:[],models:J}:null;return{...Qe,snapshot:{...Qe.snapshot,data:ye},apiKeys:Oe.apiKeys,apiKeysUsage:Oe.apiKeysUsage,errors:Oe.errors,logs:Oe.logs,logsNotice:Oe.logsNotice,belowFoldLoaded:!0}})}finally{q.current===Le&&P(!1)}},[b,w,D,_]),de=e.useCallback(async(V,Le)=>{const Oe=++q.current,Qe=$(),z=bi(_,V,{granularity:Le,now:Qe});z&&B(z),Q(!0);try{let ae;if(!b&&(w||zt(await D()))){const J=w?null:await D();ae=await xi(a,V,{granularity:Le,now:Qe,getToken:()=>J,mcpClient:w,storage:_})}else if(Y.current)ae=await wi(Y.current,V,{granularity:Le,now:Qe,storage:_});else return;if(q.current!==Oe)return;B(J=>({period:ae.period,granularity:ae.granularity,range:ae.range,stats:ae.stats,previousStats:ae.previousStats,snapshot:ae.snapshot,trendFallback:ae.trendFallback,apiKeys:J!=null&&J.belowFoldLoaded&&J.period===ae.period?J.apiKeys:ya("lazy:api_keys",{items:[],total:0,page:1,page_size:100,pages:0}),apiKeysUsage:J!=null&&J.belowFoldLoaded&&J.period===ae.period?J.apiKeysUsage:ya("lazy:api_keys_usage",{stats:{}}),errors:J!=null&&J.belowFoldLoaded&&J.period===ae.period?J.errors:ya("lazy:errors",{items:[],total:0,page:1,page_size:100,pages:0}),logs:J!=null&&J.belowFoldLoaded&&J.period===ae.period?J.logs:ya("lazy:logs",{items:[],total:0,page:1,page_size:100,pages:0}),logsNotice:J!=null&&J.belowFoldLoaded&&J.period===ae.period?J.logsNotice:null,belowFoldLoaded:!1})),H&&te(ae.range,Oe)}finally{q.current===Oe&&Q(!1)}},[b,w,D,_,H,te]);e.useEffect(()=>{de(S,ie)},[S,ie,de]),e.useEffect(()=>{!H||!k||k.belowFoldLoaded||M||te(k.range,q.current)},[H,k?.range.start_date,k?.range.end_date,k?.belowFoldLoaded,M,te]);const _e=V=>{L(V==="today"||V==="30d"?V:"7d"),T(null)},j=k?.stats||null,le=((r=k?.previousStats)==null?void 0:r.data)||null,oe=k?.snapshot||null,ee=j?.data||null,ue=Dd(k),ke=Rd(k),xe=Ud((i=k?.apiKeys.data)==null?void 0:i.items,(l=k?.apiKeysUsage.data)==null?void 0:l.stats),Fe=Pd((d=k?.errors.data)==null?void 0:d.items),We=e.useMemo(()=>{var V;return vo(((V=k?.logs.data)==null?void 0:V.items)||[])},[(s=k?.logs.data)==null?void 0:s.items]),Pe=wt(j)||wt(oe),G=Pe?"error":oo(j||oe),fe=j?.fetched_at||oe?.fetched_at||null,Te=Vt($().getTime()),Ye=N!=null&&N.Tabs?e.createElement(N.Tabs,{items:mi.map(V=>({id:V.id,label:V.label})),value:S,onChange:_e,variant:"segmented"}):e.createElement("div",{className:"nm-segmented",role:"tablist","aria-label":"Per\xEDodo de uso"},...mi.map(V=>e.createElement("button",{key:V.id,type:"button",role:"tab","aria-selected":S===V.id,className:"nm-seg-btn","data-active":S===V.id?"true":"false",onClick:()=>_e(V.id)},V.label))),Ue=e.createElement("div",{className:"nm-shell-header-row",style:{display:"flex",alignItems:"center",justifyContent:"space-between",flexWrap:"wrap",gap:"12px"}},e.createElement("div",{style:{display:"flex",flexDirection:"column",gap:"4px",minWidth:0}},e.createElement("div",{style:{display:"flex",alignItems:"center",gap:"8px",flexWrap:"wrap"}},e.createElement("h3",{className:"nm-shell-title"},"Uso"),Pe?e.createElement("span",{className:"nm-pill","data-tone":"danger"},Pe):null),Uo(e,{source:"Sub2API",updatedAt:fe,state:G,label:Pe||void 0,revalidating:E&&G==="stale",hostUI:N})),e.createElement("div",{style:{display:"flex",alignItems:"center",gap:"8px",flexWrap:"wrap"}},Ye,e.createElement("button",{type:"button",className:"nm-btn",disabled:E,onClick:()=>void de(S,ie)},E?"Atualizando\u2026":"Atualizar"))),O=ee&&typeof ee.total_cache_tokens=="number"?ee.total_cache_tokens:ee&&(typeof ee.total_cache_creation_tokens=="number"||typeof ee.total_cache_read_tokens=="number")?(ee.total_cache_creation_tokens||0)+(ee.total_cache_read_tokens||0):null,ge=E&&!k?va(e,{count:4,height:76}):e.createElement("section",{className:"ut-summary","data-section":"usage-kpis"},e.createElement("div",{className:"ut-summary-hero"},e.createElement("div",null,e.createElement("div",{className:"ut-summary-kicker"},"Custo cobrado no per\xEDodo"),e.createElement("div",{className:"ut-summary-cost"},kt(ee?.total_actual_cost)),e.createElement("div",{className:"ut-summary-sub"},ee&&typeof ee.total_cost=="number"?`Pre\xE7o de tabela: ${kt(ee.total_cost)} (total real do servidor)`:k?`Janela ${Po(k.range.start_date,k.range.end_date)} (total real do servidor)`:"Sem leitura no per\xEDodo")),k?e.createElement("span",{className:"ut-strip-sub"},k.period==="7d"&&k.range.end_date===Te?`${Po(k.range.start_date,k.range.end_date)} (6 dias completos + hoje parcial)`:k.period==="today"?`${Po(k.range.start_date,k.range.end_date)} (hoje, parcial)`:Po(k.range.start_date,k.range.end_date)):null),e.createElement("div",{className:"ut-summary-strip"},e.createElement("div",{className:"ut-strip-cell"},e.createElement("span",{className:"ut-strip-label"},"Requisi\xE7\xF5es"),e.createElement("span",{className:"ut-strip-val"},Zt(ee?.total_requests)),e.createElement("span",{className:"ut-strip-sub"},j?.status==="stale"?"Cache local":"Chamadas contabilizadas")),e.createElement("div",{className:"ut-strip-cell"},e.createElement("span",{className:"ut-strip-label"},"Tokens"),e.createElement("span",{className:"ut-strip-val"},Ft(ee?.total_tokens)),e.createElement("span",{className:"ut-strip-sub"},ee?`Entrada ${Ft(ee.total_input_tokens)}, sa\xEDda ${Ft(ee.total_output_tokens)}, cache ${Ft(O)}`:"Entrada, sa\xEDda e cache")),e.createElement("div",{className:"ut-strip-cell"},e.createElement("span",{className:"ut-strip-label"},"Dura\xE7\xE3o m\xE9dia"),e.createElement("span",{className:"ut-strip-val"},vi(ee?.average_duration_ms)),e.createElement("span",{className:"ut-strip-sub"},j?.status==="stale"?"Cache local":"Tempo m\xE9dio por resposta")))),ve=wt(oe)||wt(k?.trendFallback),he=I.length===Za.length,Ge=I.length===1,be=I[0]||"actual_cost",Ee=ee&&typeof ee.total_actual_cost=="number"?ee.total_actual_cost:ue.reduce((V,Le)=>V+Number(Le.actual_cost||0),0),Ze=ee&&typeof ee.total_requests=="number"?ee.total_requests:ue.reduce((V,Le)=>V+Number(Le.requests||0),0),Ve=ee&&typeof ee.total_tokens=="number"?ee.total_tokens:ue.reduce((V,Le)=>V+Number(Le.total_tokens||0),0),X=$n(Ee,le?.total_actual_cost,!0),K=$n(Ze,le?.total_requests,!1),ce=$n(Ve,le?.total_tokens,!1),Ce={actual_cost:{id:"actual_cost",label:"Custo",totalLabel:kt(Ee),deltaLabel:X.label,deltaTone:X.tone,tone:"accent",accentColor:"var(--affordance-accent-prominent, var(--nm-primary, AccentColor))",formatValue:kt},requests:{id:"requests",label:"Requisi\xE7\xF5es",totalLabel:Zt(Ze),deltaLabel:K.label,deltaTone:K.tone,tone:"info",formatValue:Zt},total_tokens:{id:"total_tokens",label:"Tokens",totalLabel:Ft(Ve),deltaLabel:ce.label,deltaTone:ce.tone,tone:"ok",formatValue:Ft}},me=I.map(V=>Ce[V]),$e=ue.map(V=>{const Le=qd(V.date,ie),Oe=ie==="day"&&String(V.date||"").slice(0,10)===Te;return{id:V.date,label:Le,tooltipTitle:Oe?`${Le} (hoje, parcial)`:Le,isPartialToday:Oe,values:{actual_cost:Number(V.actual_cost||0),requests:Number(V.requests||0),total_tokens:Number(V.total_tokens||0)},formattedValues:{actual_cost:kt(V.actual_cost),requests:Zt(V.requests),total_tokens:Ft(V.total_tokens)}}}),ot=V=>be==="requests"?Zt(V):be==="total_tokens"?Ft(V):kt(V),je=ue.map(V=>{const Le=qd(V.date,ie),Oe=ie==="day"&&String(V.date||"").slice(0,10)===Te,Qe=be==="requests"?V.requests:be==="total_tokens"?V.total_tokens:V.actual_cost;return{id:V.date,label:Le,value:Qe,isPartialToday:Oe,tooltipTitle:Oe?`${Le} (hoje, parcial)`:Le,tooltipValue:ot(Qe),tooltipSub:`${Ft(V.total_tokens)} ${to(V.total_tokens,"token","tokens")}, ${ao(V.requests,"requisi\xE7\xE3o","requisi\xE7\xF5es")}`}}),Me=e.createElement("section",{className:"ui-card-pad","data-section":"usage-trend","data-trend-mode":Ge?"single":"multiples","data-selected-metrics":I.join(",")},e.createElement("div",{className:"ut-section-head"},e.createElement("div",{style:{display:"flex",alignItems:"center",gap:"8px",flexWrap:"wrap"}},e.createElement("h4",{className:"ut-section-title"},"Tend\xEAncia"),e.createElement("span",{className:"nm-pill"},ie==="hour"?"por hora":"por dia"),ve?e.createElement("span",{className:"nm-pill","data-tone":"danger"},ve):null),e.createElement("div",{style:{display:"flex",alignItems:"center",gap:"6px",flexWrap:"wrap"}},e.createElement("div",{className:"nm-segmented ut-metric-chips",role:"group","aria-label":"M\xE9tricas da tend\xEAncia"},e.createElement("button",{key:"all",type:"button",className:"nm-seg-btn","data-metric-chip":"all","data-active":he?"true":"false","aria-pressed":he,onClick:()=>F(V=>gi(V,"all"))},"Todas"),...[{id:"actual_cost",label:"Custo"},{id:"requests",label:"Requisi\xE7\xF5es"},{id:"total_tokens",label:"Tokens"}].map(V=>{const Le=!he&&I.includes(V.id);return e.createElement("button",{key:V.id,type:"button",className:"nm-seg-btn","data-metric-chip":V.id,"data-active":Le?"true":"false","aria-pressed":Le,title:`Mostrar s\xF3 ${V.label} (\u2318 ou Ctrl+clique para combinar)`,onClick:Oe=>F(Qe=>gi(Qe,V.id,{multi:!!(Oe!=null&&Oe.metaKey||Oe!=null&&Oe.ctrlKey)}))},V.label)})),e.createElement("div",{className:"nm-segmented",role:"group","aria-label":"Granularidade da tend\xEAncia"},...[{id:"hour",label:"Hora"},{id:"day",label:"Dia"}].map(V=>e.createElement("button",{key:V.id,type:"button",className:"nm-seg-btn","data-granularity-btn":V.id,"data-active":ie===V.id?"true":"false",onClick:()=>T(V.id)},V.label))))),ve?Tt(e,{title:`Falha ao carregar tend\xEAncia (${ve})`,description:((c=oe?.error)==null?void 0:c.message)||"A API n\xE3o respondeu para o per\xEDodo selecionado.",hostUI:N}):E&&ue.length===0?va(e,{count:3,height:68}):ue.length>0?Ge?e.createElement(t,{points:je,width:680,height:160,tone:be==="actual_cost"?"accent":be==="requests"?"info":"ok",accentColor:be==="actual_cost"?"var(--affordance-accent-prominent, var(--nm-primary, AccentColor))":void 0,panelBgColor:"var(--nm-card-bg, var(--bg-panel, Canvas))",gridColor:"var(--nm-border, var(--border-primary))",mutedColor:"var(--nm-muted, var(--text-tertiary))",borderStrongColor:"var(--nm-border-strong, var(--border-prominent))",surfaceInsetColor:"var(--nm-surface-inset, var(--surface-inset, Canvas))",fixedReadout:!0,readoutMetricId:be,readoutMetricLabel:Ce[be].label,ariaLabel:`Gr\xE1fico de tend\xEAncia de ${Ce[be].label}`}):e.createElement(o,{series:me,points:$e,width:680,rowHeight:74,ariaLabel:"Tend\xEAncia em pequenos m\xFAltiplos sincronizados"}):Tt(e,{title:"Sem s\xE9rie temporal no per\xEDodo",description:"Nenhum ponto de consumo retornado pelo gateway para esta janela.",hostUI:N})),pt=!H||M&&!(k!=null&&k.belowFoldLoaded),He=ke.slice(0,12),qt=He.reduce((V,Le)=>Math.max(V,Number(Le.actual_cost||0)),0),Bt=((m=k?.logs.data)==null?void 0:m.total)??0,ka=((u=(p=k?.logs.data)==null?void 0:p.items)==null?void 0:u.length)??0,Ot=k!=null&&k.logsNotice?Bt>ka?`${k.logsNotice} de ${Zt(Bt)}`:k.logsNotice:null,ra=He.reduce((V,Le)=>V+Number(Le.actual_cost||0),0),ia=e.createElement("section",{className:"ui-card-pad","data-section":"usage-models"},e.createElement("div",{className:"ut-section-head"},e.createElement("div",{style:{display:"flex",alignItems:"center",gap:"8px",flexWrap:"wrap"}},e.createElement("h4",{className:"ut-section-title"},"Ranking de modelos"),Ot?e.createElement("span",{className:"nm-pill"},Ot):null),Uo(e,{source:k!=null&&k.logsNotice?"mcp:user_list_usage":"snapshot-v2",updatedAt:k?.logs.fetched_at||oe?.fetched_at||null,state:oo(k!=null&&k.logsNotice?k?.logs:oe),label:wt(oe)||void 0,hostUI:N})),Ot&&He.length>0?e.createElement("div",{className:"ut-strip-sub",style:{marginBottom:"8px"}},`Subtotal na amostra: ${kt(ra)} (n\xE3o inclui requisi\xE7\xF5es mais antigas fora da amostra)`):null,pt&&ke.length===0?va(e,{count:4,height:32}):wt(oe)?Tt(e,{title:`Ranking indispon\xEDvel (${wt(oe)})`,description:(g=oe?.error)==null?void 0:g.message,hostUI:N}):ke.length===0?Tt(e,{title:"Sem consumo por modelo",description:"Nenhuma requisi\xE7\xE3o registrada no per\xEDodo selecionado.",hostUI:N}):wn(e,{items:He.map(V=>({id:V.model,label:V.model,leading:st(e,{model:V.model,size:16,hostUI:N}),value:hi(V.actual_cost,qt,V.requests),valueLabel:`${kt(V.actual_cost)} (${ao(V.requests,"requisi\xE7\xE3o","requisi\xE7\xF5es")})`,secondaryLabel:`${Ft(V.total_tokens)} ${to(V.total_tokens,"token","tokens")}`,tone:"accent"})),ariaLabel:qt>0?"Ranking de modelos por custo cobrado":"Ranking de modelos por requisi\xE7\xF5es"})),dt=wt(k?.apiKeys)||wt(k?.apiKeysUsage),tt=e.createElement("section",{className:"ui-card","data-section":"usage-api-keys"},e.createElement("div",{style:{display:"flex",alignItems:"center",justifyContent:"space-between",flexWrap:"wrap",gap:"8px",padding:"14px 16px 10px"}},e.createElement("div",{style:{display:"flex",alignItems:"center",gap:"8px",flexWrap:"wrap"}},e.createElement("h4",{className:"ut-section-title"},"Chaves de API"),dt?e.createElement("span",{className:"nm-pill","data-tone":"danger"},dt):null),Uo(e,{source:"api-keys-usage",updatedAt:k?.apiKeysUsage.fetched_at||k?.apiKeys.fetched_at||null,state:dt?"error":oo(k?.apiKeys),label:dt||void 0,hostUI:N})),pt&&xe.length===0?e.createElement("div",{style:{padding:"0 16px 16px"}},va(e,{count:3,height:34})):wt(k?.apiKeys)?e.createElement("div",{style:{padding:"0 16px 16px"}},Tt(e,{title:`Chaves indispon\xEDveis (${wt(k?.apiKeys)})`,description:(y=k?.apiKeys.error)==null?void 0:y.message,hostUI:N})):xe.length===0?e.createElement("div",{style:{padding:"0 16px 16px"}},Tt(e,{title:"Nenhuma chave de API encontrada",description:"Crie ou vincule uma chave na conta NexusMind para acompanhar o consumo por chave.",hostUI:N})):e.createElement("div",{style:{width:"100%",overflowX:"auto"}},e.createElement("table",{className:"nm-table"},e.createElement("thead",null,e.createElement("tr",null,e.createElement("th",null,"Chave"),e.createElement("th",null,"Status"),e.createElement("th",null,"Hoje"),e.createElement("th",null,"Acumulado"),e.createElement("th",null,"Cota"),e.createElement("th",null,"\xDAltimo uso"))),e.createElement("tbody",null,...xe.map(V=>{const Le=V.quota!==null&&V.quota>0?`${kt(V.quota_used)} / ${kt(V.quota)}`:V.quota===0?"ilimitada":"\u2014";return e.createElement("tr",{key:V.id},e.createElement("td",null,e.createElement("div",{style:{fontWeight:600}},V.name),V.group_name?e.createElement("div",{style:{fontSize:"11.5px",color:"var(--nm-muted)"}},V.group_name):null),e.createElement("td",null,e.createElement("span",{className:"nm-pill","data-tone":Rp(V.status)},V.status)),e.createElement("td",{className:"nm-num"},kt(V.today_cost)),e.createElement("td",{className:"nm-num"},kt(V.total_cost)),e.createElement("td",{className:"nm-num"},Le),e.createElement("td",{className:"nm-num"},Od(V.last_used_at)))}))))),mt=wt(k?.errors),Pa=e.createElement("section",{className:"ui-card-pad","data-section":"usage-errors"},e.createElement("div",{className:"ut-section-head"},e.createElement("div",{style:{display:"flex",alignItems:"center",gap:"8px",flexWrap:"wrap"}},e.createElement("h4",{className:"ut-section-title"},"Erros por status HTTP"),mt?e.createElement("span",{className:"nm-pill","data-tone":"danger"},mt):null),Uo(e,{source:"/usage/errors",updatedAt:k?.errors.fetched_at||null,state:oo(k?.errors),label:mt||void 0,hostUI:N})),pt&&Fe.length===0?va(e,{count:3,height:32}):mt?Tt(e,{title:`Falha ao consultar erros (${mt})`,description:((v=k?.errors.error)==null?void 0:v.http_status)===403?"Visualiza\xE7\xE3o de erros por usu\xE1rio desabilitada no servidor ou sem permiss\xE3o.":(f=k?.errors.error)==null?void 0:f.message,hostUI:N}):Fe.length===0?Tt(e,{title:"Nenhum erro no per\xEDodo",description:"Nenhuma requisi\xE7\xE3o com falha retornada por /usage/errors nesta janela.",hostUI:N}):e.createElement("div",{style:{display:"flex",flexDirection:"column",gap:"8px"}},...Fe.map(V=>{const Le=Object.entries(V.categories).sort((Oe,Qe)=>Qe[1]-Oe[1]).map(([Oe,Qe])=>`${Oe} (${Qe})`).join(", ");return e.createElement("div",{key:V.status_code,className:"nm-list-row",style:{padding:"8px 0"}},e.createElement("div",{style:{display:"flex",flexDirection:"column",gap:"2px",minWidth:0}},e.createElement("div",{style:{display:"flex",alignItems:"center",gap:"8px",flexWrap:"wrap"}},e.createElement("span",{className:"nm-pill","data-tone":Bd(V.status_code)},`HTTP ${V.status_code}`),e.createElement("span",{style:{fontSize:"12px",color:"var(--nm-fg-secondary)"}},Le)),V.sample_message?e.createElement("span",{style:{fontSize:"11.5px",color:"var(--nm-muted)",overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}},V.sample_message):null),Xa(e,{kind:"custom",label:to(V.count,"ocorr\xEAncia","ocorr\xEAncias"),value:Zt(V.count),tone:Bd(V.status_code)}))}))),It=wt(k?.logs),Ua=We.totals.attributed_requests>0,wa=We.agents.reduce((V,Le)=>Math.max(V,Number(Le.actual_cost||0)),0),_a=e.createElement("section",{className:"ui-card-pad","data-section":"usage-by-agent"},e.createElement("div",{className:"ut-section-head"},e.createElement("div",{style:{display:"flex",alignItems:"center",gap:"8px",flexWrap:"wrap"}},e.createElement("h4",{className:"ut-section-title"},"Por agente"),e.createElement("span",{className:"nm-pill nm-mono"},`${Ra}<slug>`),Ot?e.createElement("span",{className:"nm-pill"},Ot):null,It?e.createElement("span",{className:"nm-pill","data-tone":"danger"},It):null),Uo(e,{source:"/usage",updatedAt:k?.logs.fetched_at||null,state:oo(k?.logs),label:It||void 0,hostUI:N})),pt&&!Ua?va(e,{count:3,height:32}):It?Tt(e,{title:`Logs de uso indispon\xEDveis (${It})`,description:(x=k?.logs.error)==null?void 0:x.message,hostUI:N}):Ua?e.createElement("div",{style:{display:"flex",flexDirection:"column",gap:"12px"}},We.totals.unattributed_requests>0?e.createElement("div",{className:"ut-strip-sub"},`${ao(We.totals.unattributed_requests,"requisi\xE7\xE3o","requisi\xE7\xF5es")} sem session_id (chamadas diretas ao gateway fora do Roteador Local).`):null,wn(e,{items:We.agents.map(V=>{const Le=V.agent!==da;return{id:V.agent,label:V.agent,value:hi(V.actual_cost,wa,V.requests),valueLabel:`${kt(V.actual_cost)} (${ao(V.requests,"requisi\xE7\xE3o","requisi\xE7\xF5es")})`,secondaryLabel:`${Ft(V.tokens.total)} ${to(V.tokens.total,"token","tokens")}, p50 ${vi(V.duration_ms.p50)}`,tone:Le?"accent":"info"}}),ariaLabel:wa>0?"Consumo agrupado por agente":"Requisi\xE7\xF5es agrupadas por agente"})):Tt(e,{title:"Agentes ainda n\xE3o se identificam nas requisi\xE7\xF5es",description:We.totals.unattributed_requests>0?`${ao(We.totals.unattributed_requests,"requisi\xE7\xE3o","requisi\xE7\xF5es")} no per\xEDodo ${We.totals.unattributed_requests===1?"chegou":"chegaram"} sem session_id "${Ra}<slug>". Assim que os agentes enviarem o cabe\xE7alho de sess\xE3o, o custo por agente aparece aqui.`:`Nenhuma requisi\xE7\xE3o identificada com session_id "${Ra}<slug>" neste per\xEDodo.`,hostUI:N}));return e.createElement("div",{className:"nm-shell-body","data-usage-tab":"true","data-usage-period":S},e.createElement("style",{"data-usage-tab-css":"true"},Up),Ue,ge,Me,e.createElement("div",{ref:U,className:"ut-below-fold","data-below-fold":"true","data-below-fold-visible":H?"true":"false","data-below-fold-loaded":k!=null&&k.belowFoldLoaded?"true":"false"},e.createElement("div",{className:"ut-grid2"},ia,Pa),tt,_a))}}const Do=Object.freeze({ok:"#3dd68c",warn:"#fbbf24",danger:"#f87171",info:"#60a5fa"}),Si=`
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
  --nm-ok: var(--green-11, ${Do.ok});
  --nm-ok-soft: var(--green-3, color-mix(in srgb, var(--nm-ok) 14%, transparent));
  --nm-ok-border: var(--green-7, color-mix(in srgb, var(--nm-ok) 38%, transparent));
  --nm-warn: var(--amber-11, ${Do.warn});
  --nm-warn-soft: var(--amber-3, color-mix(in srgb, var(--nm-warn) 14%, transparent));
  --nm-warn-border: var(--amber-7, color-mix(in srgb, var(--nm-warn) 38%, transparent));
  --nm-danger: var(--red-11, ${Do.danger});
  --nm-danger-soft: var(--red-3, color-mix(in srgb, var(--nm-danger) 14%, transparent));
  --nm-danger-border: var(--red-7, color-mix(in srgb, var(--nm-danger) 42%, transparent));
  --nm-info: var(--blue-11, ${Do.info});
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
`,Kd="1.1",Fn="nexusmind_router",Ci=`${Jn.replace(/\/+$/,"")}/v1`,Kp=new Set(["chat","image","video","audio","embedding","classifier"]),Wp=["minimal","low","medium","high"],Gp=["xhigh","max"],Wd=new Set(["off","minimal","low","medium","high","xhigh","max"]),Vp=/(?:^|[/_-])(veo|sora|kling|runway|video)(?:[/_.\d-]|$)/i,Hp=/(?:^|[/_-])(imagen|dall-?e|gpt-image|flux|stable-diffusion|midjourney|nano-banana|grok-imagine|image)(?:[/_.\d-]|$)/i,Qp=/(?:^|[/_-])(tts|whisper|transcribe|transcription|speech|audio|lyria|music|chirp|voice)(?:[/_.\d-]|$)/i,Xp=/(?:^|[/_-])(embed|embedding|embeddings|bge|e5)(?:[/_.\d-]|$)/i,Jp=/(?:^|[/_-])(safety-guard|guard|moderation|moderator|classifier|shieldgemma|llama-guard)(?:[/_.\d-]|$)/i,Gd=Object.freeze([{id:"tier/vip-iris",tier:"vip-iris",controlPlaneGroup:"group/vip-iris",contextWindow:131072,maxTokens:8192},{id:"tier/diretoria",tier:"diretoria",controlPlaneGroup:"group/vip-leadership",contextWindow:2e5,maxTokens:8192},{id:"tier/frontier",tier:"frontier",controlPlaneGroup:"group/frontier",contextWindow:1048576,maxTokens:65536},{id:"tier/reasoning",tier:"reasoning",controlPlaneGroup:"group/reasoning",contextWindow:1048576,maxTokens:65536},{id:"tier/code",tier:"code",controlPlaneGroup:"group/code",contextWindow:1048576,maxTokens:65536},{id:"tier/fast",tier:"fast",controlPlaneGroup:"group/fast",contextWindow:1048576,maxTokens:65536}]);function Vd(a){const e=typeof a=="string"?{id:a}:a;if(typeof e?.type=="string"){const o=e.type.trim().toLowerCase();if(Kp.has(o))return o}const t=String(e?.id||"").trim().toLowerCase();return t?Vp.test(t)?"video":Hp.test(t)?"image":Qp.test(t)?"audio":Xp.test(t)?"embedding":Jp.test(t)?"classifier":"chat":"chat"}function Ln(a){return a?!a.type||a.type==="chat":!1}function Ni(a,e){const t=String(a||e||"").trim().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/^nexusmind[\s_-]*/i,"").replace(/[^a-zA-Z0-9]+/g,"_").replace(/^_+|_+$/g,"").toUpperCase();if(!t)return["NEXUSMIND_API_KEY"];const o=`NEXUSMIND_${t}_API_KEY`;return o==="NEXUSMIND_API_KEY"?[o]:[o,"NEXUSMIND_API_KEY"]}function Hd(a,e,t=vt){const o=String(e||"").trim().toLowerCase();let n=String(t||vt).replace(/\/+$/,"");if(n.endsWith("/v1")&&(n=n.slice(0,-3)),o===Fn)return{api:"openai-completions",baseUrl:Ci};if(o==="nexusmind_responses"||String(a||"").trim().toLowerCase()==="responses")return{api:"openai-responses",baseUrl:`${n}/v1`};const r=Dt(a,o);return r==="gemini"?{api:"google-generative-ai",baseUrl:`${n}/v1beta`}:r==="antigravity"?{api:"google-generative-ai",baseUrl:`${n}/antigravity/v1beta`}:r==="anthropic"?{api:"anthropic-messages",baseUrl:n}:r==="openai"?{api:"openai-responses",baseUrl:`${n}/v1`}:r==="grok"?{api:"openai-completions",baseUrl:`${n}/v1`}:{api:"openai-completions",baseUrl:`${n}/v1`}}function Qd(a,e,t,o=vt){if(Dt(e,t)!=="antigravity")return null;let n=String(o||vt).replace(/\/+$/,"");return n.endsWith("/v1")&&(n=n.slice(0,-3)),String(a||"").trim().toLowerCase().includes("claude")?{api:"anthropic-messages",baseUrl:`${n}/antigravity`}:null}function Xd(a){if(a.thinkingLevelMap&&typeof a.thinkingLevelMap=="object"&&!Array.isArray(a.thinkingLevelMap)){const n={};for(const[r,i]of Object.entries(a.thinkingLevelMap)){const l=String(r||"").trim().toLowerCase();Wd.has(l)&&(i===null||typeof i=="string")&&(n[l]=i)}return Object.keys(n).length>0?n:void 0}const e=Array.isArray(a.reasoningEfforts)?a.reasoningEfforts:Array.isArray(a.thinkingLevels)?a.thinkingLevels:null;if(!e||e.length===0)return;const t=new Set(e.map(n=>String(n||"").trim().toLowerCase()).filter(n=>Wd.has(n)));if(t.size===0)return;const o={};for(const n of Wp)o[n]=t.has(n)?n:null;for(const n of Gp)t.has(n)&&(o[n]=n);return Object.keys(o).length>0?o:void 0}function Jd(a){return Number(a.toFixed(6))}function On(a,e){if(typeof a!="number"||!Number.isFinite(a)||a<0)return;const t=typeof e=="number"&&Number.isFinite(e)&&e>0?e:1,o=a>0&&a<.01?a*1e6:a;return Jd(o*t)}function Yd(a,e){const t=Dt(a,e),o=mr[t];return o?{ctx:o.defaultCtx,out:o.defaultOut}:{ctx:131072,out:8192}}function Zd(a,e){const t=typeof a=="string"?{id:a}:a,o=String(t?.id||"").trim();if(!o)return null;const n=String(t.display_name||t.name||o).trim()||o,r=Vd(t),i={id:o,name:n,type:r};if(t.api&&t.baseUrl)i.api=t.api,i.baseUrl=t.baseUrl;else if(e!=null&&e.platform||e!=null&&e.providerId){const p=Qd(o,e.platform,e.providerId,e.gatewayOrigin);p&&(i.api=p.api,i.baseUrl=p.baseUrl)}const l=typeof t.contextWindow=="number"?t.contextWindow:t.context_window,d=typeof t.maxTokens=="number"?t.maxTokens:t.max_tokens,s=e?.ensureChatLimits!==!1;if(typeof l=="number"&&Number.isFinite(l)&&l>0)i.contextWindow=Math.floor(l);else if(r==="chat"&&s){const p=Yd(e?.platform,e?.providerId),u=typeof e?.defaultCtx=="number"&&e.defaultCtx>0?e.defaultCtx:p.ctx;i.contextWindow=Math.floor(u)}if(typeof d=="number"&&Number.isFinite(d)&&d>0)i.maxTokens=Math.floor(d);else if(r==="chat"&&s){const p=Yd(e?.platform,e?.providerId),u=typeof e?.defaultOut=="number"&&e.defaultOut>0?e.defaultOut:p.out;i.maxTokens=Math.floor(u)}typeof t.reasoning=="boolean"?i.reasoning=t.reasoning:typeof t.supportsReasoningEffort=="boolean"&&(i.reasoning=t.supportsReasoningEffort);const c=Xd(t);if(c&&(i.thinkingLevelMap=c,i.reasoning===void 0&&(i.reasoning=!0)),Array.isArray(t.input)){const p=t.input.filter(u=>u==="text"||u==="image");p.length>0&&(i.input=Array.from(new Set(p)))}if(t.cost&&typeof t.cost=="object"){const p={};for(const u of["input","output","cacheRead","cacheWrite"]){const g=t.cost[u];typeof g=="number"&&Number.isFinite(g)&&g>=0&&(p[u]=Jd(g))}Object.keys(p).length>0&&(i.cost=p)}else if(e!=null&&e.pricing&&typeof e.pricing=="object"){const p=e.pricing,u=e?.rateMultiplier??1,g={},y=On(p.input_price,u),v=On(p.output_price,u),f=On(p.cache_read_price,u),x=On(p.cache_write_price,u);y!==void 0&&(g.input=y),v!==void 0&&(g.output=v),f!==void 0&&(g.cacheRead=f),x!==void 0&&(g.cacheWrite=x),Object.keys(g).length>0&&(i.cost=g),typeof p.image_input_price=="number"&&Number.isFinite(p.image_input_price)&&!i.input&&(i.input=["text","image"])}const m=e?.tier||t.tier;return m&&String(m).trim()&&(i.tier=String(m).trim()),i}function eu(a,e){const t=e&&typeof e.manualTierLadders=="object"&&e.manualTierLadders?e.manualTierLadders:{},o=a&&typeof a.tierFallbackGroups=="object"&&a.tierFallbackGroups?a.tierFallbackGroups:{};return Gd.map(n=>{const r=Array.isArray(t[n.controlPlaneGroup])?t[n.controlPlaneGroup]:null,i=Array.isArray(o[n.controlPlaneGroup])?o[n.controlPlaneGroup]:null,l=(r&&r.length>0?r:i||[]).find(d=>d&&typeof d.model=="string"&&d.model.trim());return{id:n.id,tier:n.tier,controlPlaneGroup:n.controlPlaneGroup,underlyingModel:l?String(l.model).trim():null,underlyingProvider:l&&l.provider?String(l.provider).trim():null,contextWindow:n.contextWindow,maxTokens:n.maxTokens}})}function tu(a,e=Ci){return{id:Fn,name:"NexusMind Local Router",api:"openai-completions",baseUrl:e,authEnvVars:["NEXUSMIND_ROUTER_API_KEY","NEXUSMIND_API_KEY"],models:a.map(t=>({id:t.id,name:t.underlyingModel?`${t.id} (${t.underlyingModel})`:t.id,type:"chat",contextWindow:t.contextWindow,maxTokens:t.maxTokens,tier:t.tier}))}}function au(a){const e=[];for(const t of a.groups)!t.providerId||t.models.length===0||!t.models.some(o=>Ln(o))||e.push({id:t.providerId,name:t.displayName||t.groupName||t.providerId,api:t.api,baseUrl:t.baseUrl,authEnvVars:Array.isArray(t.authEnvVars)&&t.authEnvVars.length>0?[...t.authEnvVars]:Ni(t.groupName,t.providerId),models:t.models.map(o=>({...o}))});return a.includeRouter&&Array.isArray(a.tiers)&&a.tiers.length>0&&e.push(tu(a.tiers,a.routerBaseUrl)),{version:Kd,generatedAt:a.generatedAt||new Date().toISOString(),source:`nexusmind-buzz-plugin@${a.sourceVersion||"dev"}`,providers:e}}function Yp(a,e={}){const t={};for(const o of a.providers||[]){if(!(o!=null&&o.id)||!Array.isArray(o.models)||o.models.length===0)continue;const n=o.models.filter(s=>Ln(s));if(n.length===0)continue;const r=e[o.id]||{},i=r.engine==="anthropic"||o.api==="anthropic-messages"?"anthropic":"openai",l=r.api_key_env||(o.id===Fn?"OPENAI_API_KEY":i==="anthropic"?"ANTHROPIC_API_KEY":"OPENAI_API_KEY"),d=r.base_url||(o.api==="google-generative-ai"?lt:o.baseUrl);t[o.id]={name:o.id,engine:i,display_name:r.display_name||o.name||o.id,description:r.description||`Provedor ${o.name||o.id} via NexusMind`,base_url:d,api_key_env:l,models:n.map(s=>{const c={name:s.id};return typeof s.contextWindow=="number"&&s.contextWindow>0&&(c.context_limit=s.contextWindow),typeof s.maxTokens=="number"&&s.maxTokens>0&&(c.max_tokens=s.maxTokens),c})}}return t}async function Mi(a,e){const t=(e.now?e.now():new Date).toISOString(),o=String(e.gatewayOrigin||vt).replace(/\/+$/,""),n=`${String(e.gatewayOpenAiBaseUrl||`${o}/v1`).replace(/\/+$/,"")}/models`,r=e.localKeys||{},i=e.pricingByModel||{},l=new Set((e.disabledModels||[]).map(v=>String(v||"").trim())),d=e.timeoutMs??14e3,s=[],c={},m=new Map,p=await Promise.all((e.groups||[]).map(async v=>{var f;const{api:x,baseUrl:C}=Hd(v.platformKey,v.id,o),h=Ni(v.groupName,v.id),N=(aa(v.defaultKey)?v.defaultKey.trim():"")||(aa(r[v.id])?r[v.id].trim():"");if(!N){const b=!!v.hasActiveKey,w=b?{code:"missing_local_secret",providerId:v.id,groupName:v.groupName,message:`chave ${v.groupName} sem segredo neste computador`}:{code:"missing_group_key",providerId:v.id,groupName:v.groupName,message:`grupo ${v.groupName} sem chave`};return s.push(w),c[v.id]=[],{providerId:v.id,groupId:v.groupId,groupName:v.groupName,displayName:v.displayName,platform:v.platformKey,api:x,baseUrl:C,authEnvVars:h,rateMultiplier:v.rateMultiplier,status:b?"missing_secret":"missing_key",warning:w,error:null,models:[],rawModelIds:[]}}if(typeof((f=a?.host)==null?void 0:f.request)!="function"){const b={code:"fetch_error",providerId:v.id,groupName:v.groupName,message:`host.request indispon\xEDvel ao consultar ${v.groupName}`};return s.push(b),c[v.id]=[],{providerId:v.id,groupId:v.groupId,groupName:v.groupName,displayName:v.displayName,platform:v.platformKey,api:x,baseUrl:C,authEnvVars:h,rateMultiplier:v.rateMultiplier,status:"error",warning:b,error:b.message,models:[],rawModelIds:[]}}try{const b=await a.host.request({url:n,method:"GET",headers:{Authorization:`Bearer ${N}`,Accept:"application/json","User-Agent":"BuzzDesktop/NexusMindCatalog"},timeoutMs:d});if(b.status<200||b.status>=300){const L={code:"fetch_error",providerId:v.id,groupName:v.groupName,message:`falha HTTP ${b.status} ao consultar modelos de ${v.groupName}`};return s.push(L),c[v.id]=[],{providerId:v.id,groupId:v.groupId,groupName:v.groupName,displayName:v.displayName,platform:v.platformKey,api:x,baseUrl:C,authEnvVars:h,rateMultiplier:v.rateMultiplier,status:"error",warning:L,error:L.message,models:[],rawModelIds:[]}}const w=b.body?JSON.parse(b.body):{},_=Array.isArray(w?.data)?w.data:[],A=new Set,$=[],S=[];for(const L of _){const R=String(L?.id||"").trim();if(!R||A.has(R)||(A.add(R),S.push(R),l.has(R)))continue;const T=i[R]||i[R.toLowerCase()]||null,I=Zd(L,{pricing:T,rateMultiplier:v.rateMultiplier,platform:v.platformKey,providerId:v.id,gatewayOrigin:o,defaultCtx:v.defaultCtx,defaultOut:v.defaultOut});I&&$.push(I);const F=m.get(R);F?F.groups.includes(v.id)||F.groups.push(v.id):m.set(R,{...L,id:R,type:I?.type||"chat",groups:[v.id],primaryGroup:v.id})}return c[v.id]=$.filter(L=>Ln(L)).map(L=>L.id),{providerId:v.id,groupId:v.groupId,groupName:v.groupName,displayName:v.displayName,platform:v.platformKey,api:x,baseUrl:C,authEnvVars:h,rateMultiplier:v.rateMultiplier,status:"ok",warning:null,error:null,models:$,rawModelIds:S}}catch(b){const w=b!=null&&b.message?String(b.message):"erro de rede",_={code:"fetch_error",providerId:v.id,groupName:v.groupName,message:`erro ao consultar ${v.groupName}: ${w}`};return s.push(_),c[v.id]=[],{providerId:v.id,groupId:v.groupId,groupName:v.groupName,displayName:v.displayName,platform:v.platformKey,api:x,baseUrl:C,authEnvVars:h,rateMultiplier:v.rateMultiplier,status:"error",warning:_,error:w,models:[],rawModelIds:[]}}})),u=eu(e.controlPlane,e.routingPolicy),g=au({groups:p,tiers:u,includeRouter:e.includeRouter!==!1,sourceVersion:e.sourceVersion,generatedAt:t}),y=Array.from(m.values()).sort((v,f)=>String(v.id||"").localeCompare(String(f.id||"")));return{generatedAt:t,groups:p,catalog:g,warnings:s,modelsByProvider:c,flatModels:y,tiers:u}}const Ai=null;function ou(a){var e;const t=a.limit!==void 0?a.limit:Ai,o=typeof t=="number"&&t>0?Math.max(1,t):null,n=a.usageByModel||{},r=a.liveProbes||{},i=Ta(),l=a.groups&&Object.keys(a.groups).length>0?a.groups:Lt(),d={};for(const[u,g]of Object.entries(r))(g?.status==="ok"||g?.status==="error")&&(d[u]={status:g.status,latency:g.latency,errorMsg:g.errorMsg});const s=fa({catalogModels:a.catalogModels||[],groups:l,usageByModel:n,usageSampleSize:a.usageSampleSize||0,liveProbes:d,tier:"geral",avoidFree:!i.forceFree,policy:i}),c=new Map,m=new Map;for(const u of s.models||[])u!=null&&u.model&&(c.set(u.model,typeof u.score=="number"?u.score:0),m.set(u.model,typeof u.calls=="number"?u.calls:0));const p={};for(const[u,g]of Object.entries(a.groupModelsMap)){const y=Array.from(new Set((g||[]).filter(Boolean))),v=(e=l[u])==null?void 0:e.defaultModel,f=y.map(x=>{var C;const h=x.toLowerCase(),N=d[x],b=m.get(x)??Number(((C=n[x])==null?void 0:C.calls)||0),w=Xo(x,"tier2_balanced"),_=c.get(x)??w.capability+w.tierMatch,A=h.includes(":free")||h.includes("-free")||h.endsWith("free");let $=_;return v&&x===v&&($+=80),N?.status==="ok"?$+=200:N?.status==="error"&&($-=150),b>0&&($+=Math.min(60,Math.log10(b+1)*20)),A&&!i.forceFree&&($-=40),{mid:x,priority:$,calls:b}});f.sort((x,C)=>C.priority!==x.priority?C.priority-x.priority:C.calls!==x.calls?C.calls-x.calls:x.mid.localeCompare(C.mid)),p[u]=(o?f.slice(0,o):f).map(x=>x.mid)}return p}const Zp=`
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
`,no={openai:(a={})=>a.h("svg",{viewBox:"0 0 24 24",fill:"currentColor",width:18,height:18,...a},a.h("path",{d:"M22.28 12.06a5.53 5.53 0 0 0-.47-2.92 5.58 5.58 0 0 0-3.32-2.88 5.6 5.6 0 0 0-1.63-.24 5.57 5.57 0 0 0-4.04 1.76l-.42.48-1.78-1.03a5.57 5.57 0 0 0-5.74.52 5.57 5.57 0 0 0-2.3 4.88 5.54 5.54 0 0 0 .46 2.92 5.57 5.57 0 0 0 3.32 2.88c.52.16 1.07.24 1.63.24a5.58 5.58 0 0 0 4.04-1.76l.42-.48 1.78 1.03a5.57 5.57 0 0 0 5.74-.52 5.58 5.58 0 0 0 2.3-4.89zM12 13.5a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3z"})),claude:(a={})=>a.h("svg",{viewBox:"0 0 24 24",fill:"currentColor",width:18,height:18,...a},a.h("path",{d:"M13.5 2h-3l-.8 7.2L3.5 6 2 8.6l6.6 3.4L2 15.4 3.5 18l6.2-3.2.8 7.2h3l.8-7.2 6.2 3.2 1.5-2.6-6.6-3.4 6.6-3.4-1.5-2.6-6.2 3.2-.8-7.2z"})),gemini:(a={})=>a.h("svg",{viewBox:"0 0 24 24",fill:"currentColor",width:18,height:18,...a},a.h("path",{d:"M12 2C12 7.52 7.52 12 2 12c5.48 0 10 4.48 10 10 0-5.52 4.48-10 10-10-5.52 0-10-4.48-10-10z"})),grok:(a={})=>a.h("svg",{viewBox:"0 0 24 24",fill:"currentColor",width:18,height:18,...a},a.h("path",{d:"M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"})),generic:(a={})=>a.h("svg",{viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:1.75,strokeLinecap:"round",strokeLinejoin:"round",width:18,height:18,...a},a.h("polygon",{points:"12 2 2 7 12 12 22 7 12 2"}),a.h("polyline",{points:"2 17 12 22 22 17"}),a.h("polyline",{points:"2 12 12 17 22 12"})),dashboard:(a={})=>a.h("svg",{viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:1.75,strokeLinecap:"round",strokeLinejoin:"round",width:16,height:16,...a},a.h("rect",{x:3,y:3,width:7,height:7,rx:1}),a.h("rect",{x:14,y:3,width:7,height:7,rx:1}),a.h("rect",{x:14,y:14,width:7,height:7,rx:1}),a.h("rect",{x:3,y:14,width:7,height:7,rx:1})),sync:(a={})=>a.h("svg",{viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:1.75,strokeLinecap:"round",strokeLinejoin:"round",width:16,height:16,...a},a.h("path",{d:"M21.5 2v6h-6M21.34 15.57a10 10 0 1 1-.57-8.38l5.67-5.67"})),pull:(a={})=>a.h("svg",{viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:1.75,strokeLinecap:"round",strokeLinejoin:"round",width:16,height:16,...a},a.h("path",{d:"M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"}),a.h("polyline",{points:"7 10 12 15 17 10"}),a.h("line",{x1:12,y1:15,x2:12,y2:3})),search:(a={})=>a.h("svg",{viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:1.75,strokeLinecap:"round",strokeLinejoin:"round",width:16,height:16,...a},a.h("circle",{cx:11,cy:11,r:8}),a.h("line",{x1:21,y1:21,x2:16.65,y2:16.65})),check:(a={})=>a.h("svg",{viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:2,strokeLinecap:"round",strokeLinejoin:"round",width:14,height:14,...a},a.h("polyline",{points:"20 6 9 17 4 12"})),cross:(a={})=>a.h("svg",{viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:2,strokeLinecap:"round",strokeLinejoin:"round",width:14,height:14,...a},a.h("line",{x1:18,y1:6,x2:6,y2:18}),a.h("line",{x1:6,y1:6,x2:18,y2:18})),chevronLeft:(a={})=>a.h("svg",{viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:2,strokeLinecap:"round",strokeLinejoin:"round",width:16,height:16,...a},a.h("polyline",{points:"15 18 9 12 15 6"})),chevronRight:(a={})=>a.h("svg",{viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:2,strokeLinecap:"round",strokeLinejoin:"round",width:16,height:16,...a},a.h("polyline",{points:"9 18 15 12 9 6"})),external:(a={})=>a.h("svg",{viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:1.75,strokeLinecap:"round",strokeLinejoin:"round",width:14,height:14,...a},a.h("path",{d:"M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"}),a.h("polyline",{points:"15 3 21 3 21 9"}),a.h("line",{x1:10,y1:14,x2:21,y2:3})),copy:(a={})=>a.h("svg",{viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:1.75,strokeLinecap:"round",strokeLinejoin:"round",width:14,height:14,...a},a.h("rect",{x:9,y:9,width:13,height:13,rx:2,ry:2}),a.h("path",{d:"M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"})),plug:(a={})=>a.h("svg",{viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:1.75,strokeLinecap:"round",strokeLinejoin:"round",width:16,height:16,...a},a.h("path",{d:"M12 2v6m0 8v6M5 9h14M7 9v4a5 5 0 0 0 10 0V9"})),shield:(a={})=>a.h("svg",{viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:1.75,strokeLinecap:"round",strokeLinejoin:"round",width:16,height:16,...a},a.h("path",{d:"M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"})),pulse:(a={})=>a.h("svg",{viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:1.75,strokeLinecap:"round",strokeLinejoin:"round",width:16,height:16,...a},a.h("polyline",{points:"22 12 18 12 15 21 9 3 6 12 2 12"})),wallet:(a={})=>a.h("svg",{viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:1.75,strokeLinecap:"round",strokeLinejoin:"round",width:16,height:16,...a},a.h("rect",{x:2,y:4,width:20,height:16,rx:2}),a.h("line",{x1:2,y1:10,x2:22,y2:10})),sparkles:(a={})=>a.h("svg",{viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:1.75,strokeLinecap:"round",strokeLinejoin:"round",width:14,height:14,...a},a.h("path",{d:"m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275L12 3Z"})),user:(a={})=>a.h("svg",{viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:1.75,strokeLinecap:"round",strokeLinejoin:"round",width:15,height:15,...a},a.h("path",{d:"M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"}),a.h("circle",{cx:12,cy:7,r:4})),filter:(a={})=>a.h("svg",{viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:1.75,strokeLinecap:"round",strokeLinejoin:"round",width:14,height:14,...a},a.h("polygon",{points:"22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"})),power:(a={})=>a.h("svg",{viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:1.75,strokeLinecap:"round",strokeLinejoin:"round",width:14,height:14,...a},a.h("path",{d:"M18.36 6.64a9 9 0 1 1-12.73 0"}),a.h("line",{x1:12,y1:2,x2:12,y2:12}))},em=["react","pages","settingsCards","host","agents","decisions","navigation","notifications","shortcuts","relay"],tm="data:image/svg+xml;base64,"+btoa('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="M5 18V6l14 12V6"/><circle cx="5" cy="6" r="1.5" fill="currentColor" stroke="none"/><circle cx="19" cy="18" r="1.5" fill="currentColor" stroke="none"/></svg>'),Ro={nexusmind_openai:{id:"nexusmind_openai",platformKey:"openai",groupName:"Saldo OpenAI",displayName:"NexusMind OpenAI",defaultKey:"",defaultModel:"gpt-6.1-terra",defaultCtx:131072,defaultOut:8192,accentColor:"#10a37f",logoKey:"openai"},nexusmind_anthropic:{id:"nexusmind_anthropic",platformKey:"anthropic",groupName:"Saldo Claude",displayName:"NexusMind Anthropic",defaultKey:"",defaultModel:"claude-sonnet-4-6",defaultCtx:2e5,defaultOut:8192,accentColor:"#d97706",logoKey:"claude"},nexusmind_antigravity:{id:"nexusmind_antigravity",platformKey:"antigravity",groupName:"Antigravity-Saldo",displayName:"NexusMind Anti-Gravity",defaultKey:"",defaultModel:"gemini-2.5-flash",defaultCtx:1048576,defaultOut:65536,accentColor:"#0284c7",logoKey:"gemini"},nexusmind_grok:{id:"nexusmind_grok",platformKey:"grok",groupName:"Grok",displayName:"NexusMind Grok",defaultKey:"",defaultModel:"grok-4.5",defaultCtx:131072,defaultOut:8192,accentColor:"#a855f7",logoKey:"grok"}},Ii=["~/.pi/agent/auth.json","/Users/heltonfraga/.pi/agent/auth.json","/Users/heltonfraga/.buzz/.pi/auth.json","~/.buzz/.pi/auth.json","/Users/heltonfraga/.buzz/.pi/agent/auth.json","~/.buzz/.pi/agent/auth.json"];let Rt=null;async function ba(a,e){var t,o,n;if(!e)return"";if(typeof((t=a?.host)==null?void 0:t.readFile)=="function")for(const r of Ii)try{const i=await a.host.readFile(r);if(!i)continue;const l=typeof i=="string"?i:new TextDecoder().decode(i),d=JSON.parse(l),s=d?.[e],c=s&&typeof s.key=="string"?s.key:"";if(c)return c}catch{}if(typeof((o=a?.host)==null?void 0:o.spawn)=="function")try{const r=Date.now();if(!Rt||r-Rt.ts>6e4){const d=["import os, json","for p in [os.path.join(os.environ.get('PI_CODING_AGENT_DIR', os.path.expanduser('~/.pi/agent')), 'auth.json'), os.path.expanduser('~/.buzz/.pi/auth.json'), os.path.expanduser('~/.buzz/.pi/agent/auth.json')]:","  if os.path.exists(p):","    try:","      print(open(p, 'r', encoding='utf-8').read())","      break","    except Exception: pass"].join(`
`);let s="";await(await a.host.spawn("python",{args:[d],onStdout:m=>{s+=m}})).exited;const c=s.trim()?JSON.parse(s.trim()):null;c&&typeof c=="object"&&(Rt={ts:r,data:c})}const i=(n=Rt?.data)==null?void 0:n[e],l=i&&typeof i.key=="string"?i.key:"";if(l)return l}catch{}return""}let qo=fr();function nu(){return qo}function Lt(){return vr(qo)}function zi(a){if(!(!Array.isArray(a)||a.length===0)){qo=a;for(const e of a){const t=Ro[e.id];t&&e.defaultKey&&(t.defaultKey=e.defaultKey)}}}async function xa(a){var e,t;const o={};if(typeof((e=a?.host)==null?void 0:e.readFile)=="function")for(const n of Ii)try{const r=await a.host.readFile(n);if(!r)continue;const i=typeof r=="string"?r:new TextDecoder().decode(r),l=JSON.parse(i);if(l&&typeof l=="object")for(const[d,s]of Object.entries(l)){const c=s&&typeof s.key=="string"?s.key:"";c&&!o[d]&&(o[d]=c)}}catch{}if(Object.keys(o).length===0&&typeof((t=a?.host)==null?void 0:t.spawn)=="function")try{if(await ba(a,"nexusmind_openai"),Rt!=null&&Rt.data)for(const[n,r]of Object.entries(Rt.data)){const i=r&&typeof r.key=="string"?r.key:"";i&&!o[n]&&(o[n]=i)}}catch{}return o}async function $i(a){const e=await xa(a).catch(()=>({}));for(const t of Object.values(Ro))try{t.defaultKey=e[t.id]||await ba(a,t.id)}catch{}qo=qo.map(t=>{const o=e[t.id]||t.defaultKey;return o&&o!==t.defaultKey?{...t,defaultKey:o,hasActiveKey:!0,enabled:!0,disabledReason:null}:t})}const ru=new Set(["claude-fable-5-2","claude-haiku-4-5-20251001","claude-haiku-5-5","claude-mythos-5-2","claude-opus-4-5-20251101","claude-opus-5","claude-sonnet-4-5-20250929","claude-sonnet-5"]),iu=new Set(["claude-opus-4-5-thinking","claude-opus-4-6-thinking","claude-opus-5-5-high","claude-opus-5-5-low","claude-opus-5-5-medium","claude-sonnet-4-5-thinking","claude-sonnet-5-5-high","claude-sonnet-5-5-low","claude-sonnet-5-5-medium"]);function na(a,e){if(!a)return[];if(Array.isArray(a.groups)&&a.groups.length>0)return a.groups;const t=typeof a=="string"?a:a.id||"",o=t.toLowerCase();if(!o)return[];const n=e||Lt(),r=[];if(o.includes("grok")&&r.push("nexusmind_grok"),o.includes("gemini")){const i=Object.values(n).find(l=>l?.platformKey==="gemini"||l?.id==="nexusmind_gemini");i&&!r.includes(i.id)&&r.push(i.id),r.includes("nexusmind_antigravity")||r.push("nexusmind_antigravity")}return(o.includes("antigravity")||o.includes("tab_flash")||o.includes("gpt-oss")||o.includes("imagen"))&&(r.includes("nexusmind_antigravity")||r.push("nexusmind_antigravity")),o.includes("claude")&&(iu.has(t)||o.includes("thinking")||o.includes("-high")||o.includes("-low")||o.includes("-medium")?r.includes("nexusmind_antigravity")||r.push("nexusmind_antigravity"):ru.has(t)||o.includes("2025")||o.includes("mythos")?r.includes("nexusmind_anthropic")||r.push("nexusmind_anthropic"):(r.includes("nexusmind_anthropic")||r.push("nexusmind_anthropic"),r.includes("nexusmind_antigravity")||r.push("nexusmind_antigravity"))),(o.includes("mistral")||o.includes("stepfun")||o.includes("nvidia")||o.includes("gemma")||o.includes("nemotron")||o.includes("glimmer")||o.includes("poolside")||o.includes("luna")||o.includes("gpt-6")||o.includes("ising")||o.includes("riva")||o.includes("muse")||o.includes("laguna"))&&(r.includes("nexusmind_openai")||r.push("nexusmind_openai")),r.length===0&&r.push("nexusmind_openai"),r}const am=[{id:"default",label:"Endpoints da API",tag:"Padr\xE3o",tagColor:"#10b981",url:"https://api.nexusmind.digital",desc:"Host raiz do gateway e healthcheck"},{id:"anthropic",label:"Anthropic API",tag:"Messages",tagColor:"#d97706",url:"https://api.nexusmind.digital",desc:"Endpoint nativo Anthropic Claude (/v1/messages)"},{id:"openai",label:"OpenAI-compatible API",tag:"v1",tagColor:"#3b82f6",url:"https://api.nexusmind.digital/v1",desc:"OpenAI, Codex, Grok, NIM (/v1/chat/completions)"},{id:"responses",label:"Responses API",tag:"Streaming",tagColor:"#8b5cf6",url:"https://api.nexusmind.digital/responses",desc:"OpenAI Responses API e WebSockets"},{id:"gemini",label:"Gemini Native API",tag:"v1beta",tagColor:"var(--accent-9)",url:ja,desc:"Google GenAI SDK nativo (/v1beta/models)"},{id:"antigravity",label:"Antigravity Bridge",tag:"Conting\xEAncia",tagColor:"#f59e0b",url:"https://api.nexusmind.digital/antigravity",desc:"Bridge Vertex AI de alta performance para Claude e Gemini"}];function om(a){var e,t,o;const n=a.react,r=n.createElement;$i(a);function i({isSettingsCard:y=!1}){const[v,f]=n.useState(()=>{try{return localStorage.removeItem("nexusmind_mcp_token"),localStorage.getItem("nexusmind_connected")==="false"?"":"connected"}catch{return"connected"}}),[x,C]=n.useState(()=>{try{return localStorage.getItem("nexusmind_connected")!=="false"}catch{return!0}}),[h,N]=n.useState(()=>Hn("/user/profile","user_profile")),[b,w]=n.useState(()=>Hn("/usage/dashboard/stats","dashboard_stats")),[_,A]=n.useState(null),$=h.data;b.data;const[S,L]=n.useState(!1),[R,T]=n.useState(""),[I,F]=n.useState(""),[k,B]=n.useState(()=>{try{const W=localStorage.getItem("nexusmind_cached_models");return W?JSON.parse(W):[]}catch{return[]}}),[E,Q]=n.useState(()=>{try{const W=localStorage.getItem("nexusmind_disabled_models");return W?JSON.parse(W):[]}catch{return[]}}),[M,P]=n.useState({}),[H,ne]=n.useState({}),[U,q]=n.useState(Pl),[ie,D]=n.useState(null),Y=n.useMemo(()=>vn(a),[a]),te=n.useMemo(()=>Kl(),[]),[de,_e]=n.useState(!1),[j,le]=n.useState(()=>sa()),[oe,ee]=n.useState(()=>xn()),[ue,ke]=n.useState(()=>Xt()),[xe,Fe]=n.useState(()=>qa()),[We,Pe]=n.useState(()=>Fo()),[G,fe]=n.useState({}),[Te,Ye]=n.useState(0),[Ue,O]=n.useState({});n.useRef(new Set);const ge=n.useMemo(()=>pd(a),[]),ve=n.useMemo(()=>ld(a),[]),[he,Ge]=n.useState(()=>({status:"empty",data:nu(),fetched_at:null,source:"none",route:"/groups/available"})),[be,Ee]=n.useState(()=>kr()),[Ze,Ve]=n.useState({}),[X,K]=n.useState(null),[ce,Ce]=n.useState(null),me=n.useMemo(()=>Ks(a,{getToken:()=>ta(a),getLocalKeys:()=>xa(a).catch(()=>({})),fetchAccountKeys:async()=>{var W,Z,re;const se=await ta(a).catch(()=>null);if(!se)return[];if(!zt(se)){const De=await Gt(a,{getToken:()=>se,userAgent:"BuzzDesktop/2.3"}).listApiKeys({page:1,page_size:100}).catch(()=>null);if((W=De?.data)!=null&&W.items&&De.data.items.length>0)return De.data.items}const we=await $t(a,{getToken:()=>se,sessionManager:Ut(a),userAgent:"BuzzDesktop/2.3"}).listApiKeys({page:1,page_size:100},{bypassCache:!0}).catch(()=>null);if((Z=we?.data)!=null&&Z.items&&we.data.items.length>0)return we.data.items;const Ne=await Gt(a,{getToken:()=>se,userAgent:"BuzzDesktop/2.3"}).listApiKeys({page:1,page_size:100}).catch(()=>null);return((re=Ne?.data)==null?void 0:re.items)||[]},saveLocalKeys:async W=>{await So(a,W),Rt=null}}),[]);n.useEffect(()=>{const W=me.subscribe(Z=>{Z.snapshot&&(Ee(Z.snapshot),Z.snapshot.groups.length>0&&xa(a).catch(()=>({})).then(re=>{const se=Mo(Z.snapshot.groups,re);zi(se),Ge({status:"live",data:se,fetched_at:Z.snapshot.synced_at,source:Z.snapshot.source==="cache"?"cache":"mcp",route:"user_get_model_catalog"})})),Z.banner&&Ie({type:"success",text:Z.banner})});return x?me.startAutoRefresh():me.stopAutoRefresh(),()=>{W(),me.stopAutoRefresh()}},[me,x]);const $e=async(W,Z)=>{const re=String(Z??Ze[W]??"").trim();if(!re){Ie({type:"error",text:"Informe a chave de API do grupo antes de salvar."});return}K(W);try{a.host&&a.host.spawn&&(await So(a,{[W]:re}),Rt=null),Ve(we=>{const Ne={...we};return delete Ne[W],Ne});const se=await me.notifyKeyChanged();se.banner?Ie({type:"success",text:se.banner}):Ie({type:"success",text:"Chave salva localmente e cat\xE1logo atualizado."})}catch(se){Ie({type:"error",text:`Erro ao salvar chave local: ${se?.message||"falha desconhecida"}`})}finally{K(null)}},ot=async W=>{Ce(W.provider_id);try{const Z=await ta(a).catch(()=>null);if(!Z){Ie({type:"error",text:"Conecte sua conta NexusMind antes de criar uma chave."});return}const re=Gt(a,{getToken:()=>Z,userAgent:"BuzzDesktop/2.3"}),se=await Ls({apiClient:re,group:{id:W.id,provider_id:W.provider_id,name:W.name},saveLocalKeys:async Ne=>{await So(a,Ne),Rt=null}});if(!se.ok){Ie({type:"error",text:se.error||`Falha ao criar chave para ${W.name}.`});return}const we=await me.notifyKeyChanged();Ie({type:"success",text:we.banner||`Chave criada para ${W.name} e salva localmente com seguran\xE7a (0600).`})}catch(Z){Ie({type:"error",text:`Erro ao criar chave para ${W.name}: ${Z?.message||"falha desconhecida"}`})}finally{Ce(null)}},je=n.useMemo(()=>Array.isArray(he.data)&&he.data.length>0?he.data:fr(),[he.data]),Me=n.useMemo(()=>vr(je),[je]),pt=n.useMemo(()=>je.some(W=>W.isOfflineFallback),[je]),He=n.useMemo(()=>bl(a,Me),[Me]),qt=n.useMemo(()=>nd(a),[]),Bt=n.useMemo(()=>Sl(a,Me),[Me]),ka=n.useMemo(()=>ad(a,Me),[Me]),Ot=n.useMemo(()=>Wl(n),[]),ra=n.useMemo(()=>id(a),[]),ia=n.useMemo(()=>jd(a),[]),dt=n.useMemo(()=>Td(a),[]);n.useEffect(()=>{x&&Ko(a).then(W=>{if(W&&typeof W=="object"){const Z=Object.keys(W.open_circuits||{}).length+Object.keys(W.open_provider_circuits||{}).length;D({ok:!!W.online,status:W.online?"online":"offline",openCircuits:Z})}}).catch(()=>{})},[x]),n.useEffect(()=>{ga(a).then(W=>{fe(W.byModel),Ye(W.sampleSize)}).catch(()=>{})},[k.length]),n.useEffect(()=>{if(!x||U!=="agents")return;let W=!1;return(async()=>{const Z=v&&v!=="connected"?v:await ta(a).catch(()=>null)||"";if(!Z||W)return;const re=await kl(a,{token:Z});!W&&re&&typeof re=="object"&&O(re)})().catch(()=>{}),()=>{W=!0}},[x,v,U]);const tt=n.useMemo(()=>fa({catalogModels:k,groups:Me,usageByModel:G,usageSampleSize:Te,liveProbes:M,disabledModels:E,tier:"geral",policy:Ta(),vipPolicy:j,qualityBench:xe,quarantines:ue,catalogSnapshot:be}),[k,Me,G,Te,M,E,j,xe,ue,be]),mt=W=>{le(W),mo(a,W,E)};n.useEffect(()=>{mo(a,j,E)},[E]);const Pa=(W,Z)=>{const re=Go(j,W,Z);if(mt(re),Z!=="blocked"&&E.includes(W)){const se=E.filter(we=>we!==W);Q(se);try{localStorage.setItem("nexusmind_disabled_models",JSON.stringify(se))}catch{}}Ie({type:"info",text:Z==="vip"?`${W} travado como VIP (exclusivo Iris e Conselho).`:Z==="blocked"?`${W} bloqueado para roteamento autom\xE1tico.`:`${W} liberado no pool Auto dos agentes.`})},It=()=>{const W=Kn(j,k);mt(W),Ie({type:"success",text:"Escudo VIP aplicado: Anthropic + GPT-6.1 Terra + frontier reservados para Iris e Conselho."})},Ua=W=>{const Z=Vo(j,W);mt(Z)},wa=async(W,Z,re="manual")=>{const se=await Lo(a,Me,{agentKeyOrName:W,errorText:Z,trigger:re,rankingSnapshot:tt,vipPolicy:j,qualityBench:xe,disabledModels:E,wakeAfter:oe.wakeOnFailover,notify:oe.notifyOnFailover});ke(Xt()),Pe(Fo()),Ie({type:se.applied?"success":"error",text:se.applied?`Failover: ${se.agentName} (${se.fromModel||"anterior"} \u2192 ${se.toModel})`:se.note||`N\xE3o foi poss\xEDvel trocar ${se.agentName}.`})};n.useEffect(()=>{const W=Z=>{const re=Z?.detail;ke(Xt()),Pe(Fo()),re!=null&&re.applied&&re!=null&&re.agentName&&Ie({type:"success",text:`Autopiloto: ${re.agentName} (${re.fromModel||"anterior"} \u2192 ${re.toModel})`})};try{typeof window<"u"&&window.addEventListener&&window.addEventListener("nexusmind.failover.completed",W)}catch{}return()=>{try{typeof window<"u"&&window.removeEventListener&&window.removeEventListener("nexusmind.failover.completed",W)}catch{}}},[]);const _a=n.useMemo(()=>{var W,Z;try{const re=((Z=(W=a?.agents)==null?void 0:W.snapshot)==null?void 0:Z.call(W))||{},se=new Set;for(const we of[re.agents,re.running])if(Array.isArray(we))for(const Ne of we)Ne!=null&&Ne.key&&se.add(String(Ne.key));return se.size}catch{return 0}},[U,k.length]),[V,Le]=n.useState("all"),[Oe,Qe]=n.useState("all"),[z,ae]=n.useState(!1),[J,ye]=n.useState(!1),[ze,Ae]=n.useState(""),[Xe,jt]=n.useState(15),[Sa,En]=n.useState(1),[ro,Bo]=n.useState(!1),[gt,io]=n.useState(!1),[Ti,so]=n.useState([]),[nm,rm]=n.useState({}),[im,sm]=n.useState(null),[lo,Ie]=n.useState(null),[lm,su]=n.useState(()=>{try{return localStorage.getItem("nexusmind_last_sync_time")||""}catch{return""}}),[dm,um]=n.useState(null),jo=async W=>{var Z,re,se,we;let Ne=W.trim();if(!Ne||Ne==="connected")return;const De=Ut(a),nt=await xa(a).catch(()=>({})),bt=async Se=>{if(zt(Se)){const _t=$t(a,{getToken:async()=>await De.getAccessToken()||Se,sessionManager:De,userAgent:"BuzzDesktop/2.3"}),[Et,Ca,Be]=await Promise.all([_t.getProfile(),_t.getDashboard(),hr(a,{getToken:async()=>await De.getAccessToken()||Se,localKeys:nt,preferMcp:!0})]);return{profRes:Et,dashRes:Ca,groupsRes:Be}}const et=Gt(a,{getToken:()=>Se,userAgent:"BuzzDesktop/2.3"}),[Re,qe,rt]=await Promise.all([et.getUserProfile(),et.getDashboardStats(),hr(a,{getToken:()=>Se,localKeys:nt})]);return{profRes:Re,dashRes:qe,groupsRes:rt}};try{let{profRes:Se,dashRes:et,groupsRes:Re}=await bt(Ne);if(zt(Ne)){const qe=await De.getAccessToken().catch(()=>null);qe&&qe!==Ne&&f(qe)}else if(((Z=Se.error)==null?void 0:Z.http_status)===401||((re=et.error)==null?void 0:re.http_status)===401||((se=Re.error)==null?void 0:se.http_status)===401){const qe=await u(!0).catch(()=>null);if(qe&&qe!==Ne){Ne=qe,f(qe);const rt=await bt(Ne);Se=rt.profRes,et=rt.dashRes,Re=rt.groupsRes}}if(N(Se),w(et),Ge(Re),Array.isArray(Re.data)&&Re.data.length>0&&zi(Re.data),Se.status==="live"&&Se.data){const qe={...typeof Se.data.id=="number"?{id:Se.data.id}:{},...Se.data.username?{username:Se.data.username}:{},...Se.data.email?{email:Se.data.email}:{}};(qe.username||qe.email||qe.id!==void 0)&&(A(rt=>({...rt||{},...qe})),De.saveAccountIdentity(Se.data).catch(()=>{}))}if(De.getState().expired&&Ie({type:"error",text:ua}),et.status==="live"&&et.data)try{(we=a.host)!=null&&we.writeFile&&a.host.writeFile("~/.buzz/.scratch/nm_dashboard_live.json",JSON.stringify({fetched_at:et.fetched_at||new Date().toISOString(),...et.data},null,2))}catch{}}catch(Se){const et=Se!=null&&Se.message?String(Se.message):"falha inesperada ao consultar telemetria";N(Re=>Re.data&&Re.fetched_at?{...Re,status:"stale",error:{http_status:null,message:et}}:{status:"error",data:null,fetched_at:null,source:"none",route:"/user/profile",error:{http_status:null,message:et}}),w(Re=>Re.data&&Re.fetched_at?{...Re,status:"stale",error:{http_status:null,message:et}}:{status:"error",data:null,fetched_at:null,source:"none",route:"/usage/dashboard/stats",error:{http_status:null,message:et}})}};n.useEffect(()=>{if(!x)return;k.length===0&&Pn();const W=Ut(a);let Z=!1;return(async()=>{const re=await W.getSavedAccount().catch(()=>null);!Z&&re&&A(re);const se=await W.getAccessTokenResult().catch(()=>null);if(Z)return;if(se!=null&&se.account&&A(se.account),se!=null&&se.expired){Ie({type:"error",text:ua});return}const we=se?.token||(v&&v!=="connected"?v:null);we&&(f(we),jo(we))})().catch(()=>{}),()=>{Z=!0}},[x]);const lu=async()=>{L(!0),Ie({type:"info",text:"Iniciando processo de autoriza\xE7\xE3o PKCE seguro..."});try{a.host&&a.host.spawn&&(await a.host.spawn("python",{args:[`
import os, sys, subprocess
script_path = os.path.expanduser("~/.buzz/REPOS/nexusmind-buzz-plugin/scripts/mcp_auth.py")
subprocess.run([sys.executable, script_path])
`],onStdout:W=>{const Z=W.split(`
`);for(const re of Z)if(re.trim())try{const se=JSON.parse(re.trim());se.type==="auth_url_ready"&&se.auth_url?(T(se.auth_url),Ie({type:"info",text:"Navegador aberto! Complete o login no NexusMind para conectar."})):se.type==="authorized"&&se.token&&(f(se.token),Ut(a).syncAuthorizedSession({access_token:se.token,source:"oauth_pkce"}),localStorage.setItem("nexusmind_connected","true"),C(!0),L(!1),Ie({type:"success",text:"Autentica\xE7\xE3o NexusMind conclu\xEDda com sucesso! Cockpit conectado."}),jo(se.token),me.notifyKeyChanged())}catch{}}})).exited.then(async W=>{if(L(!1),W===0)try{const Z=Ut(a);Z.reset();const re=await Z.getAccessTokenResult();if(re.account&&A(re.account),re.token){f(re.token);try{localStorage.removeItem("nexusmind_mcp_token")}catch{}localStorage.setItem("nexusmind_connected","true"),C(!0),jo(re.token),me.notifyKeyChanged()}}catch{}})}catch(W){L(!1),Ie({type:"error",text:`Falha ao iniciar autentica\xE7\xE3o: ${W.message}`})}},du=async()=>{const W=R||"https://nexusmind.digital/oauth/mcp/authorize";if(/^https?:\/\//i.test(W))try{a.host&&a.host.spawn&&await a.host.spawn("open",{args:[W]})}catch{window.open(W,"_blank")}},uu=async()=>{const W=R||"https://nexusmind.digital/oauth/mcp/authorize";try{await navigator.clipboard.writeText(W),Ie({type:"success",text:"Link copiado para a \xE1rea de transfer\xEAncia!"})}catch{Ie({type:"info",text:`Copie manualmente: ${W}`})}},cu=async()=>{const W=I.trim();if(!W){Ie({type:"error",text:"Por favor, insira sua API Key ou Token NexusMind."});return}f(W),await Ut(a).syncAuthorizedSession({access_token:W,source:"manual_key"}),localStorage.setItem("nexusmind_connected","true"),C(!0),jo(W),me.notifyKeyChanged(),Ie({type:"success",text:"Chave vinculada com sucesso e salva em sess\xE3o privada (0600)! Cockpit conectado."}),k.length===0&&Pn()},pu=()=>{ys(a),f(""),A(null),C(!1);try{localStorage.setItem("nexusmind_connected","false"),localStorage.removeItem("nexusmind_mcp_token")}catch{}Ie({type:"info",text:"Desconectado do NexusMind Gateway."})},Pn=async()=>{Bo(!0);const W={...await xa(a).catch(()=>({}))};for(const Z of je)if(!aa(W[Z.id])){const re=Z.defaultKey||await ba(a,Z.id);aa(re)&&(W[Z.id]=re)}Ie({type:"info",text:`Consultando cat\xE1logo real (/v1/models) em ${je.length} grupo(s) da conta...`});try{const Z=await Mi(a,{groups:je,localKeys:W,disabledModels:[],includeRouter:!0});so(Z.warnings);const re=Z.groups.filter(we=>we.status==="ok"),se=Z.warnings.length>0?` Avisos: ${Z.warnings.map(we=>we.message).join("; ")}.`:"";if(Z.flatModels.length>0)B(Z.flatModels),localStorage.setItem("nexusmind_cached_models",JSON.stringify(Z.flatModels)),Ie({type:Z.warnings.length>0?"info":"success",text:`${Z.flatModels.length} modelos recuperados de ${re.length}/${je.length} grupo(s) da conta.${se}`});else throw new Error(Z.warnings.length>0?Z.warnings.map(we=>we.message).join("; "):"Nenhum modelo foi retornado pelos provedores ativos.")}catch(Z){Ie({type:"error",text:`Erro ao buscar modelos do NexusMind: ${Z.message}`})}finally{Bo(!1)}},Fi=W=>{var Z,re;if(V!=="all"&&V in Me&&W.includes(V))return V;const se=W.find(Ne=>{var De;return(De=Me[Ne])==null?void 0:De.enabled});return se||W.find(Ne=>Ne in Me)||((Z=je.find(Ne=>Ne.enabled))==null?void 0:Z.id)||((re=je[0])==null?void 0:re.id)||"nexusmind_openai"},Un=async W=>{var Z;if(tn(W)){P(qe=>({...qe,[W]:{status:"testing"}}));const Re=await Ui(a,W);Re.ok?P(qe=>({...qe,[W]:{status:"ok",latency:Re.latencyMs}})):P(qe=>({...qe,[W]:{status:"error",errorMsg:Re.error||`HTTP ${Re.status||"ERR"}`,latency:Re.latencyMs}}));return}const re=k.find(Re=>Re.id===W),se=na(re||W,Me),we=Fi(se),Ne=Me[we],De=Ne?.defaultKey||await ba(a,we),nt=Ne?.platformKey==="anthropic"||we==="nexusmind_anthropic",bt=nt?`${vt}/v1/messages`:`${lt}/chat/completions`,Se=nt?{"x-api-key":De,Authorization:`Bearer ${De}`,"anthropic-version":"2023-06-01","Content-Type":"application/json","User-Agent":"BuzzDesktop/2.3"}:{Authorization:`Bearer ${De}`,"Content-Type":"application/json","User-Agent":"BuzzDesktop/2.3"};P(Re=>({...Re,[W]:{status:"testing"}}));const et=Date.now();try{const Re=await a.host.request({url:bt,method:"POST",headers:Se,body:JSON.stringify({model:W,messages:[{role:"user",content:"oi"}],max_tokens:nt?16:5}),timeoutMs:14e3}),qe=Date.now()-et;if(Re.status===200)P(rt=>({...rt,[W]:{status:"ok",latency:qe}}));else{let rt=`Status ${Re.status}`;try{const _t=JSON.parse(Re.body),Et=((Z=_t.error)==null?void 0:Z.message)||_t.message;Et&&(rt=`HTTP ${Re.status}: ${Et}`)}catch{}P(_t=>({..._t,[W]:{status:"error",errorMsg:rt,latency:qe}}))}}catch(Re){const qe=Date.now()-et;P(rt=>({...rt,[W]:{status:"error",errorMsg:Re.message,latency:qe}}))}},Li=async W=>{const Z=k.find(Ne=>Ne.id===W),re=na(Z||W,Me),se=Fi(re);ne(Ne=>({...Ne,[W]:{status:"testing"}}));const we=await zu(a,W,se);if(we.ok&&we.evalApproved){ne(De=>({...De,[W]:{status:"approved",score:we.evalScore,latencyMs:we.latencyMs,qualifiedTiers:we.qualifiedTiers,error:null}})),P(De=>({...De,[W]:{status:"ok",latency:we.latencyMs??void 0}}));const Ne=we.qualifiedTiers.length>0?` Entrou nos Tiers: ${we.qualifiedTiers.join(", ")}.`:" Aprovado no cat\xE1logo de Tiers (pronto para uso no Roteador Local).";Ie({type:"success",text:`${W} qualificado com ${we.evalScore} pts (${we.latencyMs??"-"}ms).${Ne}`})}else{const Ne=we.error||(we.online?we.toolCallOk?`score ${we.evalScore} < 70`:"falhou em tool-calling/schema":"offline");ne(De=>({...De,[W]:{status:"rejected",score:we.evalScore,latencyMs:we.latencyMs,qualifiedTiers:[],error:Ne}})),we.online||P(De=>({...De,[W]:{status:"error",errorMsg:Ne,latency:we.latencyMs??void 0}})),Ie({type:"error",text:`${W} n\xE3o qualificado para Tier: ${Ne}.`})}},mu=async W=>{const Z=Array.isArray(W)?W.filter(re=>re&&!E.includes(re)):Oi.filter(re=>!E.includes(re.id)).map(re=>re.id);if(Z.length!==0){Ie({type:"info",text:`Rodando teste de qualifica\xE7\xE3o de Tier (Tool-Calling + Schema) em ${Z.length} modelo(s) vis\xEDveis...`});for(const re of Z)await Li(re);Ie({type:"success",text:`Qualifica\xE7\xE3o conclu\xEDda para os ${Z.length} modelos vis\xEDveis. Escadas de Tier atualizadas.`})}},gu=async W=>{const Z=Array.isArray(W)?W.filter(re=>re&&!E.includes(re)):Oi.filter(re=>!E.includes(re.id)).map(re=>re.id);if(Z.length!==0){Ie({type:"info",text:`Executando healthcheck em lote para ${Z.length} modelos vis\xEDveis...`});for(const re of Z)await Un(re);Ie({type:"success",text:"Healthcheck conclu\xEDdo para os modelos vis\xEDveis."})}},fu=()=>{const W=Object.entries(M).filter(([re,se])=>se.status==="error").map(([re])=>re);if(W.length===0){Ie({type:"info",text:"Nenhum modelo com erro identificado nos testes recentes."});return}const Z=Array.from(new Set([...E,...W]));Q(Z),localStorage.setItem("nexusmind_disabled_models",JSON.stringify(Z)),Ie({type:"success",text:`${W.length} modelo(s) indispon\xEDvel(is) foram desativados do cat\xE1logo local.`})},vu=W=>{let Z;E.includes(W)?Z=E.filter(re=>re!==W):Z=[...E,W],Q(Z),localStorage.setItem("nexusmind_disabled_models",JSON.stringify(Z))},hu=W=>{const Z=new Set(Array.isArray(W)?W.filter(Boolean):uo.map(se=>se.id));if(Z.size===0)return;const re=E.filter(se=>!Z.has(se));Q(re),localStorage.setItem("nexusmind_disabled_models",JSON.stringify(re)),Ie({type:"success",text:`${Z.size} modelo(s) filtrado(s) ativados em massa.`})},yu=W=>{const Z=(Array.isArray(W)?W:uo.map(se=>se.id)).filter(Boolean);if(Z.length===0)return;const re=Array.from(new Set([...E,...Z]));Q(re),localStorage.setItem("nexusmind_disabled_models",JSON.stringify(re)),Ie({type:"info",text:`${Z.length} modelo(s) filtrado(s) desativados em massa.`})},bu=()=>{const W=k.map(re=>re.id).filter(re=>{const se=String(re||"").toLowerCase();return se.includes(":free")||se.includes("-free")||se.endsWith("free")});if(W.length===0)return;const Z=Array.from(new Set([...E,...W]));Q(Z),localStorage.setItem("nexusmind_disabled_models",JSON.stringify(Z)),Ie({type:"info",text:`${W.length} modelo(s) :free desativados em massa.`})},Dn=async()=>{var W,Z,re;io(!0),Ie({type:"info",text:"Sincronizando cat\xE1logo completo por grupo (/v1/models) com Pi e Goose..."});try{const se=await me.sync({force:!0,reason:"manual"});if(se.snapshot&&se.status!=="error"){Ee(se.snapshot),se.banner?Ie({type:"success",text:se.banner}):se.unchanged?Ie({type:"info",text:"Cat\xE1logo j\xE1 est\xE1 sincronizado (sem mudan\xE7as no hash)."}):Ie({type:"success",text:"Cat\xE1logo sincronizado com Goose e Pi."}),io(!1);return}const we=await xa(a).catch(()=>({})),Ne=Object.values($s(je)),De={};for(const Je of je){const xt=Je.defaultKey||we[Je.id]||await ba(a,Je.id);De[Je.id]=aa(xt)?xt:""}const nt=await Mi(a,{groups:je,localKeys:De,disabledModels:E,includeRouter:!0});if(so(nt.warnings),nt.flatModels.length>0){B(nt.flatModels);try{localStorage.setItem("nexusmind_cached_models",JSON.stringify(nt.flatModels))}catch{}}const bt={};for(const Je of Ne){const xt=(nt.modelsByProvider[Je.id]||[]).filter(co=>co&&!E.includes(co)&&!ft(co));bt[Je.id]=xt}De.nexusmind_openai&&!Ne.some(Je=>Je.id==="nexusmind_responses")&&(Ne.push({id:"nexusmind_responses",groupName:"NexusMind Responses",engine:"openai",api_key_env:"OPENAI_API_KEY",base_url:lt,display_name:"NexusMind Responses",description:"OpenAI Responses API via NexusMind",default_ctx:131072,default_out:8192,default_model:((W=bt.nexusmind_openai)==null?void 0:W[0])||"gpt-5",pi_api:"openai-responses",pi_baseUrl:lt,platform:"responses",rate_multiplier:1,enabled:!0}),De.nexusmind_responses=De.nexusmind_openai,bt.nexusmind_responses=[...bt.nexusmind_openai||[]]);let Se={byModel:{},sampleSize:0};try{Se=await ga(a)}catch{}const et=ou({groupModelsMap:bt,groups:Me,catalogModels:nt.flatModels.length>0?nt.flatModels:k,usageByModel:Se.byModel,usageSampleSize:Se.sampleSize,liveProbes:M,limit:Ai}),Re={effectiveKeys:De,providers:Ne,groupModels:bt,gooseModels:et,catalog:nt.catalog,includeRouter:!0},qe=`
import os, sys, json
payload = json.loads(${JSON.stringify(JSON.stringify(Re))})
scripts_dir = os.path.expanduser("~/.buzz/REPOS/nexusmind-buzz-plugin/scripts")
if os.path.isdir(scripts_dir) and scripts_dir not in sys.path:
    sys.path.insert(0, scripts_dir)
import sync_providers
res = sync_providers.sync_from_payload(payload, update_keychain=True)
print("SYNC_SUCCESS", json.dumps(res))
`;let rt=null;if(a.host&&a.host.spawn){let Je="";await(await a.host.spawn("python",{args:[qe],onStdout:co=>{Je+=co}})).exited;const xt=Je.lastIndexOf("SYNC_SUCCESS ");if(xt!==-1)try{rt=JSON.parse(Je.slice(xt+13).trim())}catch{}await Pi(a).catch(()=>{})}const _t=new Date().toLocaleTimeString("pt-BR",{hour:"2-digit",minute:"2-digit",second:"2-digit"});su(_t),localStorage.setItem("nexusmind_last_sync_time",_t);const Et=Object.values(bt).reduce((Je,xt)=>Je+xt.length,0),Ca=Object.values(et).reduce((Je,xt)=>Je+xt.length,0),Be=[...nt.warnings];if(Array.isArray(rt?.warnings))for(const Je of rt.warnings)Je!=null&&Je.message&&!Be.some(xt=>xt.providerId===Je.provider_id&&xt.code===Je.code)&&Be.push({code:Je.code,providerId:Je.provider_id,groupName:Je.group_name,message:Je.message});so(Be);const Kt=Be.length>0?` Avisos: ${Be.map(Je=>Je.message).join("; ")}.`:"";Ie({type:Be.length>0?"info":"success",text:`Sincroniza\xE7\xE3o conclu\xEDda (${Ne.length} provedores)! Pi: ${Et} modelos em packages/nexusmind/catalog.json. Goose: ${Ca} modelos.${Kt}`});try{(re=(Z=a?.notifications)==null?void 0:Z.notify)==null||re.call(Z,{title:"NexusMind Gateway",body:`Sincronizado: Pi ${Et} modelos, Goose ${Ca} modelos.${Kt}`})}catch{}}catch(se){Ie({type:"error",text:`Erro ao sincronizar com Buzz: ${se.message}`})}finally{io(!1)}};n.useMemo(()=>{const W={all:k.length};for(const Z of je)W[Z.id]=0;for(const Z of k){const re=na(Z,Me);for(const se of re)W[se]=(W[se]??0)+1}return W},[k,je,Me]),n.useMemo(()=>{const W=k.filter(Ne=>!(V!=="all"&&!na(Ne).includes(V)));let Z=0,re=0,se=0,we=0;for(const Ne of W){const De=Ne.id||"";E.includes(De)?re++:Z++;const nt=M[De];nt?.status==="ok"?se++:nt?.status==="error"&&we++}return{all:W.length,active:Z,disabled:re,online:se,error:we}},[k,V,E,M]);const uo=n.useMemo(()=>k.filter(W=>{var Z;const re=W.id||"",se=re.toLowerCase();if(V!=="all"&&!na(W).includes(V))return!1;const we=E.includes(re),Ne=(Z=M[re])==null?void 0:Z.status;return!(Oe==="active"&&we||Oe==="disabled"&&!we||Oe==="online"&&Ne!=="ok"||Oe==="error"&&Ne!=="error"||z&&!se.includes(":free")&&!se.includes("free")||J&&!se.includes("reasoning")&&!se.includes("think")&&!se.includes("r1")&&!se.includes("luna")||ze.trim()&&!se.includes(ze.trim().toLowerCase()))}),[k,V,Oe,E,M,z,J,ze]),Rn=Xe===0?1:Math.max(1,Math.ceil(uo.length/(Xe||15)));n.useEffect(()=>{Sa>Rn&&En(Rn)},[Rn,Sa]);const Oi=Xe===0?uo:uo.slice((Sa-1)*Xe,Sa*Xe);if(y){const W=()=>{var Z,re;try{if((Z=a.navigation)!=null&&Z.open){a.navigation.open({version:1,kind:"page",pluginId:"digital.nexusmind.buzz",pageId:"nexusmind"});return}if((re=a.navigation)!=null&&re.navigate){a.navigation.navigate("nexusmind");return}}catch{}window.location.hash="#/nexusmind"};return r("div",{"data-nexusmind-root":"true",className:"nm-card-pad",style:{display:"flex",flexDirection:"column",gap:"12px"}},r("style",{"data-nexusmind-theme":"true"},Si),r("div",{style:{display:"flex",alignItems:"center",justifyContent:"space-between",gap:"10px",flexWrap:"wrap"}},r("div",{style:{display:"flex",alignItems:"center",gap:"10px"}},r("div",{className:"nm-brand-icon",style:{width:"32px",height:"32px"}},no.dashboard({h:r,width:16,height:16})),r("div",null,r("div",{style:{display:"flex",alignItems:"center",gap:"6px"}},r("span",{style:{fontWeight:"600",fontSize:"13px",color:"var(--nm-fg)"}},"NexusMind Gateway"),r("span",{className:"nm-pill","data-tone":"accent",style:{fontSize:"10px"}},"v2.8")),r("div",{className:"nm-num",style:{fontSize:"11px",color:"var(--nm-muted)"}},`${or($,_)} \xB7 ${$&&typeof $.balance=="number"?`$${$.balance.toFixed(2)}${h.status==="stale"?` (${Vn(h)})`:""}`:Vn(h)} \xB7 ${k.length} modelos`))),r("button",{type:"button",className:"nm-btn",onClick:W},"Abrir Cockpit \u2197")),r("div",{style:{display:"flex",gap:"8px",flexWrap:"wrap"}},r("button",{type:"button",className:"nm-btn",onClick:Pn,disabled:ro},ro?"Puxando...":"Puxar Modelos"),r("button",{type:"button",className:"nm-btn","data-variant":"primary",onClick:Dn,disabled:gt},gt?"Sincronizando...":"Sincronizar no Buzz")))}const xu=()=>r("div",{style:{maxWidth:"520px",margin:"48px auto",backgroundColor:"var(--bg-panel, #1a1a1a)",border:"1px solid var(--border-primary, #2e2e2e)",borderRadius:"12px",padding:"28px 32px",display:"flex",flexDirection:"column",alignItems:"center",textAlign:"center"}},r("div",{style:{width:"44px",height:"44px",borderRadius:"10px",backgroundColor:"var(--affordance-subtle, #282828)",border:"1px solid var(--border-primary, #333333)",display:"flex",alignItems:"center",justifyContent:"center",color:"var(--text-primary, #ffffff)",marginBottom:"14px"}},no.plug({h:r,width:22,height:22})),r("h1",{style:{fontSize:"18px",fontWeight:"600",margin:"0 0 6px",color:"var(--text-primary, #ffffff)"}},"NexusMind Gateway"),r("p",{style:{fontSize:"13px",color:"var(--text-tertiary, #a4a4a4)",lineHeight:"1.5",margin:"0 0 22px"}},"Conecte sua conta NexusMind para sincronizar modelos OpenAI, Anthropic Claude, Google Gemini e xAI Grok com os agentes do Buzz Desktop."),r("button",{type:"button",className:"nm-btn","data-variant":"primary",onClick:lu,disabled:S,style:{width:"100%",padding:"10px 18px",fontSize:"13px",marginBottom:"10px"}},no.plug({h:r,width:15,height:15}),S?"Aguardando no Navegador...":"Conectar via OAuth / MCP"),r("div",{style:{display:"flex",gap:"8px",width:"100%",marginBottom:"20px"}},r("button",{onClick:du,style:{flex:"1",borderRadius:"6px",padding:"8px 12px",backgroundColor:"var(--affordance-subtle, #232323)",color:"var(--text-primary, #ffffff)",border:"1px solid var(--border-primary, #333333)",cursor:"pointer",fontSize:"12px",display:"flex",alignItems:"center",justifyContent:"center",gap:"6px"}},no.external({h:r,width:13,height:13}),"Abrir no Navegador"),r("button",{onClick:uu,style:{flex:"1",borderRadius:"6px",padding:"8px 12px",backgroundColor:"var(--affordance-subtle, #232323)",color:"var(--text-primary, #ffffff)",border:"1px solid var(--border-primary, #333333)",cursor:"pointer",fontSize:"12px",display:"flex",alignItems:"center",justifyContent:"center",gap:"6px"}},no.copy({h:r,width:13,height:13}),"Copiar Link")),r("div",{style:{width:"100%",height:"1px",backgroundColor:"var(--border-primary, #2e2e2e)",marginBottom:"16px"}}),r("div",{style:{width:"100%",textAlign:"left"}},r("label",{style:{fontSize:"11px",color:"var(--text-tertiary, #a4a4a4)",display:"block",marginBottom:"6px"}},"Ou conecte manualmente com API Key (sk-...) ou Token:"),r("div",{style:{display:"flex",gap:"8px"}},r("input",{type:"password",placeholder:"sk-... ou mcp_at_...",value:I,onChange:W=>F(W.target.value),style:{flex:"1",backgroundColor:"var(--surface-inset, #101010)",border:"1px solid var(--border-primary, #333333)",borderRadius:"6px",padding:"8px 12px",color:"var(--text-primary, #ffffff)",fontSize:"12px",outline:"none"}}),r("button",{type:"button",className:"nm-btn","data-variant":"primary",onClick:cu,style:{padding:"8px 14px"}},"Conectar"))));return r("div",{"data-nexusmind-root":"true",className:"nm-workspace"},r("style",{"data-nexusmind-theme":"true"},Si),x?r("div",{className:"nm-container"},(()=>{const W=k.filter(Se=>!E.includes(Se.id)).length,Z=Ul({activeModelsCount:W,agentsCount:_a,devShowcaseEnabled:te}),re=Ll({routerHealth:ie,profileStatus:h.status,dashboardStatus:b.status,modelsCount:k.length}),se=async()=>{try{if(a.host&&a.host.spawn){await a.host.spawn("open",{args:[kn]});return}}catch{}try{typeof window<"u"&&window.open&&window.open(kn,"_blank")}catch{}},we=or($,_),Ne=r("div",{className:"nm-shell-actions"},r("span",{className:"nm-account",title:we},we,r("button",{type:"button",className:"nm-btn","data-variant":"ghost",onClick:pu,title:"Desconectar conta","aria-label":"Desconectar conta",style:{padding:"0 4px",fontSize:"11px"}},"\u2715")),r("button",{type:"button",className:"nm-btn",onClick:se,title:`Abrir recarga (${kn})`},"Recarregar saldo"),r("button",{type:"button",className:"nm-btn","data-variant":"primary",onClick:Dn,disabled:gt},no.sync({h:r,width:13,height:13}),gt?"Sincronizando...":"Sincronizar modelos")),De=(be?.groups||[]).filter(Se=>!Se.has_key),nt=lo||De.length>0?r("div",{style:{display:"flex",flexDirection:"column",gap:"8px"}},lo?r("div",{className:"nm-status-banner",role:"status","data-tone":lo.type==="success"?"ok":lo.type==="error"?"danger":"info"},r("span",null,lo.text),r("button",{type:"button",className:"nm-status-banner-close",onClick:()=>Ie(null),"aria-label":"Fechar mensagem"},"\u2715")):null,...De.map(Se=>r("div",{key:`keyless-group-${Se.id}`,className:"nm-status-banner",role:"status","data-tone":"info","data-keyless-banner":Se.provider_id},r("span",null,`${Se.name}: sem chave ativa na sua conta.`),r("button",{type:"button",className:"nm-btn","data-variant":"primary","data-create-key-btn":Se.provider_id,disabled:ce===Se.provider_id,onClick:()=>void ot(Se),style:{padding:"4px 10px",fontSize:"12px"}},ce===Se.provider_id?"Criando chave...":`Criar chave para ${Se.name}`)))):null,bt=U==="overview"?r(ge,{token:v!=="connected"?v:"",loadToken:()=>ta(a),catalogSnapshot:be}):U==="showcase"&&te?r(Ot,{hostUI:Y}):U==="routing"?r(ve,{hostUI:Y,quarantinesCount:Object.keys(ue).length,rankingElement:r(He,{models:k,disabledModels:E,modelTests:M,onTestSingleModel:Un,onNotify:Ie,vipPolicy:j,onSetModelAccessMode:Pa,onQuickProtectVips:It,qualityBench:xe,onUpdateQualityBench:Fe,quarantines:ue,catalogSnapshot:be,hostUI:Y}),routerElement:r(qt,{models:k,onNotify:Ie,hostUI:Y}),autopilotElement:r(ka,{models:k,disabledModels:E,vipPolicy:j,onUpdateVipPolicy:mt,autopilotCfg:oe,onUpdateAutopilotCfg:Se=>{ee(Se),up(Se)},quarantines:ue,onRefreshQuarantines:()=>ke(Xt()),qualityBench:xe,onUpdateQualityBench:Fe,failoverLog:We,onRefreshFailoverLog:()=>Pe(Fo()),rankingSnapshot:tt,onNotify:Ie,hostUI:Y})}):U==="usage"?r(ia,{token:v!=="connected"?v:"",loadToken:()=>ta(a),hostUI:Y,onNotify:Se=>Ie({type:"info",text:Se})}):U==="quality"?r(ra,{token:v!=="connected"?v:"",loadToken:()=>ta(a),qualityBench:xe,onNotify:Ie,onMeasureNow:async Se=>{await $i(a).catch(()=>{});const et=await xa(a).catch(()=>({})),Re=Be=>{const Kt=Be&&Me[Be]||je[0]||Ro.nexusmind_openai,Je=et[Kt.id]||Kt.defaultKey||"";return{...Kt,defaultKey:Je}};let qe=(tt?.models||[]).filter(Be=>!Be.isDisabled&&Be.model).slice(0,8).map(Be=>({model:Be.model,group:Re(Be.group)}));if(qe.length===0&&Array.isArray(k)&&k.length>0&&(qe=k.filter(Be=>Be?.id&&!E.includes(Be.id)).slice(0,8).map(Be=>{const Kt=na(Be,Me);return{model:Be.id,group:Re(Kt[0])}})),qe.length===0&&(qe=je.filter(Be=>Be?.defaultModel).slice(0,8).map(Be=>({model:Be.defaultModel,group:Re(Be.id)}))),qe.length===0){Ie({type:"error",text:"Nenhum modelo ativo encontrado para medir. Sincronize o cat\xE1logo primeiro."});return}Se(`Medindo 0/${qe.length}...`);const rt=await yo(a,qe,(Be,Kt)=>Se(`Medindo ${Be}/${Kt}...`));Fe(rt);const _t=qe.map(Be=>rt[Be.model]).filter(Boolean),Et=_t.filter(Be=>Be.online&&Be.toolCallOk).length,Ca=_t.filter(Be=>Be.errorKind==="auth_error").length;Ie({type:Et>0?"success":"info",text:Ca>0?`Medi\xE7\xE3o conclu\xEDda (${qe.length} modelos): ${Et} aprovados, ${Ca} sem chave local.`:`Medi\xE7\xE3o conclu\xEDda para ${qe.length} modelos (${Et} aprovados).`})}}):U==="agents"?r(Bt,{models:k,disabledModels:E,modelTests:M,onNotify:Ie,vipPolicy:j,onToggleVipAgent:Ua,onFailoverAgent:Se=>wa(Se,"Failover manual pela aba Agentes","manual"),agentUsageBySlug:Ue,hostUI:Y,renderModelMark:(Se,et)=>st(n,{model:Se,groupId:et,size:16,hostUI:Y})}):r(dt,{models:k,disabledModels:E,activeGroups:je,activeGroupsMap:Me,isOfflineGroups:pt,getModelGroups:na,modelTests:M,modelQualifications:H,qualityBench:xe,quarantines:ue,vipPolicy:j,usageByModelCache:G,loadingCatalog:ro,token:v!=="connected"?v:"",loadToken:()=>ta(a),hostUI:Y,onToggleModel:vu,onTestSingleModel:Un,onQualifySingleModel:Li,onSetModelAccessMode:Pa,onEnableFilteredBulk:hu,onDisableFilteredBulk:yu,onDisableFreeBulk:bu,onBatchTestVisible:gu,onBatchQualifyVisible:mu,onQuickProtectVips:It,onBatchDisableUnavailable:fu,onPullModels:Dn,catalogSnapshot:be,isConnected:x,onCreateGroupKey:ot,creatingKeyGroup:ce,onSaveGroupLocalSecret:(Se,et)=>$e(Se,et),savingLocalSecretGroup:X});return El(n,{title:"NexusMind",icon:"N",statusBadge:Ol(n,re),tabs:Z,activeTab:U,onTabChange:Se=>q(Se),tabVariant:"navigation",tabsStyle:"v3",navLabel:"Navega\xE7\xE3o do NexusMind",actions:Ne,banner:nt,hostUI:Y,children:bt})})()):r("div",{className:"nm-container"},xu()))}a.pages.register({id:"nexusmind",title:"NexusMind Gateway",layout:"workspace",primary:!0,placement:"topbar",icon:tm,component:function(){return r(i,{isSettingsCard:!1})}}),a.settingsCards&&a.settingsCards.register({id:"nexusmind-settings",title:"NexusMind Gateway",group:"AI Models & Gateways",component:function(){return r(i,{isSettingsCard:!0})}});const l=new Set,d=new Set,s=async(y,v,f,x)=>{const C=String(y||"").trim().toLowerCase();if(!(!C||d.has(C))){d.add(C);try{const h=xn(),N=sa(),b=qa();let w=[],_=[];try{const L=localStorage.getItem("nexusmind_cached_models");L&&(w=JSON.parse(L));const R=localStorage.getItem("nexusmind_disabled_models");R&&(_=JSON.parse(R))}catch{}const A=await ga(a).catch(()=>({byModel:{},sampleSize:0})),$=Lt(),S=fa({catalogModels:w,groups:$,usageByModel:A.byModel,usageSampleSize:A.sampleSize,disabledModels:_,tier:"geral",policy:Ta(),vipPolicy:N,qualityBench:b,quarantines:Xt()});await Lo(a,$,{agentKeyOrName:y,errorText:v,httpStatus:x,trigger:f,rankingSnapshot:S,vipPolicy:N,qualityBench:b,disabledModels:_,wakeAfter:h.wakeOnFailover,notify:h.notifyOnFailover})}catch(h){console.warn("[NEXUSMIND] Falha no failover em background:",h)}finally{d.delete(C)}}},c=y=>{const v=y?.detail||y||{},f=v.agentKey||v.agente||v.agentName||v.agent_pubkey;if(!f)return;const x=Number(v.httpStatus??v.status??v.statusCode),C=Number.isFinite(x)&&x>=100&&x<=599?x:void 0;s(String(f),String(v.error||v.reason||"orgfy.failover.requested"),"orgfy_event",C)};try{typeof window<"u"&&window.addEventListener&&window.addEventListener("orgfy.failover.requested",c);const y=a?.events||a?.bus;typeof y?.on=="function"&&y.on("orgfy.failover.requested",c)}catch{}let m=null;(()=>{m&&clearInterval(m);const y=xn(),v=Math.max(5,y.pollIntervalSec||12)*1e3;m=setInterval(()=>{if(!xn().enabled)return;const f=Fl(a);for(const x of f)l.has(x.signature)||(l.add(x.signature),s(x.agentKey,x.errorText,"watchdog"))},v),typeof m?.unref=="function"&&m.unref()})(),typeof a?.on=="function"&&a.on("dispose",()=>{m&&(clearInterval(m),m=null);try{typeof window<"u"&&window.removeEventListener&&window.removeEventListener("orgfy.failover.requested",c);const y=a?.events||a?.bus;typeof y?.off=="function"&&y.off("orgfy.failover.requested",c)}catch{}});const p=async(y,v,f=1e4)=>{var x;if(!((x=a?.host)!=null&&x.request))throw new Error("ctx.host.request indispon\xEDvel neste runtime do Buzz");const C=performance.now(),h=await a.host.request({url:y,method:"GET",headers:{Authorization:`Bearer ${v}`,Accept:"application/json","User-Agent":"BuzzDesktop/NexusMindPlugin"},timeoutMs:f}),N=Math.round(performance.now()-C);let b=null;try{b=h.body?JSON.parse(h.body):null}catch{b=null}return{status:h.status,body:h.body,json:b,latencyMs:N}},u=async(y=!1)=>{try{localStorage.removeItem("nexusmind_mcp_token")}catch{}return Ut(a).getAccessToken({force:y})},g=async()=>{const y=Ut(a);let v=await u(!1);if(!v)return{status:"unavailable",source:"unavailable",balanceUsd:null,currency:"USD",accountHolder:null,reason:y.getState().expired?ua:"Nenhum token OAuth/MCP da conta encontrado em ~/.buzz/.nexusmind_auth_session.json"};const f=async C=>{var h,N,b;const w=performance.now(),_=zt(C)?await $t(a,{getToken:()=>C,sessionManager:y,storage:null,userAgent:"BuzzDesktop/NexusMindPlugin"}).getProfile():await Gt(a,{getToken:()=>C,storage:null,userAgent:"BuzzDesktop/NexusMindPlugin"}).getUserProfile(),A=Math.round(performance.now()-w);if(_.status==="live"&&_.data){const $=_.data,S=typeof $.balance=="number"?$.balance:null;return{status:S!==null?"active":"partial",source:_.source==="mcp"?"live_mcp":"live_api",httpStatus:200,latencyMs:A,balanceUsd:S,currency:"USD",accountHolder:$.username||$.email||null,role:$.role||null}}return{status:((h=_.error)==null?void 0:h.http_status)===401?"unauthorized":"error",httpStatus:((N=_.error)==null?void 0:N.http_status)??null,error:((b=_.error)==null?void 0:b.message)||"Erro ao consultar perfil"}};let x=await f(v);if(!zt(v)&&(!x||x.httpStatus===401)){const C=await u(!0);C&&C!==v&&(v=C,x=await f(v))}return x&&(x.status==="active"||x.status==="partial")?x:{status:"unavailable",source:"live_api_error",httpStatus:x?.httpStatus??null,balanceUsd:null,currency:"USD",accountHolder:null,error:x?.error||"Sess\xE3o expirada ou sem permiss\xE3o de leitura de saldo"}};if((e=a.decisions)!=null&&e.registerProvider)try{const y=a.decisions.registerProvider(es(a,Lt()));a.on&&typeof y=="function"&&a.on("dispose",()=>{try{y()}catch{}}),console.log("[NEXUSMIND] DecisionProvider 'nexusmind-fast' registrado em ctx.decisions.")}catch(y){console.warn("[NEXUSMIND] Falha ao registrar DecisionProvider:",y)}if((t=a.agents)!=null&&t.addInstructions)try{a.agents.addInstructions({id:"nexusmind-gateway-v2",text:`NexusMind AI Gateway (Cortexx Platform) \u2014 Roteamento Unificado & Melhor Modelo por Tier:
Acesso din\xE2mico a todos os grupos de modelos LLM ativos na conta NexusMind (OpenAI, Claude, Gemini-Saldo, Antigravity, Grok e novos grupos) com roteamento inteligente, ping real e DecisionProvider nativo.
Ferramentas nativas do Gateway:
1. nexusmind_models({ group? }): Consulta modelos dispon\xEDveis em tempo real (/v1/models) via host bridge com lat\xEAncia real.
2. nexusmind_status(): Ping HTTP real nos grupos ativos da conta e consulta ao vivo de saldo/perfil (/api/v1/user/profile).
3. nexusmind_best_model({ tier?, exclude_models?, prefer_free?, avoid_free?, max_probes? }): Faz ping real em paralelo e elege o melhor modelo saud\xE1vel para o tier ('tier1_fast' | 'tier2_balanced' | 'tier3_frontier' | 'reasoning' | 'decision'), evitando modelos :free com rate limit por padr\xE3o.
4. nexusmind_apply_best_model({ agente, tier?, exclude_models?, prefer_free? }): Seleciona o melhor modelo saud\xE1vel para o tier e j\xE1 aplica diretamente no agente via ctx.agents.save().
5. nexusmind_model_ranking({ tier?, live_probe?, avoid_free?, limit? }): Retorna o ranking real de modelos combinando telemetria do Gateway (nm_usage.json) + ping ao vivo, e atualiza ~/.buzz/.scratch/nexusmind-model-ranking.json para todo o ecossistema.
Use nexusmind_model_ranking, nexusmind_best_model ou nexusmind_apply_best_model sempre que precisar garantir o melhor modelo online para um card ou recuperar de erro 429/502.`}),console.log("[NEXUSMIND] ctx.agents.addInstructions registrado com sucesso.")}catch(y){console.warn("[NEXUSMIND] Falha ao registrar addInstructions:",y)}if((o=a.agents)!=null&&o.addTool)try{a.agents.addTool({name:"nexusmind_models",description:"Lista todos os modelos de IA dispon\xEDveis em tempo real no gateway NexusMind via ctx.host.request, com provedores, grupos, lat\xEAncia real e endpoints.",inputSchema:{type:"object",properties:{group:{type:"string",description:"Filtrar por grupo din\xE2mico da conta (ex: 'nexusmind_openai', 'nexusmind_anthropic', 'nexusmind_gemini', 'nexusmind_antigravity', 'nexusmind_grok') ou 'all' (default: 'all')"}}},call:async(y,v,f)=>{const x=f?.group||"all",C=Lt(),h=Object.entries(C).filter(([S,L])=>x==="all"||S===x||L.platformKey===x),N={},b=new Map;await Promise.all(h.map(async([S,L])=>{var R,T,I,F;const k=performance.now(),B=L.defaultKey||await ba(a,L.id||S);if(!B){N[S]={status:"disabled",reason:L.disabledReason||"Sem chave ativa configurada"};return}try{const E=await p(`${lt}/models`,B,1e4);if(E.status<200||E.status>=300){const M=((T=(R=E.json)==null?void 0:R.error)==null?void 0:T.message)||((I=E.json)==null?void 0:I.message)||`HTTP ${E.status}`;N[S]={status:"error",httpStatus:E.status,error:M,latencyMs:E.latencyMs};return}const Q=Array.isArray((F=E.json)==null?void 0:F.data)?E.json.data:[];N[S]={status:"operational",httpStatus:E.status,latencyMs:E.latencyMs,totalModels:Q.length};for(const M of Q){const P=M?.id;if(!P)continue;const H=b.get(P);H?(H.groups.includes(S)||H.groups.push(S),H.latencyMs=Math.min(H.latencyMs,E.latencyMs)):b.set(P,{id:P,displayName:M.display_name||P,group:S,groups:[S],platform:L.platformKey,baseUrl:lt,status:"active",latencyMs:E.latencyMs,createdAt:M.created_at??M.created??null})}}catch(E){const Q=Math.round(performance.now()-k);N[S]={status:"error",httpStatus:null,error:E?.message||String(E),latencyMs:Q}}}));const w=Array.from(b.values()).sort((S,L)=>S.id.localeCompare(L.id)),_=Object.values(N),A=_.some(S=>S.status==="error"),$=_.length===0||_.every(S=>S.status==="error");return JSON.stringify({gateway:"https://api.nexusmind.digital",transport:"ctx.host.request",protocol:"OpenAI-compatible /v1",fetchedAt:new Date().toISOString(),status:$?"error":A?"degraded":"operational",filter:x,totalGroups:h.length,groups:N,totalModels:w.length,models:w},null,2)}}),a.agents.addTool({name:"nexusmind_status",description:"Retorna a telemetria ao vivo do gateway NexusMind via ctx.host.request nos grupos ativos da conta e consulta real de saldo/quota na API do usu\xE1rio (sem valores hardcoded).",inputSchema:{type:"object",properties:{}},call:async(y,v)=>{const f=Lt(),x={};let C=0,h=0;const[,N]=await Promise.all([Promise.all(Object.entries(f).map(async([A,$])=>{var S,L,R,T;const I=performance.now(),F=$.defaultKey||await ba(a,$.id||A);if(!F){x[A]={groupName:$.groupName,platform:$.platformKey,status:"disabled",reason:$.disabledReason||"Sem chave ativa configurada"};return}try{const k=await p(`${lt}/models`,F,1e4);if(k.status>=200&&k.status<300){const B=Array.isArray((S=k.json)==null?void 0:S.data)?k.json.data.length:0;x[A]={groupName:$.groupName,platform:$.platformKey,status:"operational",httpStatus:k.status,latencyMs:k.latencyMs,activeModels:B,defaultModel:$.defaultModel},C+=k.latencyMs,h++}else{const B=((R=(L=k.json)==null?void 0:L.error)==null?void 0:R.message)||((T=k.json)==null?void 0:T.message)||`HTTP ${k.status}`;x[A]={groupName:$.groupName,platform:$.platformKey,status:"error",httpStatus:k.status,error:B,latencyMs:k.latencyMs}}}catch(k){const B=Math.round(performance.now()-I);x[A]={groupName:$.groupName,platform:$.platformKey,status:"offline",httpStatus:null,error:k?.message||String(k),latencyMs:B}}})),g()]),b=h>0,w=h>0?Math.round(C/h):null,_=h===Object.keys(f).length?"operational":h>0?"degraded":"outage";return JSON.stringify({gateway:"https://api.nexusmind.digital",transport:"ctx.host.request",online:b,status:_,protocol:"OpenAI-compatible /v1",measuredAt:new Date().toISOString(),averageLatencyMs:w,activeGroupsCount:`${h}/${Object.keys(f).length}`,groups:x,syncedWithHarness:!0,quota:N},null,2)}}),a.agents.addTool({name:"nexusmind_best_model",description:"Faz ping real em paralelo nos melhores candidatos do NexusMind para o tier solicitado ('tier1_fast' | 'tier2_balanced' | 'tier3_frontier' | 'reasoning' | 'decision') e retorna o melhor modelo online (capacidade + menor lat\xEAncia), evitando modelos :free inst\xE1veis por padr\xE3o.",inputSchema:{type:"object",properties:{tier:{type:"string",enum:["tier1_fast","tier2_balanced","tier3_frontier","reasoning","decision"],description:"Tier desejado para a tarefa (default: 'tier2_balanced')"},exclude_models:{type:"array",items:{type:"string"},description:"Lista de modelos em erro/rate-limit a excluir do ranking"},prefer_free:{type:"boolean",description:"Se true, restringe a candidatos FREE (default: false)"},avoid_free:{type:"boolean",description:"Se true (padr\xE3o), evita modelos :free propensos a HTTP 429"},max_probes:{type:"number",description:"Quantidade m\xE1xima de modelos testados ao vivo (1..8, default: 5)"}}},call:async(y,v,f)=>{const x=await go(a,Lt(),{tier:f?.tier,exclude_models:Array.isArray(f?.exclude_models)?f.exclude_models:void 0,prefer_free:!!(f!=null&&f.prefer_free),avoid_free:f?.avoid_free!==!1,max_probes:typeof f?.max_probes=="number"?f.max_probes:void 0});return JSON.stringify(x,null,2)}}),a.agents.addTool({name:"nexusmind_apply_best_model",description:"Elege ao vivo o melhor modelo saud\xE1vel no NexusMind para o tier solicitado e atualiza automaticamente a configura\xE7\xE3o do agente alvo no Buzz Desktop via ctx.agents.save().",inputSchema:{type:"object",properties:{agente:{type:"string",description:"Nome ou key do agente alvo no Buzz (ex: 'OrgFy Teo', 'OrgFy Val')"},tier:{type:"string",enum:["tier1_fast","tier2_balanced","tier3_frontier","reasoning","decision"],description:"Tier desejado (default: 'tier2_balanced')"},exclude_models:{type:"array",items:{type:"string"},description:"Modelos a excluir do ranking (ex: modelo com 429)"},prefer_free:{type:"boolean",description:"Se true, prioriza modelos FREE (default: false)"}},required:["agente"]},call:async(y,v,f)=>{const x=await Ji(a,Lt(),{agente:String(f?.agente||""),tier:f?.tier,exclude_models:Array.isArray(f?.exclude_models)?f.exclude_models:void 0,prefer_free:!!(f!=null&&f.prefer_free)});return JSON.stringify(x,null,2)}}),a.agents.addTool({name:"nexusmind_model_ranking",description:"Retorna o ranking real de modelos do NexusMind Gateway combinando telemetria de uso real (nm_usage.json), lat\xEAncia, cache hit, custo e opcionalmente ping HTTP 200 ao vivo, persistindo o snapshot compartilhado em ~/.buzz/.scratch/nexusmind-model-ranking.json.",inputSchema:{type:"object",properties:{tier:{type:"string",enum:["geral","tier1_fast","tier2_balanced","tier3_frontier","reasoning","decision"],description:"Tier do ranking desejado (default: 'geral')"},live_probe:{type:"boolean",description:"Se true, faz ping HTTP 200 ao vivo nos top candidatos antes de ranquear (default: false)"},avoid_free:{type:"boolean",description:"Se true (padr\xE3o), penaliza modelos :free propensos a HTTP 429"},limit:{type:"number",description:"Quantidade de modelos retornados no ranking (default: 15)"}}},call:async(y,v,f)=>{const x=f?.tier||"geral",C=f?.avoid_free!==!1,h=Math.max(1,Math.min(50,Number(f?.limit||15))),N=await ga(a),b={},w=Lt();if(f!=null&&f.live_probe){const S=await go(a,w,{tier:x==="geral"?"tier2_balanced":x,avoid_free:C,max_probes:6});for(const L of S.ranking)b[L.model]={status:L.online?"ok":"error",latency:L.latencyMs??void 0,errorMsg:L.error}}let _=[];try{const S=localStorage.getItem("nexusmind_cached_models");S&&(_=JSON.parse(S))}catch{}const A=Ta(),$=fa({catalogModels:_,groups:w,usageByModel:N.byModel,usageSampleSize:N.sampleSize,liveProbes:b,tier:x,avoidFree:A.forceFree?!1:C,policy:A});return await Br(a,$),JSON.stringify({...$,models:$.models.slice(0,h)},null,2)}}),a.agents.addTool({name:"nexusmind_failover_agent",description:"Executa failover inteligente com Circuit Breaker e prote\xE7\xE3o estrita VIP: coloca o modelo que falhou em quarentena (TTL por classe de erro) e troca o agente para o melhor candidato saud\xE1vel do pool apropriado (Auto para workers, cadeia VIP para Iris/Conselho).",inputSchema:{type:"object",properties:{agente:{type:"string",description:"Nome ou key do agente alvo no Buzz"},erro:{type:"string",description:"Mensagem de erro observada (ex: weekly limit, 404, malformed_function_call, stream ended)"},wake:{type:"boolean",description:"Se true, acorda o agente ap\xF3s aplicar o novo modelo (default: true)"}},required:["agente"]},call:async(y,v,f)=>{const x=await ga(a);let C=[];try{const A=localStorage.getItem("nexusmind_cached_models");A&&(C=JSON.parse(A))}catch{}const h=sa(),N=qa(),b=Lt(),w=fa({catalogModels:C,groups:b,usageByModel:x.byModel,usageSampleSize:x.sampleSize,tier:"geral",policy:Ta(),vipPolicy:h,qualityBench:N,quarantines:Xt()}),_=await Lo(a,b,{agentKeyOrName:String(f?.agente||""),errorText:f!=null&&f.erro?String(f.erro):void 0,trigger:"tool",rankingSnapshot:w,vipPolicy:h,qualityBench:N,wakeAfter:f?.wake!==!1,notify:!0});return JSON.stringify(_,null,2)}}),a.agents.addTool({name:"nexusmind_quality_bench",description:"Roda sonda real de qualidade (Tool-Calling Fidelity + integridade de resposta + lat\xEAncia) nos modelos informados ou nos principais do cat\xE1logo, salvando o resultado em ~/.buzz/.scratch/nexusmind-quality-bench.json.",inputSchema:{type:"object",properties:{modelos:{type:"array",items:{type:"string"},description:"Lista opcional de modelos a testar"}}},call:async(y,v,f)=>{const x=Lt(),C=Object.values(x),h=x.nexusmind_openai||C[0]||Ro.nexusmind_openai,N=(Array.isArray(f?.modelos)&&f.modelos.length>0?f.modelos.map(String):C.filter(w=>w.enabled!==!1).map(w=>w.defaultModel)).slice(0,8).map(w=>({model:w,group:x[na(w)[0]]||h})),b=await yo(a,N);return JSON.stringify({tested:N.length,results:b},null,2)}}),a.agents.addTool({name:"nexusmind_vip_policy",description:"Consulta ou atualiza a pol\xEDtica de prote\xE7\xE3o VIP (3 estados: auto | vip | blocked) e agentes protegidos (OrgFy Iris, Conselho).",inputSchema:{type:"object",properties:{action:{type:"string",enum:["get","set_model_mode","toggle_vip_agent"],description:"A\xE7\xE3o (default: 'get')"},model:{type:"string",description:"ID do modelo quando action='set_model_mode'"},mode:{type:"string",enum:["auto","vip","blocked"],description:"Novo modo do modelo"},agent:{type:"string",description:"Nome do agente quando action='toggle_vip_agent'"}}},call:async(y,v,f)=>{let x=sa();return f?.action==="set_model_mode"&&f!=null&&f.model&&f!=null&&f.mode?(x=Go(x,String(f.model),f.mode),await mo(a,x)):f?.action==="toggle_vip_agent"&&f!=null&&f.agent&&(x=Vo(x,String(f.agent)),await mo(a,x)),JSON.stringify(x,null,2)}}),a.agents.addTool({name:"nexusmind_router_status",description:"Consulta sa\xFAde, m\xE9tricas reais (taxa de sucesso, hops, lat\xEAncia p50, circuitos abertos) ou reseta os Circuit Breakers do Roteador Local NexusMind (porta 4199).",inputSchema:{type:"object",properties:{action:{type:"string",enum:["status","metrics","reset_circuits"],description:"A\xE7\xE3o desejada (default: 'status')"}}},call:async(y,v,f)=>{const x=String(f?.action||"status");if(x==="reset_circuits")return JSON.stringify(await Ei(a),null,2);if(x==="metrics")return JSON.stringify(await po(a),null,2);const[C,h]=await Promise.all([Ko(a),po(a)]);return JSON.stringify({health:C,metrics:h},null,2)}}),console.log("[NEXUSMIND] 9 agentTools + DecisionProvider registrados com sucesso no harness do Buzz.")}catch(y){console.warn("[NEXUSMIND] Falha ao registrar agentTools:",y)}}export{Za as ALL_USAGE_TREND_METRICS,ru as ANTHROPIC_ONLY_CLAUDE,iu as ANTIGRAVITY_ONLY_CLAUDE,Ht as BRAND_DISPLAY_NAMES,Ro as CANONICAL_GROUPS,Es as CATALOG_POLL_INTERVAL_MS,Kd as CATALOG_SCHEMA_VERSION,Os as CATALOG_STALE_MS,Gs as CHANNEL_MONITOR_CACHE_PREFIX,Ws as CHANNEL_MONITOR_DEFAULT_BASE_URL,Vs as CHANNEL_MONITOR_RANGES,Qo as DECISION_CONTEXT_MAX_CHARS,vs as DEFAULT_ACCOUNT_LABEL,Nn as DEFAULT_MODELS_FILTER_STATE,ri as DEFAULT_PAGE_SIZE,fs as DEFAULT_TOKEN_LIFETIME_SEC,Pl as DEFAULT_WORKSPACE_SECTION,Yl as FILTER_BAR_CSS,Gl as FILTER_SEARCH_DEBOUNCE_MS,vt as GATEWAY_ANTHROPIC_BASE_URL,ja as GATEWAY_GEMINI_NATIVE_BASE_URL,lt as GATEWAY_OPENAI_BASE_URL,Ai as GOOSE_MAX_MODELS_PER_GROUP,Zp as GOOSE_SECRETS_MERGE_PY,Gr as HOST_UI_AUDIT,gn as ICON_ACTION_CSS,Jn as LOCAL_ROUTER_BASE_URL,Ci as LOCAL_ROUTER_DEFAULT_BASE_URL,Fn as LOCAL_ROUTER_PROVIDER_ID,Qu as MCP_EMPTY_HEALTH_MESSAGE,Nt as MCP_SESSION_EXPIRED_MESSAGE,Wa as MISSING_LOCAL_SECRET_WARNING,md as MODELS_FILTERS_STORAGE_KEY,gd as MODELS_METRICS_CACHE_TTL_MS,bd as MODELS_SORT_OPTIONS,pi as MODELS_TAB_BULK_ACTIONS,$d as MODELS_TAB_CSS,br as MODEL_CATALOG_STORAGE_KEY,Jo as NEXUSMIND_API_BASE_URL,Ii as NEXUSMIND_AUTH_JSON_PATHS,Gn as NEXUSMIND_CACHE_PREFIX,bs as NEXUSMIND_MCP_API_URL,Uu as NEXUSMIND_MCP_ENDPOINT,kn as NEXUSMIND_RECHARGE_URL,Si as NEXUSMIND_THEME_CSS,ms as OAUTH_TOKEN_URL,jr as OFFICIAL_ARTWORK,am as OFFICIAL_ENDPOINTS,Yt as OVERVIEW_SEMANTIC_COLORS,dd as OVERVIEW_TAB_CSS,Vl as PAGE_SIZE_OPTIONS,Ts as PERSIST_GROUP_SECRETS_PY,Ps as PI_RESTART_NOTICE,mr as PLATFORM_PRESENTATION_MAP,gs as PROACTIVE_REFRESH_MARGIN_SEC,hl as ROUTING_RANKING_CSS,Cn as ROUTING_SUBSECTIONS,Do as SEMANTIC_HEX_ALLOWLIST,ua as SESSION_EXPIRED_MESSAGE,ar as SESSION_FILE_PATHS,Ra as SESSION_ID_PREFIX,da as UNATTRIBUTED_AGENT,mi as USAGE_PERIOD_OPTIONS,Ri as VIP_TIER_GROUP_MAP,Gd as VIRTUAL_TIER_SPECS,vr as accountGroupsToMap,Pr as aggregateMoneyDistribution,vo as aggregateUsageByAgent,Cs as aggregateUsageLogsByApiKey,Ss as aggregateUsageLogsByGroup,_s as aggregateUsageLogsByModel,om as apply,Ji as applyBestModelToAgent,Kn as applyQuickVipPreset,Ki as applyVipLaddersToControlPlane,zs as buildAccountGroupsFromApi,Ni as buildAuthEnvVars,qr as buildCanonicalModelKey,el as buildChannelModelMatrixGrid,Va as buildChannelMonitorQuery,ln as buildDailyUsageCacheKey,$s as buildDynamicSyncProviders,Yp as buildGooseProviderConfigs,js as buildGooseProvidersPayload,rl as buildGroupHealthRows,fa as buildModelRankingSnapshot,au as buildPiCatalog,Bs as buildPiCatalogJson,Zd as buildRealPiCatalogModel,tu as buildRouterCatalogProvider,Xd as buildThinkingLevelMapFromMetadata,Ul as buildV3ShellTabs,eu as buildVirtualTierEntries,Ql as buildVisiblePageNumbers,mn as canonicalizeModelId,Mo as catalogGroupsToAccountGroups,Na as classifyGatewayError,Nd as classifyModelCostBucket,Vd as classifyModelType,Op as clearModelsMetricsCache,Or as computeAverageDailySpend,Er as computeBalanceRunway,Rs as computeCatalogDiff,_r as computeCatalogHash,hi as computeCostBarValue,Hl as computePagination,fo as computePercentile,$n as computePeriodDelta,$a as computeTodayDeltaVsAverage,ui as countActiveSecondaryFacets,An as countAgentsByModelFromSnapshot,ir as createAccountSessionManager,Ls as createAndPersistGroupKey,ad as createAutopilotFailoverTabComponent,Wl as createDevShowcaseTabComponent,Hn as createInitialResourceState,nd as createLocalRouterTabComponent,Ks as createModelCatalogService,bl as createModelRankingTabComponent,Td as createModelsTabComponent,Sl as createNexusMindAgentsTabComponent,Gt as createNexusMindApiClient,es as createNexusMindDecisionProvider,$t as createNexusMindMcpClient,pd as createOverviewTabComponent,id as createQualityTabComponent,ld as createRoutingTabComponent,ni as createTrendAreaChartComponent,jl as createTrendMultiplesChartComponent,jd as createUsageTabComponent,Ll as deriveGatewayHealth,_o as deriveProviderIdForGroup,Qa as detectHostBrandIcons,yr as diffNewLocalSecrets,dr as enumerateDateRange,Lo as executeAgentFailover,bo as extractAccountIdentity,Fs as extractActiveGroupSecrets,Qn as extractAgentFromSessionId,ho as extractHttpStatusFromText,Rd as extractModelStats,it as extractNormalizedModelSlug,Dd as extractTrendPoints,ji as extractVipLaddersFromControlPlane,Ir as fetchChannelMonitorBundle,Hs as fetchChannelMonitorDimensions,Js as fetchChannelMonitorErrors,Xs as fetchChannelMonitorMatrix,Ar as fetchChannelMonitorModels,Qs as fetchChannelMonitorSnapshot,wi as fetchUsageAboveFold,xi as fetchUsageAboveFoldViaMcp,_i as fetchUsageBelowFold,ki as fetchUsageBelowFoldViaMcp,Bp as fetchUsageTabBundle,jp as fetchUsageTabBundleViaMcp,zr as formatAvailabilityPct,za as formatBlockErrorMessage,qs as formatCatalogDiffBanner,cn as formatCompactTokensPtBr,Ia as formatCurrencyPtBr,Zo as formatDataAge,Fr as formatDayMonthLongPtBr,$r as formatErrorRatePct,Yr as formatFailoverErrorDisplay,Sd as formatHiddenDisabledNotice,oa as formatIntegerPtBr,ht as formatLatencyMs,pn as formatLatencyPtBr,Zs as formatMatrixChannelLabel,wd as formatModelCostPerMillionPtBr,_d as formatModelLatencyP50PtBr,kd as formatModelSpend30dPtBr,xd as formatModelUsageSubtext,Io as formatPercentPtBr,tc as formatRateMultiplier,un as formatRelativeAge,Vn as formatResourceStatusLabel,Yn as formatTelemetryErrorCause,Ns as formatTruncationNotice,kt as formatUsageCostUsd,ao as formatUsageCountPtBr,Od as formatUsageDateTimeShort,vi as formatUsageDurationMs,wt as formatUsageErrorTag,Zt as formatUsageNumber,Po as formatUsagePeriodLabelPtBr,to as formatUsagePluralWord,Ft as formatUsageTokens,ti as formatUsdPtBr,Ut as getAccountSessionManager,nu as getActiveAccountGroups,kr as getActiveCatalogSnapshot,Lt as getActiveGroupsMap,pl as getCachedOfficialBrandSvg,Mi as getGroupCatalog,Da as getModelAccessMode,na as getModelGroups,ci as getModelsMetricsCacheEntry,fr as getOfflineFallbackGroups,wo as getPlatformPresentation,Vt as getTodayDateKey,Pd as groupUsageErrorsByStatus,pa as groupsWithModels,vd as hasActiveModelsFilters,$i as hydrateCanonicalGroupKeys,Mt as inferCanonicalGroupForModel,em as inject,Ln as isChatCatalogModel,Kl as isDevShowcaseEnabled,tn as isLocalRouterTierModel,Yo as isMcpToken,Ma as isMcpUnauthorizedError,aa as isUsableApiKeySecret,is as isUsageLogError,la as isVipAgent,hr as loadAccountGroups,kl as loadAgentUsage30dFromMcp,ga as loadGatewayUsageByModel,As as loadLocalGroupHealth,il as loadOverviewData,ta as loadPersistedAccountToken,Xl as loadPersistedFilters,Xt as loadQuarantines,Vi as loadVipLaddersFromControlPlane,sa as loadVipPolicy,oo as mapResourceStateToDataAge,Ud as mergeApiKeysWithUsage,Ys as mergeModelsWithQualityBench,No as modelsByGroup,Ja as nextTrendGradientId,Cr as normalizeMcpCatalogPayload,xs as normalizeMcpErrorMessage,Dt as normalizePlatformKey,Lr as normalizeTrendPoints,lr as parseMcpToolResponse,Wi as parseVipLadderInput,So as persistLocalGroupSecrets,Br as persistModelRankingSnapshot,Tl as pickFailoverCandidate,zd as prepareModelsList,Mr as priceOf,zl as quarantineModel,ma as rateToPercent,xa as readAllLocalGroupKeys,ks as readCachedDailyUsageCurve,al as readCachedOverviewSnapshot,bi as readCachedUsageTabBundle,nr as readPrivateSessionFile,ei as releaseQuarantine,El as renderAppShell,ql as renderAreaChart,wn as renderBarList,st as renderBrandIcon,Wr as renderDataAge,Tt as renderEmptyState,Zl as renderFilterBar,Ol as renderGatewayHealthPill,ct as renderIconAction,Kr as renderIconActionGroup,_n as renderKpiTile,Xa as renderMetricChip,ed as renderPaginationBar,sd as renderRoutingSubnav,va as renderSkeleton,Rl as renderSparkline,Dl as renderStatusBorder,ys as resetAccountSessionManager,or as resolveAccountDisplayLabel,rd as resolveAggregateStatus,Fa as resolveBrandFromModelOrPlatform,ba as resolveGroupKey,vn as resolveHostUI,Ld as resolveLocalTimezone,Qd as resolveModelApiOverride,Cd as resolveModelCostPerMillionUsd,Md as resolveModelQualityInfo,Ad as resolveModelRowStatus,Hd as resolvePiApiAndBaseUrl,fi as resolvePreviousUsagePeriodRange,us as resolveQualityProbeEndpoint,In as resolveShortGroupLabel,eo as resolveUsagePeriodRange,yo as runBatchQualityBench,tr as runModelQualityProbe,dn as runWithConcurrencyLimit,at as sanitizeDisplayModelName,fd as sanitizeModelsFilterState,Jl as savePersistedFilters,Hi as saveVipLadderToControlPlane,mo as saveVipPolicy,Fl as scanLiveAgentErrors,Xo as scoreModelForTier,cr as seedCachedDailyUsageCurve,go as selectBestModelByTier,ou as selectTopGooseModelsByGroup,zi as setActiveAccountGroups,Co as setActiveCatalogSnapshot,Go as setModelAccessMode,yd as setModelsMetricsCacheEntry,zt as shouldUseMcp,Qi as sliceDecisionContext,gr as slugifyGroupSegment,gi as toggleUsageTrendMetric,Vo as toggleVipAgent,ts as unwrapApiEnvelope,Ur as wrapHostContextForChannelMonitor,Tr as writeCachedOverviewSnapshot,an as writePrivateSessionData};
