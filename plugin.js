const zu="127.0.0.1",$u=`http://${zu}:4199`,Iu="~/.buzz/.scratch/router-telemetry.jsonl";function Dt(a){if(!a)return null;try{return JSON.parse(a)}catch{return null}}async function Nt(a,t){var e;if(!((e=a?.host)!=null&&e.spawn))throw new Error("ctx.host.spawn indispon\xEDvel neste runtime.");const o=["import os, sys, subprocess","script = os.path.expanduser('~/.buzz/REPOS/nexusmind-buzz-plugin/scripts/local_router.py')",`cmd = [sys.executable, script] + ${JSON.stringify(t)}`,"res = subprocess.run(cmd, capture_output=True, text=True)","print(res.stdout or res.stderr)","sys.exit(res.returncode)"].join(`
`);let n="";const r=await a.host.spawn("python",{args:[o],onStdout:i=>{n+=i}});return{code:Number(await r.exited),stdout:n.trim()}}async function Jo(a){try{const{stdout:t}=await Nt(a,["--health-json"]),e=Dt(t),o=e?.body;return e!=null&&e.ok&&e?.status===200&&o!=null&&o.ok?{online:!0,service:o.service,version:o.version||"2.0",pid:o.pid,uptime_sec:o.uptime_sec,stats:o.stats,open_circuits:o.open_circuits||{},open_provider_circuits:o.open_provider_circuits||{},vip_sticky_policy:o.vip_sticky_policy,discovery_report:o.discovery_report||null,manualTierGroups:Array.isArray(o.manualTierGroups)?o.manualTierGroups:[],tierFallbackGroups:o.tierFallbackGroups||{}}:{online:!1,open_circuits:{},open_provider_circuits:{},tierFallbackGroups:{},error:e?.error||"Roteador local offline na porta 4199"}}catch(t){return{online:!1,open_circuits:{},open_provider_circuits:{},tierFallbackGroups:{},error:t?.message||"Roteador local offline na porta 4199"}}}async function ho(a){var t;try{const{stdout:e}=await Nt(a,["--metrics-json"]),o=Dt(e),n=o?.body;if(o!=null&&o.ok&&o?.status===200&&n!=null&&n.ok)return{online:!0,window_size:Number(n.window_size||0),ok_count:Number(n.ok_count||0),failed_count:Number(n.failed_count||0),success_rate_pct:Number(n.success_rate_pct??100),hops_recovered:Number(n.hops_recovered||0),p50_latency_ms:Number(n.p50_latency_ms||0),by_tier:n.by_tier||{},by_model:n.by_model||{},absorbed_errors:n.absorbed_errors||{},open_circuits:n.open_circuits||{},open_provider_circuits:n.open_provider_circuits||{},recent_events:Array.isArray(n.recent_events)?n.recent_events:[]}}catch{}if(typeof((t=a?.host)==null?void 0:t.readFile)=="function")for(const e of[Iu,"/Users/heltonfraga/.buzz/.scratch/router-telemetry.jsonl"])try{const o=await a.host.readFile(e);if(!o)continue;const n=(typeof o=="string"?o:new TextDecoder().decode(o)).split(`
`).filter(d=>d.trim().length>0).slice(-300),r=[];for(const d of n){const g=Dt(d);g&&r.push(g)}const i=r.filter(d=>Number(d.status)===200).length,s=r.filter(d=>Number(d.status)===200&&Number(d.hop)>0).length,u=r.map(d=>Number(d.latency_ms||0)).filter(d=>d>0).sort((d,g)=>d-g),l=u.length>0?u[Math.floor(u.length/2)]:0,c={},p={},m={};for(const d of r){const g=String(d.requested_model||"unknown");if(c[g]=(c[g]||0)+1,d.actual_model){const y=`${d.actual_model} (${d.provider||"nexusmind"})`;p[y]=(p[y]||0)+1}for(const y of d.failed_attempts||[]){const v=`${y.model} HTTP ${y.status}`;m[v]=(m[v]||0)+1}}return{online:!1,window_size:r.length,ok_count:i,failed_count:r.length-i,success_rate_pct:r.length>0?Math.round(i/r.length*1e4)/100:100,hops_recovered:s,p50_latency_ms:l,by_tier:c,by_model:p,absorbed_errors:m,open_circuits:{},open_provider_circuits:{},recent_events:r.slice(-20).reverse()}}catch{}return{online:!1,window_size:0,ok_count:0,failed_count:0,success_rate_pct:100,hops_recovered:0,p50_latency_ms:0,by_tier:{},by_model:{},absorbed_errors:{},open_circuits:{},open_provider_circuits:{},recent_events:[]}}async function Gi(a){try{const{stdout:t}=await Nt(a,["--reset-circuits"]),e=Dt(t),o=e?.body;return e!=null&&e.ok&&e?.status===200&&o!=null&&o.ok?{ok:!0,message:`Circuitos limpos: ${o.models_cleared??0} modelo(s) e ${o.providers_cleared??0} provedor(es).`}:{ok:!1,message:e?.error||"Falha ao limpar circuitos."}}catch(t){return{ok:!1,message:t?.message||"Roteador local n\xE3o respondeu."}}}async function Eu(a){try{const{code:t}=await Nt(a,["--start-daemon"]);if(t!==0)return{ok:!1,message:`Falha ao iniciar roteador (exit ${t}).`};await new Promise(o=>setTimeout(o,900));const e=await Jo(a);return e.online?{ok:!0,message:`Roteador Local v${e.version||"2.0"} ativo na porta 4199 (PID ${e.pid||"-"}).`}:{ok:!1,message:"Processo disparado, mas /health ainda n\xE3o respondeu. Verifique ~/.buzz/.scratch/local-router.log."}}catch(t){return{ok:!1,message:`Erro ao iniciar roteador: ${t?.message||String(t)}`}}}async function Fu(a){try{const{code:t}=await Nt(a,["--stop-daemon"]);return t===0?{ok:!0,message:"Roteador local parado."}:{ok:!1,message:`Falha ao parar roteador (exit ${t}).`}}catch(t){return{ok:!1,message:`Erro ao parar roteador: ${t?.message||String(t)}`}}}async function Vi(a){try{const{code:t,stdout:e}=await Nt(a,["--register-provider"]);return t===0?{ok:!0,message:"Provedor nexusmind_router registrado no Goose e no Pi."}:{ok:!1,message:`Falha ao registrar provedor (exit ${t}): ${e.slice(0,140)}`}}catch(t){return{ok:!1,message:`Erro ao registrar provedor: ${t?.message||String(t)}`}}}async function Ou(a,t={}){try{const e=["--discover-and-eval","--max-models",String(t.maxModels??80)];t.force&&e.push("--force");const{code:o,stdout:n}=await Nt(a,e),r=Dt(n);return o===0&&r!=null&&r.ok?{ok:!0,report:r,message:`Descoberta 4 APIs conclu\xEDda: ${r.totalCatalog4Apis??0} modelos no cat\xE1logo, ${r.activeCandidates??0} ativos, ${r.approvedCount??0} aprovados (${r.autoApprovedCount??0} Auto \xB7 ${r.vipApprovedCount??0} VIP).`}:{ok:!1,message:`Falha na descoberta/eval (exit ${o}): ${n.slice(0,140)}`}}catch(e){return{ok:!1,message:`Erro ao descobrir/testar modelos: ${e?.message||String(e)}`}}}async function Lu(a){try{const{code:t,stdout:e}=await Nt(a,["--install-launchagent"]),o=Dt(e);return t===0&&o!=null&&o.ok?{ok:!0,message:o.loaded?`LaunchAgent instalado e ativo (${o.label}). Sobrevive a rein\xEDcios do Mac.`:`Plist gravado em ${o.plist_path}. Execute launchctl bootstrap se necess\xE1rio.`}:{ok:!1,message:`Falha ao instalar LaunchAgent (exit ${t}).`}}catch(t){return{ok:!1,message:`Erro ao instalar LaunchAgent: ${t?.message||String(t)}`}}}async function Hi(a,t){const e=Date.now();try{const{stdout:o}=await Nt(a,["--probe-tier",t]),n=Dt(o),r=n?.headers||{};return{tier:t,ok:!!(n!=null&&n.ok&&n?.status===200),status:Number(n?.status||0),actualModel:r["x-nexusmind-actual-model"]||null,provider:r["x-nexusmind-provider"]||null,hop:Number(r["x-nexusmind-fallback-hop"]||0),latencyMs:Number(n?.latency_ms||Date.now()-e),error:n!=null&&n.ok?void 0:String(n?.error||`HTTP ${n?.status||"ERR"}`).slice(0,140)}}catch(o){return{tier:t,ok:!1,status:0,actualModel:null,provider:null,hop:0,latencyMs:Date.now()-e,error:o?.message||"Falha de comunica\xE7\xE3o com roteador local"}}}async function Pu(a,t){const e=Date.now(),{stdout:o}=await Nt(a,["--probe-quality-tier",t]),n=Dt(o);return!n||typeof n!="object"?{ok:!1,status:0,body:null,headers:{},latencyMs:Date.now()-e,error:o?o.slice(0,180):"Resposta inv\xE1lida do roteador local"}:{ok:!!(n.ok&&Number(n.status)>=200&&Number(n.status)<300),status:Number(n.status||0),body:n.body,headers:n.headers||{},latencyMs:Number(n.latency_ms||Date.now()-e),error:n.error?String(n.error):void 0}}async function Ji(a,t,e){try{const{code:o,stdout:n}=await Nt(a,["--set-tier-ladder",t,JSON.stringify(e)]),r=Dt(n);return o===0&&r!=null&&r.ok?{ok:!0,message:`Escada manual salva para ${t} (${e.length} modelo${e.length===1?"":"s"}). Roteador atualizado ao vivo.`}:{ok:!1,message:r?.error||`Falha ao salvar escada (exit ${o}): ${n.slice(0,140)}`}}catch(o){return{ok:!1,message:`Erro ao salvar escada manual: ${o?.message||String(o)}`}}}async function Du(a,t){try{const{code:e,stdout:o}=await Nt(a,["--clear-tier-ladder",t]),n=Dt(o);return e===0&&n!=null&&n.ok?{ok:!0,message:`Tier ${t} restaurado para ordena\xE7\xE3o autom\xE1tica.`}:{ok:!1,message:n?.error||`Falha ao restaurar tier (exit ${e}).`}}catch(e){return{ok:!1,message:`Erro ao restaurar tier: ${e?.message||String(e)}`}}}async function Uu(a,t,e){try{const{code:o,stdout:n}=await Nt(a,["--qualify-model",t,e]),r=Dt(n);return o===0&&r!=null&&r.ok?{ok:!0,model:String(r.model||t),provider:String(r.provider||e),online:!!r.online,toolCallOk:!!r.toolCallOk,schemaFidelity:Number(r.schemaFidelity||0),evalApproved:!!r.evalApproved,evalScore:Number(r.evalScore||0),tierScores:r.tierScores||{},latencyMs:typeof r.latencyMs=="number"?r.latencyMs:null,policyState:r.policyState,qualifiedTiers:Array.isArray(r.qualifiedTiers)?r.qualifiedTiers:[],error:r.error||null,testedAt:r.testedAt}:{ok:!1,model:t,provider:e,online:!1,toolCallOk:!1,schemaFidelity:0,evalApproved:!1,evalScore:0,latencyMs:null,qualifiedTiers:[],error:r?.error||`Falha na qualifica\xE7\xE3o (exit ${o}): ${n.slice(0,120)}`}}catch(o){return{ok:!1,model:t,provider:e,online:!1,toolCallOk:!1,schemaFidelity:0,evalApproved:!1,evalScore:0,latencyMs:null,qualifiedTiers:[],error:o?.message||"Erro ao executar teste de qualifica\xE7\xE3o"}}}const Xi={"tier/vip-iris":"group/vip-iris","tier/diretoria":"group/vip-leadership"},Zi=["~/.buzz/.scratch/model-control-plane.json","/Users/heltonfraga/.buzz/.scratch/model-control-plane.json"],Qi="nexusmind_vip_policy_v1",Ru="/Users/heltonfraga/.buzz/.scratch/nexusmind-routing-policy.json",Zn=["gpt-6.1-terra","claude-sonnet-4-6","claude-sonnet-5-5","claude-opus-4-6","claude-opus-4-6-thinking","claude-opus-5-5"],Xo=["OrgFy Iris","OrgFy Bento","Conselho *"],Qn=["claude-sonnet-4-6","claude-sonnet-5-5","claude-opus-4-6","gpt-6.1-terra"],Yn={version:1,vipModels:[...Zn],blockedModels:[],vipAgentPatterns:[...Xo],vipFallbackChain:[...Qn],autoProtectAnthropic:!0,explicitAutoOverrides:[]};function Ct(a){return String(a||"").trim().toLowerCase()}function ct(a){const t=new Set,e=[];for(const o of a){const n=String(o||"").trim();if(!n)continue;const r=n.toLowerCase();t.has(r)||(t.add(r),e.push(n))}return e}function qu(a,t){const e=Ct(a);return e?t==="nexusmind_anthropic"?!0:e==="gpt-6.1-terra"||e.startsWith("claude-opus")||e.startsWith("claude-sonnet-5")||e==="claude-sonnet-4-6"||e.startsWith("gpt-6")||e.startsWith("gpt-5"):!1}function ua(){var a,t,e,o;try{const n=(t=(a=globalThis?.localStorage)==null?void 0:a.getItem)==null?void 0:t.call(a,Qi);if(!n){const i=[];try{const s=(o=(e=globalThis?.localStorage)==null?void 0:e.getItem)==null?void 0:o.call(e,"nexusmind_routing_policy");if(s){const u=JSON.parse(s);Array.isArray(u?.autoAssignBlocked)&&i.push(...u.autoAssignBlocked.map(String))}}catch{}return{...Yn,blockedModels:ct(i)}}const r=JSON.parse(n);return{version:1,vipModels:Array.isArray(r?.vipModels)?ct(r.vipModels):[...Zn],blockedModels:Array.isArray(r?.blockedModels)?ct(r.blockedModels):[],vipAgentPatterns:Array.isArray(r?.vipAgentPatterns)&&r.vipAgentPatterns.length>0?ct([...r.vipAgentPatterns,"OrgFy Bento"]):[...Xo],vipFallbackChain:Array.isArray(r?.vipFallbackChain)&&r.vipFallbackChain.length>0?ct(r.vipFallbackChain):[...Qn],autoProtectAnthropic:r?.autoProtectAnthropic!==!1,explicitAutoOverrides:Array.isArray(r?.explicitAutoOverrides)?ct(r.explicitAutoOverrides):[]}}catch{return{...Yn}}}async function yo(a,t,e){var o,n,r,i;const s={version:1,vipModels:ct(t.vipModels||[]),blockedModels:ct(t.blockedModels||[]),vipAgentPatterns:ct(t.vipAgentPatterns||Xo),vipFallbackChain:ct(t.vipFallbackChain||Qn),autoProtectAnthropic:t.autoProtectAnthropic!==!1,explicitAutoOverrides:ct(t.explicitAutoOverrides||[])};let u=Array.isArray(e)?ct(e):[];if(!Array.isArray(e))try{const d=(n=(o=globalThis?.localStorage)==null?void 0:o.getItem)==null?void 0:n.call(o,"nexusmind_disabled_models");if(d){const g=JSON.parse(d);Array.isArray(g)&&(u=ct(g.map(String)))}}catch{}try{(i=(r=globalThis?.localStorage)==null?void 0:r.setItem)==null||i.call(r,Qi,JSON.stringify(s))}catch{}const l={updatedAt:new Date().toISOString(),vipModels:s.vipModels,blockedModels:ct([...s.blockedModels,...u]),disabledModels:u,vipPolicy:s},c=JSON.stringify(l,null,2)+`
`,p=a?.host;let m=!1;if(typeof p?.writeFile=="function")try{await p.writeFile(Ru,c),m=!0}catch{}if(!m&&typeof p?.spawn=="function")try{const d=["import os","path = os.path.expanduser('~/.buzz/.scratch/nexusmind-routing-policy.json')","os.makedirs(os.path.dirname(path), exist_ok=True)",`data = ${JSON.stringify(c)}`,"tmp = path + '.tmp'","with open(tmp, 'w', encoding='utf-8') as f: f.write(data)","os.replace(tmp, path)"].join(`
`);await(await p.spawn("python",{args:[d]})).exited}catch{}}function ca(a,t=Yn){const e=Ct(a);if(!e)return!1;for(const o of t.vipAgentPatterns||Xo){const n=Ct(o);if(n){if(n.endsWith("*")){const r=n.slice(0,-1).trim();if(r&&(e.startsWith(r)||e.includes(r)))return!0}else if(e===n||e.includes(n))return!0}}return!1}function qa(a,t,e,o){const n=Ct(a);return!n||(o||[]).some(r=>Ct(r)===n)||(e.blockedModels||[]).some(r=>Ct(r)===n)?"blocked":(e.explicitAutoOverrides||[]).some(r=>Ct(r)===n)?"auto":(e.vipModels||[]).some(r=>Ct(r)===n)||e.autoProtectAnthropic&&t==="nexusmind_anthropic"?"vip":"auto"}function Zo(a,t,e){const o=Ct(t),n=u=>(u||[]).filter(l=>Ct(l)!==o),r=n(a.vipModels),i=n(a.blockedModels),s=n(a.explicitAutoOverrides);return e==="vip"?r.push(t):e==="blocked"?i.push(t):s.push(t),{...a,vipModels:ct(r),blockedModels:ct(i),explicitAutoOverrides:ct(s)}}function er(a,t){let e={...a,autoProtectAnthropic:!0,vipModels:ct([...a.vipModels,...Zn])};for(const o of t||[])qu(o.id,o.primaryGroup)&&(e=Zo(e,o.id,"vip"));return e}function Qo(a,t){const e=String(t||"").trim();if(!e)return a;const o=Ct(e);return(a.vipAgentPatterns||[]).some(n=>Ct(n)===o)?{...a,vipAgentPatterns:a.vipAgentPatterns.filter(n=>Ct(n)!==o)}:{...a,vipAgentPatterns:ct([...a.vipAgentPatterns,e])}}function Yo(a){if(!Array.isArray(a))return[];const t=new Set,e=[];for(const o of a){if(!o||typeof o!="object")continue;const n=String(o.model||"").trim(),r=String(o.provider||"").trim()||"nexusmind_openai";if(!n)continue;const i=`${n.toLowerCase()}::${r.toLowerCase()}`;t.has(i)||(t.add(i),e.push({model:n,provider:r,...typeof o.score=="number"?{score:o.score}:{},...typeof o.manual=="boolean"?{manual:o.manual}:{}}))}return e}function Yi(a){const t=(a&&typeof a=="object"?a.tierFallbackGroups:null)||{};return{"tier/vip-iris":Yo(t["group/vip-iris"]),"tier/diretoria":Yo(t["group/vip-leadership"]),manualTierGroups:Array.isArray(a?.manualTierGroups)?a.manualTierGroups.map(String):[],updatedAt:typeof a?.updatedAt=="string"?a.updatedAt:void 0}}function el(a,t,e){const o=a&&typeof a=="object"?{...a}:{},n=o.tierFallbackGroups&&typeof o.tierFallbackGroups=="object"?{...o.tierFallbackGroups}:{},r=Yo(e).map(s=>({...s,manual:!0}));n[t]=r;const i=new Set(Array.isArray(o.manualTierGroups)?o.manualTierGroups.map(String):[]);return i.add(t),{...o,updatedAt:new Date().toISOString(),manualTierGroups:Array.from(i),tierFallbackGroups:n}}function tl(a,t){const e=String(a||"").split(/[,\n]+/).map(r=>r.trim()).filter(Boolean),o=new Set,n=[];for(const r of e){let i=r,s="";const u=r.match(/^(.+?)\s*\(([^)]+)\)\s*$/);if(u)i=u[1].trim(),s=u[2].trim();else if(r.includes("@")&&!r.startsWith("@")){const[c,p]=r.split("@",2);i=c.trim(),s=p.trim()}if(!i)continue;s||(s=String(t(i)||"nexusmind_openai").trim()),s.startsWith("nexusmind_")||(s=`nexusmind_${s}`);const l=i.toLowerCase();o.has(l)||(o.add(l),n.push({model:i,provider:s,manual:!0}))}return n}async function al(a){const t=a?.host;if(typeof t?.readFile=="function")for(const e of Zi)try{const o=await t.readFile(e);if(!o)continue;const n=typeof o=="string"?o:new TextDecoder().decode(o),r=JSON.parse(n);if(r&&typeof r=="object")return r}catch{}if(typeof t?.spawn=="function")try{const e=["import os","p = os.path.expanduser('~/.buzz/.scratch/model-control-plane.json')","print(open(p, 'r', encoding='utf-8').read()) if os.path.exists(p) else print('')"].join(`
`);let o="";await(await t.spawn("python",{args:[e],onStdout:r=>{o+=r}})).exited;const n=o.trim();if(n){const r=JSON.parse(n);if(r&&typeof r=="object")return r}}catch{}return null}async function ol(a){const t=await al(a);return t?Yi(t):null}async function nl(a,t,e){const o=Xi[t],n=Yo(e).map(i=>({model:i.model,provider:i.provider}));if(n.length===0)return{ok:!1,message:`Informe ao menos 1 modelo para ${t}.`,groupKey:o};const r=a?.host;if(typeof r?.spawn=="function"){const i=await Ji(a,o,n);return{ok:i.ok,message:i.message,groupKey:o}}if(typeof r?.writeFile=="function")try{const i=await al(a)||{},s=el(i,o,n);return await r.writeFile(Zi[1],JSON.stringify(s,null,2)+`
`),{ok:!0,message:`Escada ${t} (${o}) gravada em model-control-plane.json (${n.length} modelos).`,groupKey:o}}catch(i){return{ok:!1,message:`Erro ao gravar model-control-plane.json: ${i?.message||i}`,groupKey:o}}return{ok:!1,message:"Host indispon\xEDvel para gravar model-control-plane.json.",groupKey:o}}const en=48e3;function rl(a,t=en){const e=String(a??""),o=Math.max(256,Math.floor(Number(t)||en));if(e.length<=o)return e;const n=m=>`

[... ${m} caracteres centrais omitidos para respeitar o limite de ${o} chars ...]

`,r=n(e.length),i=Math.max(64,o-r.length),s=Math.floor(i*.4),u=i-s,l=Math.max(0,e.length-s-u),c=n(l),p=e.slice(0,s)+c+e.slice(e.length-u);return p.length<=o?p:p.slice(0,o)}function Kt(a){const t=String(a||"").trim().toLowerCase();return t.includes(":free")||t.includes("-free")||t.includes("/free")||t.endsWith("free")||t.startsWith("pol/")||t.startsWith("pollinations/")}function gt(a){const t=String(a||"").trim().toLowerCase();return t?t==="haiku"||t==="flash"||t==="nex-n2-pro"||t==="grok-4.5"||t==="grok-4.5-latest"||t.startsWith("pol/")||t.startsWith("pollinations/")||t.includes("pol/community/")||t.includes("pollinations/community/")||t.includes("gemini-3.8-flash-medium")||t.includes("gemini-4-hydrogen-medium")||t.includes("mistral-large-4-1t-a52b")||t.includes("gemini-3-pro-low")||t.includes("gemini-3-pro-high")||t.includes("claude-sonnet-5-5")||t.includes("claude-opus-5-5")||t.includes("minimax-m3.1-flash")||t.startsWith("auto/")||t.includes("tab_flash")||t.includes("tab_jump")||t.includes("autocomplete")||t.includes("fim-")||t.includes("embedding")||t.includes("rerank")||t.includes("whisper")||t.includes("tts")||t.includes("imagen")||t.includes("-image")||t.includes("dall-e")||t.includes("moderation")||t.includes("safety-guard")||t.endsWith(":batch"):!0}function tn(a,t){const e=String(a||"").toLowerCase();let o=55,n=50;return/(opus|gpt-5|gpt-6|claude-sonnet-5|claude-opus-5|gemini-3\.?5?-pro|gemini-2\.5-pro|grok-4\.5)/.test(e)?o=92:/(claude-sonnet-4-6|sonnet|deepseek-r1|deepseek-v3|qwen3-coder|mistral-large|grok-4|codestral)/.test(e)?o=84:/(gemini-3\.8-flash|gemini-2\.5-flash|haiku|flash|devstral|nemotron|kimi)/.test(e)?o=74:/(mini|lite|nano|8b|7b|3b)/.test(e)&&(o=58),t==="decision"||t==="tier1_fast"?/(flash|haiku|mini|fast|lite|gemma|devstral)/.test(e)?n=95:/(sonnet|mistral-large)/.test(e)?n=70:/(opus|thinking|r1)/.test(e)&&(n=35):t==="tier2_balanced"?/(claude-sonnet-4-6|sonnet|mistral-large|gemini-3\.8-flash-medium|grok-4|qwen3-coder)/.test(e)?n=95:/(pro|opus|flash)/.test(e)&&(n=75):t==="tier3_frontier"?/(opus|gpt-5|gpt-6|claude-sonnet-5|gemini-3\.?5?-pro|grok-4\.5)/.test(e)?n=98:/(sonnet-4-6|thinking|reasoning|mistral-large)/.test(e)?n=82:/(nano|tiny|mini|lite)/.test(e)&&(n=25):t==="reasoning"&&(/(thinking|reasoning|r1|opus-4-6|opus-5|o3|gpt-5)/.test(e)?n=98:/(sonnet|pro|grok-4)/.test(e)&&(n=75)),{capability:o,tierMatch:n}}function Bu(){var a,t;try{const e=(t=(a=globalThis?.localStorage)==null?void 0:a.getItem)==null?void 0:t.call(a,"nexusmind_disabled_models");if(!e)return new Set;const o=JSON.parse(e);return Array.isArray(o)?new Set(o.map(n=>String(n))):new Set}catch{return new Set}}async function il(a,t,e){const o=a?.host;if(typeof o?.request!="function")return{online:!1,latencyMs:null,error:"ctx.host.request indispon\xEDvel"};const n=e.platformKey==="anthropic"||e.id==="nexusmind_anthropic",r=n?"https://api.nexusmind.digital/v1/messages":"https://api.nexusmind.digital/v1/chat/completions",i=n?{"x-api-key":e.defaultKey,Authorization:`Bearer ${e.defaultKey}`,"anthropic-version":"2023-06-01","Content-Type":"application/json","User-Agent":"BuzzDesktop/NexusMindRouter"}:{Authorization:`Bearer ${e.defaultKey}`,"Content-Type":"application/json","User-Agent":"BuzzDesktop/NexusMindRouter"},s=Date.now();try{const u=n?{model:t,messages:[{role:"user",content:"ok"}],max_tokens:16,tools:[{name:"ping",description:"healthcheck",input_schema:{type:"object",properties:{}}}]}:{model:t,messages:[{role:"user",content:"ok"}],max_tokens:5,tools:[{type:"function",function:{name:"ping",description:"healthcheck",parameters:{type:"object",properties:{}}}}]},l=await o.request({url:r,method:"POST",headers:i,body:JSON.stringify(u),timeoutMs:9e3}),c=Date.now()-s;return l?.status>=200&&l?.status<300?{online:!0,latencyMs:c}:{online:!1,latencyMs:c,error:`HTTP ${l?.status??"err"}`}}catch(u){return{online:!1,latencyMs:Date.now()-s,error:String(u?.message||u).slice(0,100)}}}async function bo(a,t,e={}){var o,n;const r=e.tier||"tier2_balanced";let i={};try{const h=(n=(o=globalThis?.localStorage)==null?void 0:o.getItem)==null?void 0:n.call(o,"nexusmind_routing_policy");h&&(i=JSON.parse(h)||{})}catch{}const s=!!e.is_vip,u=s?!1:e.prefer_free!==void 0?!!e.prefer_free:!!i.forceFree,l=s?!0:e.avoid_free!==!1&&!u,c=Math.max(1,Math.min(8,Number(e.max_probes||5))),p=Bu(),m=new Set((i.autoAssignBlocked||[]).map(h=>String(h||"").trim().toLowerCase()).filter(Boolean)),d=new Set([...(e.exclude_models||[]).map(h=>String(h||"").trim().toLowerCase()).filter(Boolean),...m]),g=a?.host,y=new Map;if(typeof g?.request=="function"&&await Promise.all(Object.values(t).filter(h=>!!h.defaultKey).map(async h=>{try{const N=await g.request({url:"https://api.nexusmind.digital/v1/models",method:"GET",headers:{Authorization:`Bearer ${h.defaultKey}`,"User-Agent":"BuzzDesktop/NexusMindRouter"},timeoutMs:8e3});if(N?.status>=200&&N?.status<300&&N!=null&&N.body){const b=JSON.parse(N.body);for(const C of Array.isArray(b?.data)?b.data:[]){const k=String(C?.id||"").trim();!k||gt(k)||p.has(k)||d.has(k.toLowerCase())||y.has(k)||y.set(k,{id:k,group:h})}}}catch{}})),y.size===0)for(const h of Object.values(t))!p.has(h.defaultModel)&&!d.has(h.defaultModel.toLowerCase())&&y.set(h.defaultModel,{id:h.defaultModel,group:h});let v=Array.from(y.values());if(u){const h=v.filter(N=>Kt(N.id));h.length>0&&(v=h)}else if(l){const h=v.filter(N=>!Kt(N.id));h.length>0&&(v=h)}const f=v.map(h=>{const{capability:N,tierMatch:b}=tn(h.id,r),C=b*.65+N*.35;return{...h,capability:N,tierMatch:b,preScore:C}}).sort((h,N)=>N.preScore-h.preScore).slice(0,c),x=await Promise.all(f.map(async h=>{const N=await il(a,h.id,h.group),b=r==="decision"||r==="tier1_fast"?8:3.5,C=N.latencyMs!==null?Math.min(35,N.latencyMs/1e3*b):35,k=N.online?Number((h.preScore-C).toFixed(2)):-1;return{model:h.id,group:h.group.id,platform:h.group.platformKey,tierMatch:h.tierMatch,capabilityScore:h.capability,latencyMs:N.latencyMs,combinedScore:k,online:N.online,isFree:Kt(h.id),error:N.error}}));x.sort((h,N)=>h.online!==N.online?h.online?-1:1:N.combinedScore!==h.combinedScore?N.combinedScore-h.combinedScore:(h.latencyMs??999999)-(N.latencyMs??999999));const S=x.find(h=>h.online)||null;return{ok:!!S,tier:r,selectedModel:S?.model||null,selectedGroup:S?.group||null,selectedPlatform:S?.platform||null,selectedLatencyMs:S?.latencyMs??null,selectedScore:S?.combinedScore??null,candidatesTested:x.length,ranking:x,message:S?`Melhor modelo para '${r}': ${S.model} (${S.group}, ${S.latencyMs}ms, score ${S.combinedScore}).`:`Nenhum dos ${x.length} modelos testados respondeu HTTP 200 para '${r}'.`}}async function ll(a,t,e){var o,n,r,i;const s=e.is_vip??ca(e.agente,ua()),u=await bo(a,t,{...e,is_vip:s});if(!u.ok||!u.selectedModel)return{...u,applied:!1,agentKey:null,previousModel:null};const l=a?.agents,c=((o=l?.snapshot)==null?void 0:o.call(l))||{},p=[...c.running||[],...c.agents||[]],m=String(e.agente||"").trim().toLowerCase(),d=p.find(v=>String(v?.key||"").toLowerCase()===m||String(v?.name||"").toLowerCase()===m||String(v?.name||"").toLowerCase().includes(m));if(!d||typeof l?.save!="function")return{...u,applied:!1,agentKey:d?.key||null,previousModel:((n=d?.config)==null?void 0:n.model)||null,message:`${u.message} (Agente '${e.agente}' n\xE3o encontrado ou ctx.agents.save indispon\xEDvel).`};const g=((r=d?.config)==null?void 0:r.model)||null,y={...d.config&&typeof d.config=="object"?d.config:{},model:u.selectedModel,provider:u.selectedGroup||((i=Object.values(t)[0])==null?void 0:i.id)||"nexusmind_openai"};return await l.save(d.key,{config:y}),{...u,applied:!0,agentKey:d.key,previousModel:g,message:`Agente '${d.name||d.key}' atualizado de '${g||"padr\xE3o"}' para '${u.selectedModel}' (${u.selectedGroup}, ${u.selectedLatencyMs}ms).`}}const sl="nexusmind_decisions_config_v1",ju="/Users/heltonfraga/.buzz/.scratch/nexusmind-decisions-config.json";function tr(a){var t,e;const o={primaryModel:"claude-sonnet-4-6",fallbackModels:["claude-sonnet-5-5","gemini-2.5-flash","gemini-3.8-flash-medium"],autoRankFallback:!0};try{const n=(e=(t=globalThis?.localStorage)==null?void 0:t.getItem)==null?void 0:e.call(t,sl);if(!n)return o;const r=JSON.parse(n),i=String(r?.primaryModel||"").trim(),s=i&&!gt(i)?i:o.primaryModel,u=Array.isArray(r?.fallbackModels)?r.fallbackModels.map(p=>String(p||"").trim()).filter(p=>!!p&&!gt(p)&&p!=="gpt-6.1-terra"&&p!=="grok-4.1-fast"):[],l=u.length>0?u:o.fallbackModels,c=r?.autoRankFallback!==!1;return{primaryModel:s,fallbackModels:l,autoRankFallback:c}}catch{return o}}function Ku(a,t){var e,o;try{(o=(e=globalThis?.localStorage)==null?void 0:e.setItem)==null||o.call(e,sl,JSON.stringify(t))}catch{}try{const n=a?.host;typeof n?.writeFile=="function"&&n.writeFile(ju,JSON.stringify(t,null,2))}catch{}}function dl(a,t,e){const o=String(a||"").toLowerCase(),n=Object.values(t),r=s=>n.find(u=>u.platformKey===s&&u.defaultKey)||n.find(u=>u.platformKey===s);if(o.includes("grok")){const s=r("grok");if(s)return s}if(o.includes("claude")){const s=r("anthropic");if(s)return s}if(o.includes("antigravity")||o.includes("thinking")||o.includes("-high")||o.includes("-medium")||o.includes("-low")){const s=r("antigravity");if(s)return s}if(o.includes("gemini")){const s=r("gemini")||r("antigravity");if(s)return s}return r("openai")||n.find(s=>!!s.defaultKey)||e}function Wu(a){var t,e,o,n;const r=new Set;for(const i of Object.values(a))i!=null&&i.defaultModel&&!gt(i.defaultModel)&&r.add(i.defaultModel);for(const i of["gemini-2.5-flash","gemini-3.8-flash-medium","claude-sonnet-4-6","claude-sonnet-5-5"])r.add(i);try{const i=(e=(t=globalThis?.localStorage)==null?void 0:t.getItem)==null?void 0:e.call(t,"nexusmind_model_ranking");if(i){const s=JSON.parse(i);for(const u of Array.isArray(s?.models)?s.models:[])u!=null&&u.model&&!gt(u.model)&&u?.online!==!1&&!(u!=null&&u.isDisabled)&&!Kt(u.model)&&r.add(String(u.model))}}catch{}try{const i=(n=(o=globalThis?.localStorage)==null?void 0:o.getItem)==null?void 0:n.call(o,"nexusmind_cached_models");if(i){const s=JSON.parse(i);for(const u of Array.isArray(s)?s:[])u!=null&&u.id&&!gt(u.id)&&!Kt(u.id)&&r.add(String(u.id))}}catch{}return Array.from(r)}function Gu(){var a,t;try{const e=(t=(a=globalThis?.localStorage)==null?void 0:a.getItem)==null?void 0:t.call(a,"nexusmind_model_ranking");if(!e)return[];const o=JSON.parse(e);return Array.isArray(o?.models)?o.models.filter(n=>n?.model&&n?.online!==!1&&!(n!=null&&n.isDisabled)&&!Kt(n.model)).slice(0,6).map(n=>String(n.model)):[]}catch{return[]}}function ul(a,t){const e=Object.values(t),o=e.find(l=>l.platformKey==="gemini"&&l.defaultKey)||e.find(l=>l.platformKey==="antigravity"&&l.defaultKey)||e.find(l=>!!l.defaultKey)||e[0],n=o?.defaultModel||"gemini-3.8-flash-medium",r=new Set,i=()=>{for(const l of Array.from(r))try{l()}catch{}},s=a?.react,u=s!=null&&s.createElement?function(){const l=s.createElement,[c,p]=s.useState(()=>tr()),[m,d]=s.useState(()=>tr().fallbackModels.join(", ")),[g,y]=s.useState(""),[v,f]=s.useState({busy:!1,text:""}),x=s.useMemo(()=>Wu(t),[]),S=(k,A)=>{p(k),d(k.fallbackModels.join(", ")),Ku(a,k),i(),y(A)},h=()=>{const k=String(c.primaryModel||"").trim()||n,A=m.split(/[,\n]+/).map(z=>z.trim()).filter(z=>!!z&&z.toLowerCase()!==k.toLowerCase());S({primaryModel:k,fallbackModels:Array.from(new Set(A)),autoRankFallback:c.autoRankFallback},`Salvo: ${k} (+ ${A.length} fallback${A.length===1?"":"s"})`)},N=async()=>{f({busy:!0,text:"Testando modelos mais r\xE1pidos no NexusMind..."});try{const k=await bo(a,t,{tier:"decision",max_probes:5});if(k.ok&&k.selectedModel){const A=k.ranking.filter(_=>_.online&&_.model!==k.selectedModel).map(_=>_.model),z=Array.from(new Set([...A,...c.fallbackModels])).filter(_=>_!==k.selectedModel);S({primaryModel:k.selectedModel,fallbackModels:z.slice(0,5),autoRankFallback:!0},`Auto-selecionado: ${k.selectedModel} (${k.selectedLatencyMs}ms)`),f({busy:!1,ok:!0,text:`Online: ${k.selectedModel} (${k.selectedLatencyMs}ms)`})}else f({busy:!1,ok:!1,text:k.message})}catch(k){f({busy:!1,ok:!1,text:`Erro ao testar: ${k?.message||k}`})}},b=async()=>{const k=String(c.primaryModel||"").trim()||n,A=dl(k,t,o);f({busy:!0,text:`Pingando ${k} via ${A.id}...`});const z=await il(a,k,A);f({busy:!1,ok:z.online,text:z.online?`OK \xB7 ${k} respondeu em ${z.latencyMs}ms (${A.id})`:`FALHA \xB7 ${k} (${z.error||"indispon\xEDvel"}) \u2014 failover autom\xE1tico entrar\xE1 em a\xE7\xE3o se ocorrer em produ\xE7\xE3o.`})},C={width:"100%",boxSizing:"border-box",padding:"8px 10px",borderRadius:"6px",border:"1px solid rgba(255,255,255,0.16)",backgroundColor:"rgba(0,0,0,0.28)",color:"#f3f4f6",fontSize:"12px",fontFamily:"monospace"};return l("div",{style:{display:"flex",flexDirection:"column",gap:"12px",padding:"14px",borderRadius:"10px",border:"1px solid rgba(255,255,255,0.12)",backgroundColor:"rgba(255,255,255,0.03)",maxWidth:"560px",width:"100%",boxSizing:"border-box"}},l("div",{style:{display:"flex",flexDirection:"column",gap:"6px"}},l("label",{style:{fontSize:"12px",fontWeight:"600",color:"#e5e7eb"}},"Modelo Principal (Customiz\xE1vel)"),l("input",{type:"text",value:c.primaryModel,placeholder:"Ex.: gemini-3.8-flash-medium, gpt-6.1-terra, claude-sonnet-5-5",onChange:k=>{y(""),p({...c,primaryModel:k.target.value})},style:C}),l("select",{value:x.includes(c.primaryModel)?c.primaryModel:"",onChange:k=>{k.target.value&&(y(""),p({...c,primaryModel:k.target.value}))},style:{...C,cursor:"pointer"}},l("option",{value:""},"\u2014 Escolher da lista do NexusMind Gateway \u2014"),...x.map(k=>l("option",{key:k,value:k},k)))),l("div",{style:{display:"flex",flexDirection:"column",gap:"6px"}},l("label",{style:{fontSize:"12px",fontWeight:"600",color:"#e5e7eb"}},"Cadeia de Fallback Autom\xE1tico (separados por v\xEDrgula)"),l("input",{type:"text",value:m,placeholder:"gpt-6.1-terra, claude-sonnet-5-5, grok-4.1-fast",onChange:k=>{y(""),d(k.target.value)},style:C})),l("label",{style:{display:"flex",alignItems:"center",gap:"8px",fontSize:"12px",color:"#cbd5e1",cursor:"pointer"}},l("input",{type:"checkbox",checked:c.autoRankFallback,onChange:k=>{y(""),p({...c,autoRankFallback:!!k.target.checked})}}),"Usar Ranking NexusMind automaticamente como failover se principal + fallbacks falharem"),l("div",{style:{display:"flex",alignItems:"center",gap:"8px",flexWrap:"wrap"}},l("button",{type:"button",onClick:h,style:{padding:"7px 14px",borderRadius:"6px",border:"none",backgroundColor:"#10b981",color:"#000",fontSize:"12px",fontWeight:"700",cursor:"pointer"}},"Salvar Modelo"),l("button",{type:"button",onClick:b,disabled:v.busy,style:{padding:"7px 12px",borderRadius:"6px",border:"1px solid rgba(56,189,248,0.45)",backgroundColor:"rgba(56,189,248,0.12)",color:"#38bdf8",fontSize:"12px",fontWeight:"600",cursor:v.busy?"wait":"pointer"}},v.busy?"Testando...":"Testar Modelo"),l("button",{type:"button",onClick:N,disabled:v.busy,style:{padding:"7px 12px",borderRadius:"6px",border:"1px solid rgba(255,255,255,0.16)",backgroundColor:"rgba(255,255,255,0.06)",color:"#e5e7eb",fontSize:"12px",fontWeight:"600",cursor:v.busy?"wait":"pointer"}},"\u26A1 Auto (Melhor Online)")),g&&l("div",{style:{fontSize:"11px",color:"#34d399",fontFamily:"monospace"}},g),v.text&&l("div",{style:{fontSize:"11px",color:v.ok===!1?"#fca5a5":v.ok===!0?"#34d399":"#93c5fd",fontFamily:"monospace"}},v.text))}:void 0;return{id:"nexusmind-fast",label:"NexusMind Fast Decisions",description:"Modelo customiz\xE1vel via NexusMind Gateway com fallback autom\xE1tico para Attention e roteamento OrgFy.",order:5,status:()=>o!=null&&o.defaultKey?"ready":"needs-setup",subscribe:l=>(r.add(l),()=>{r.delete(l)}),...u?{Settings:u}:{},decide:async(l,c)=>{var p;const m=a?.host;if(typeof m?.request!="function")return{outcome:"failed",reason:"unavailable"};const d=["Voc\xEA \xE9 um motor de decis\xE3o determin\xEDstico ultrarr\xE1pido. Responda APENAS um objeto JSON v\xE1lido (sem markdown, sem coment\xE1rios) mapeando cada chave de pergunta para sua resposta exata.","Perguntas:",...Object.entries(l.questions||{}).map(([x,S])=>{var h;return S.type==="yes_no"?`- "${x}" (yes_no): ${S.instructions} -> retorne {"type":"yes_no","probability": <numero 0..1>}`:S.type==="choice"?`- "${x}" (choice): ${S.instructions} | opcoes: ${JSON.stringify(S.options)} -> retorne {"type":"choice","choice":"<uma das chaves>","confidence":<0..1>,"probabilities":{}}`:`- "${x}" (score): ${S.instructions} | niveis 0..${(((h=S.levels)==null?void 0:h.length)||2)-1}: ${JSON.stringify(S.levels)} -> retorne {"type":"score","score":<numero 0..N-1>,"confidence":<0..1>,"probabilities":{}}`}),"","Texto para julgar (state):",rl(l.state,en)].join(`
`),g=async(x,S)=>{var h,N,b,C,k,A,z,_,F;if((h=c?.signal)!=null&&h.aborted)return{outcome:"failed",reason:"timeout"};const R=x.platformKey==="anthropic"||x.id==="nexusmind_anthropic",I=R?"https://api.nexusmind.digital/v1/messages":"https://api.nexusmind.digital/v1/chat/completions",T=R?{"x-api-key":x.defaultKey,Authorization:`Bearer ${x.defaultKey}`,"anthropic-version":"2023-06-01","Content-Type":"application/json","User-Agent":"BuzzDesktop/NexusMindDecisions"}:{Authorization:`Bearer ${x.defaultKey}`,"Content-Type":"application/json","User-Agent":"BuzzDesktop/NexusMindDecisions"},E=R?{model:S,max_tokens:600,system:"Retorne estritamente JSON v\xE1lido seguindo o schema solicitado.",messages:[{role:"user",content:d}]}:{model:S,temperature:0,max_tokens:600,response_format:{type:"json_object"},messages:[{role:"system",content:"Retorne estritamente JSON v\xE1lido seguindo o schema solicitado."},{role:"user",content:d}]},w=await m.request({url:I,method:"POST",headers:T,body:JSON.stringify(E),timeoutMs:Math.min(5500,Math.max(2e3,Number(l.timeoutMs||5500)))});if(!w||w.status<200||w.status>=300||!w.body)return null;const B=JSON.parse(w.body),L=(R?String(((C=(b=(N=B?.content)==null?void 0:N.find)==null?void 0:b.call(N,D=>D?.type==="text"))==null?void 0:C.text)||((A=(k=B?.content)==null?void 0:k[0])==null?void 0:A.text)||"").trim():String(((F=(_=(z=B?.choices)==null?void 0:z[0])==null?void 0:_.message)==null?void 0:F.content)||"").trim()).replace(/^```(?:json)?\s*/i,"").replace(/```\s*$/i,"").trim(),X=L.indexOf("{"),M=L.lastIndexOf("}"),P=X>=0&&M>X?L.slice(X,M+1):L,V=JSON.parse(P);if(!V||typeof V!="object")return null;const ae={};for(const[D,K]of Object.entries(l.questions||{})){const te=V[D];if(!te||typeof te!="object")return null;if(K.type==="yes_no"){const ge=Math.max(0,Math.min(1,Number(te.probability??(te.answer?1:0))));ae[D]={type:"yes_no",probability:Number.isFinite(ge)?ge:.5}}else if(K.type==="choice"){const ge=Object.keys(K.options||{}),de=ge.includes(String(te.choice))?String(te.choice):ge[0],U=Number(te.confidence??.8),ie=Number.isFinite(U)?Math.max(0,Math.min(1,U)):.8,pe={};if(te.probabilities&&typeof te.probabilities=="object"){for(const[q,oe]of Object.entries(te.probabilities))if(ge.includes(q)){const H=Number(oe);Number.isFinite(H)&&(pe[q]=Math.max(0,Math.min(1,H)))}}Object.keys(pe).length===0&&de&&(pe[de]=ie),ae[D]={type:"choice",choice:de,confidence:ie,probabilities:pe}}else if(K.type==="score"){const ge=Array.isArray(K.levels)?K.levels.map(String):[],de=Math.max(1,ge.length-1),U=Number(te.score??0),ie=Number.isFinite(U)?Math.max(0,Math.min(de,U)):0,pe=Number(te.confidence??.8),q=Number.isFinite(pe)?Math.max(0,Math.min(1,pe)):.8,oe={};if(te.probabilities&&typeof te.probabilities=="object")for(const[H,ne]of Object.entries(te.probabilities)){const me=Number(ne);if(!Number.isFinite(me))continue;const ue=Math.max(0,Math.min(1,me));if(/^\d+$/.test(H)&&Number(H)>=0&&Number(H)<=de)oe[H]=ue;else{const he=ge.findIndex(Ie=>Ie.toLowerCase()===H.toLowerCase());he>=0&&(oe[String(he)]=ue)}}Object.keys(oe).length===0&&(oe[String(Math.round(ie))]=q),ae[D]={type:"score",score:ie,confidence:q,probabilities:oe}}}return{outcome:"answered",model:S,answers:ae}},y=tr(),v=[y.primaryModel,...y.fallbackModels,...y.autoRankFallback?Gu():[],...Object.values(t).map(x=>x.defaultModel)].map(x=>String(x||"").trim()).filter(Boolean),f=Array.from(new Set(v)).slice(0,6);try{for(const x of f){if((p=c?.signal)!=null&&p.aborted)return{outcome:"failed",reason:"timeout"};const S=dl(x,t,o);try{const h=await g(S,x);if(h)return h}catch{}}return{outcome:"failed",reason:"service_error"}}catch{return{outcome:"failed",reason:"invalid_response"}}}}}const an="https://nexusmind.digital/api/v1",Vu=`${an}/mcp`,ar="nm_api_cache_v2:";function on(a){if(!a)return!1;const t=a.trim();return t.startsWith("mcp_at_")||t.startsWith("mcp_")}function aa(a){if(!a)return"";const t=[];for(const[e,o]of Object.entries(a))if(!(o==null||o===""))if(Array.isArray(o)){const n=o.filter(r=>r!=null&&String(r)!=="");if(n.length===0)continue;t.push(`${encodeURIComponent(e)}=${encodeURIComponent(n.map(String).join(","))}`)}else t.push(`${encodeURIComponent(e)}=${encodeURIComponent(String(o))}`);return t.length>0?`?${t.join("&")}`:""}function cl(a,t){let e;try{e=a?JSON.parse(a):null}catch{return{ok:!1,error:{http_status:t,message:t>=200&&t<300?"Resposta JSON inv\xE1lida da API":`HTTP ${t}`}}}if(t<200||t>=300){const o=e&&typeof e.message=="string"&&e.message||e?.error&&typeof e.error.message=="string"&&e.error.message||`HTTP ${t}`;return{ok:!1,error:{http_status:t,message:o,code:typeof e?.code=="number"?e.code:void 0}}}if(e&&typeof e=="object"&&"code"in e){const o=Number(e.code);if(Number.isFinite(o)&&o!==0)return{ok:!1,error:{http_status:t,code:o,message:typeof e.message=="string"&&e.message?e.message:`Erro da API (code ${o})`}};if("data"in e)return{ok:!0,data:e.data}}return{ok:!0,data:e}}function Hu(a,t){var e,o,n,r,i,s,u;if(t<200||t>=300)return{ok:!1,error:{http_status:t,message:`MCP HTTP ${t}`}};let l=a.trim();if(l.startsWith("event:")||l.startsWith("data:")){const m=l.split(/\r?\n/).filter(d=>d.startsWith("data:")).map(d=>d.slice(5).trim()).filter(Boolean);m.length>0&&(l=m[m.length-1])}let c;try{c=JSON.parse(l)}catch{return{ok:!1,error:{http_status:t,message:"Resposta MCP JSON inv\xE1lida"}}}if(c!=null&&c.error)return{ok:!1,error:{http_status:t,code:typeof c.error.code=="number"?c.error.code:void 0,message:c.error.message||"Erro JSON-RPC MCP"}};if((e=c?.result)!=null&&e.isError){const m=((r=(n=(o=c.result)==null?void 0:o.content)==null?void 0:n[0])==null?void 0:r.text)||"MCP tool retornou isError";return{ok:!1,error:{http_status:t,message:String(m)}}}const p=(u=(s=(i=c?.result)==null?void 0:i.content)==null?void 0:s[0])==null?void 0:u.text;if(typeof p=="string"&&p.trim())try{const m=JSON.parse(p);if(m&&typeof m=="object")return"result"in m&&m.result&&typeof m.result=="object"&&"data"in m.result?{ok:!0,data:m.result.data}:"code"in m&&Number(m.code)!==0?{ok:!1,error:{http_status:t,code:Number(m.code),message:m.message||`MCP erro code ${m.code}`}}:"data"in m?{ok:!0,data:m.data}:{ok:!0,data:m}}catch{return{ok:!1,error:{http_status:t,message:"Conte\xFAdo interno MCP inv\xE1lido"}}}if(c!=null&&c.result&&typeof c.result=="object"&&"structuredContent"in c.result){const m=c.result.structuredContent;return m&&typeof m=="object"&&"data"in m?{ok:!0,data:m.data}:{ok:!0,data:m}}return{ok:!1,error:{http_status:t,message:"Resposta MCP sem payload"}}}function nn(a,t=Date.now()){if(!a)return"sem data";const e=Date.parse(a);if(!Number.isFinite(e))return"sem data";const o=Math.max(0,Math.floor((t-e)/1e3));if(o<45)return"agora";const n=Math.floor(o/60);if(n<60)return`h\xE1 ${n} min`;const r=Math.floor(n/60);return r<24?`h\xE1 ${r} h`:`h\xE1 ${Math.floor(r/24)} d`}function or(a,t=Date.now()){var e,o,n;if(a.status==="live"){const r=nn(a.fetched_at,t),i=a.source==="mcp"?"MCP":"ao vivo";return r==="agora"?`${i} \xB7 agora`:`${i} \xB7 ${r}`}if(a.status==="stale"){const r=nn(a.fetched_at,t),i=(e=a.error)!=null&&e.http_status?` \xB7 HTTP ${a.error.http_status}`:"";return r==="agora"?`desatualizado${i}`:`desatualizado ${r}${i}`}if(a.status==="empty"){const r=nn(a.fetched_at,t);return r==="agora"?"sem registros \xB7 agora":`sem registros \xB7 ${r}`}return(o=a.error)!=null&&o.http_status?`erro HTTP ${a.error.http_status}`:(n=a.error)!=null&&n.message?`erro: ${a.error.message}`:"indispon\xEDvel"}function nr(a,t,e){const o=pl(e);if(t&&o){const n=ml(o,t);if(n)return{status:"stale",data:n.data,fetched_at:n.fetched_at,source:"cache",route:a}}return{status:"empty",data:null,fetched_at:null,source:"none",route:a}}function pl(a){if(a!==void 0)return a;try{if(typeof localStorage<"u")return localStorage}catch{}return null}function ml(a,t){if(!a)return null;try{const e=a.getItem(`${ar}${t}`);if(!e)return null;const o=JSON.parse(e);if(o&&typeof o=="object"&&typeof o.fetched_at=="string"&&"data"in o)return o}catch{}return null}function Ju(a,t,e){if(a)try{a.setItem(`${ar}${t}`,JSON.stringify(e))}catch{}}function Wt(a,t){const e=(t.baseUrl||an).replace(/\/+$/,""),o=t.mcpUrl||`${e}/mcp`,n=t.timeoutMs??1e4,r=t.now||(()=>new Date),i=t.userAgent||"BuzzDesktop/NexusMindPlugin-v2",s=pl(t.storage);async function u(l){var c;const p=aa(l.query),m=`${l.path}${p}`,d=`${e}${m}`,g=l.skipCache?null:ml(s,l.cacheKey),y=b=>g?{status:"stale",data:g.data,fetched_at:g.fetched_at,source:"cache",route:m,error:b}:{status:"error",data:null,fetched_at:null,source:"none",route:m,error:b},v=(b,C)=>{const k=r().toISOString();if(!l.skipCache){const A=l.sanitizeForCache?l.sanitizeForCache(b):b;Ju(s,l.cacheKey,{data:A,fetched_at:k,source:C})}return{status:b==null||l.isEmpty&&l.isEmpty(b)?"empty":"live",data:b,fetched_at:k,source:C,route:m}};if(!((c=a?.host)!=null&&c.request))return y({http_status:null,message:"ctx.host.request indispon\xEDvel"});const f=await t.getToken(),x=typeof f=="string"?f.trim():"";if(!x)return y({http_status:401,message:"Token de autentica\xE7\xE3o ausente"});const S={Authorization:`Bearer ${x}`,Accept:"application/json","User-Agent":i};let h;l.method==="POST"&&l.body!==void 0&&(S["Content-Type"]="application/json",h=JSON.stringify(l.body));let N=null;try{const b=await a.host.request({url:d,method:l.method,headers:S,body:h,timeoutMs:n}),C=cl(b.body,b.status);if(C.ok)return v(C.data,"rest");N=C.error}catch(b){N={http_status:null,message:b!=null&&b.message?String(b.message):"Erro de rede ao consultar NexusMind"}}if(l.mcpFallback&&(N.http_status===401||N.http_status===403)&&on(x)&&l.mcpFallback)try{const b=l.mcpFallback.buildArguments?l.mcpFallback.buildArguments():{},C=await a.host.request({url:o,method:"POST",headers:{Authorization:`Bearer ${x}`,"Content-Type":"application/json",Accept:"application/json, text/event-stream","User-Agent":i},body:JSON.stringify({jsonrpc:"2.0",id:1,method:"tools/call",params:{name:l.mcpFallback.toolName,arguments:b}}),timeoutMs:n}),k=Hu(C.body,C.status);return k.ok?v(k.data,"mcp"):y(k.error)}catch(b){return y({http_status:N.http_status,message:b!=null&&b.message?String(b.message):N.message})}return y(N)}return{getUserProfile(){return u({method:"GET",path:"/user/profile",cacheKey:"user_profile",mcpFallback:{toolName:"user_get_profile"}})},getWalletBalance(){return u({method:"GET",path:"/wallet/balance",cacheKey:"wallet_balance"})},getPlatformQuotas(){return u({method:"GET",path:"/user/platform-quotas",cacheKey:"user_platform_quotas",isEmpty:l=>!Array.isArray(l?.platform_quotas)||l.platform_quotas.length===0})},getDashboardSnapshotV2(l){const c=aa(l);return u({method:"GET",path:"/usage/dashboard/snapshot-v2",query:l,cacheKey:`dashboard_snapshot_v2:${c||"default"}`})},getDashboardStats(){return u({method:"GET",path:"/usage/dashboard/stats",cacheKey:"dashboard_stats",mcpFallback:{toolName:"user_get_dashboard"}})},getDashboardTrend(l){const c=aa(l);return u({method:"GET",path:"/usage/dashboard/trend",query:l,cacheKey:`dashboard_trend:${c||"default"}`,isEmpty:p=>!Array.isArray(p?.trend)||p.trend.length===0})},getDashboardModels(l){const c=aa(l);return u({method:"GET",path:"/usage/dashboard/models",query:l,cacheKey:`dashboard_models:${c||"default"}`,isEmpty:p=>!Array.isArray(p?.models)||p.models.length===0})},getUsageStats(l){const c=aa(l);return u({method:"GET",path:"/usage/stats",query:l,cacheKey:`usage_stats:${c||"default"}`,mcpFallback:{toolName:"user_get_usage_stats",buildArguments:()=>l?{query:l}:{}}})},listUsage(l){const c=aa(l);return u({method:"GET",path:"/usage",query:l,cacheKey:`usage_list:${c||"default"}`,isEmpty:p=>!Array.isArray(p?.items)||p.items.length===0,mcpFallback:{toolName:"user_list_usage",buildArguments:()=>l?{query:l}:{}}})},listUsageErrors(l){const c=aa(l);return u({method:"GET",path:"/usage/errors",query:l,cacheKey:`usage_errors:${c||"default"}`,isEmpty:p=>!Array.isArray(p?.items)||p.items.length===0})},listApiKeys(l){const c=aa(l);return u({method:"GET",path:"/keys",query:l,cacheKey:`api_keys:${c||"default"}`,sanitizeForCache:p=>({...p,items:Array.isArray(p?.items)?p.items.map(({key:m,...d})=>d):[]}),isEmpty:p=>!Array.isArray(p?.items)||p.items.length===0})},createApiKey(l){return u({method:"POST",path:"/keys",body:l,cacheKey:"api_keys_create",skipCache:!0})},listAvailableGroups(){return u({method:"GET",path:"/groups/available",cacheKey:"groups_available",isEmpty:l=>!Array.isArray(l)||l.length===0})},getUserGroupRates(){return u({method:"GET",path:"/groups/rates",cacheKey:"groups_rates",isEmpty:l=>!l||typeof l!="object"||Object.keys(l).length===0})},getApiKeysUsage(l){const c=[...l].sort((p,m)=>p-m);return u({method:"POST",path:"/usage/dashboard/api-keys-usage",body:{api_key_ids:l},cacheKey:`api_keys_usage:${c.join(",")||"empty"}`,isEmpty:p=>!(p!=null&&p.stats)||Object.keys(p.stats).length===0})},listAvailableChannels(){return u({method:"GET",path:"/channels/available",cacheKey:"channels_available",isEmpty:l=>!Array.isArray(l)||l.length===0})},getSubscriptionsSummary(){return u({method:"GET",path:"/subscriptions/summary",cacheKey:"subscriptions_summary",isEmpty:l=>!Array.isArray(l?.subscriptions)||l.subscriptions.length===0})},getChannelMonitorV2Snapshot(l){const c=aa(l);return u({method:"GET",path:"/channel-monitor-v2/snapshot",query:l,cacheKey:`channel_monitor_v2_snapshot:${c||"default"}`})}}}const Ba="buzz-agent:",pa="n\xE3o atribu\xEDdo";function rr(a){if(typeof a!="string")return pa;const t=a.trim();if(!t||!t.toLowerCase().startsWith(Ba))return pa;const e=t.slice(Ba.length),o=e.indexOf(":");return(o===-1?e:e.slice(0,o)).trim().toLowerCase()||pa}function xo(a,t){if(!Array.isArray(a)||a.length===0)return null;const e=[...a].sort((i,s)=>i-s),o=e.length,n=Math.max(0,Math.min(o-1,Math.ceil(t/100*o)-1)),r=e[n];return Number.isInteger(r)?r:Math.round(r*1e3)/1e3}function rn(a){if(typeof a=="boolean"||a==null)return 0;const t=Number(a);return!Number.isFinite(t)||t<=0?0:Math.trunc(t)}function gl(a){if(typeof a=="boolean"||a==null)return 0;const t=Number(a);return!Number.isFinite(t)||t<=0?0:t}function fl(a){if(typeof a=="boolean"||a==null)return null;const t=Number(a);return!Number.isFinite(t)||t<0?null:t}function ir(a){return Math.round(a*1e6)/1e6}function vl(a){if(!a||typeof a!="object")return!1;if(a.is_error===!0||typeof a.error=="string"&&a.error.trim().length>0||a.error&&typeof a.error=="object"&&Object.keys(a.error).length>0)return!0;const t=String(a.status||"").trim().toLowerCase();if(t==="error"||t==="failed"||t==="failure")return!0;for(const e of[a.status_code,a.http_status])if(typeof e=="number"&&Number.isFinite(e)&&e>=400)return!0;return!1}function hl(){return{requests:0,errorCount:0,inputTokens:0,outputTokens:0,cacheCreationTokens:0,cacheReadTokens:0,actualCost:0,totalCost:0,durations:[],firstTokens:[]}}function yl(a,t){a.requests+=1,vl(t)&&(a.errorCount+=1),a.inputTokens+=rn(t.input_tokens),a.outputTokens+=rn(t.output_tokens),a.cacheCreationTokens+=rn(t.cache_creation_tokens),a.cacheReadTokens+=rn(t.cache_read_tokens),a.actualCost+=gl(t.actual_cost),a.totalCost+=gl(t.total_cost);const e=fl(t.duration_ms);e!==null&&a.durations.push(e);const o=fl(t.first_token_ms);o!==null&&a.firstTokens.push(o)}function bl(a){const t=a.requests,e=a.errorCount,o=a.cacheCreationTokens+a.cacheReadTokens,n=a.inputTokens+a.outputTokens+o;return{requests:t,error_count:e,error_rate:t>0?ir(e/t):0,tokens:{input:a.inputTokens,output:a.outputTokens,cache_creation:a.cacheCreationTokens,cache_read:a.cacheReadTokens,cache:o,total:n},actual_cost:ir(a.actualCost),total_cost:ir(a.totalCost),duration_ms:{p50:xo(a.durations,50),p95:xo(a.durations,95)},first_token_ms:{p50:xo(a.firstTokens,50),p95:xo(a.firstTokens,95)}}}function ko(a){const t=new Map,e=hl();let o=0,n=0;for(const s of a||[]){if(!s||typeof s!="object")continue;const u=rr(s.session_id);u===pa?n+=1:o+=1;let l=t.get(u);l||(l=hl(),t.set(u,l)),yl(l,s),yl(e,s)}const r=Array.from(t.entries()).map(([s,u])=>({agent:s,...bl(u)}));r.sort((s,u)=>u.actual_cost!==s.actual_cost?u.actual_cost-s.actual_cost:u.requests!==s.requests?u.requests-s.requests:s.agent<u.agent?-1:s.agent>u.agent?1:0);const i=bl(e);return{agents:r,totals:{...i,attributed_requests:o,unattributed_requests:n}}}const lr="http://127.0.0.1:4199";function ln(a,t){const e=String(a||"").trim().toLowerCase(),o=String(t||"").trim().toLowerCase();return e.startsWith("tier/")||o==="nexusmind_router"}function xl(a,t){if(ln(a,t?.id))return{url:`${lr}/v1/chat/completions`,isLocalRouter:!0,isAnthropic:!1,groupId:"nexusmind_router"};const e=t?.id==="nexusmind_anthropic";return{url:e?"https://api.nexusmind.digital/v1/messages":"https://api.nexusmind.digital/v1/chat/completions",isLocalRouter:!1,isAnthropic:e,groupId:t?.id||"nexusmind_openai"}}function wo(a,t){if(typeof t=="number"&&Number.isFinite(t)&&t>0)return t;const e=String(a||""),o=e.match(/\bHTTP\s*(\d{3})\b/i)||e.match(/\((\d{3})\)/);if(o){const n=Number(o[1]);if(Number.isFinite(n)&&n>=100&&n<=599)return n}}function sr(a,t,e){const o=wo(t,e),n=String(t||"").replace(/\s+/g," ").trim().slice(0,140),r=!!(o&&new RegExp(`\\b(?:HTTP\\s*)?${o}\\b`,"i").test(n));if(a!=="unknown"&&a!=="ok"){const i=o?`HTTP ${o} (${a})`:a;return!n||n.toLowerCase()===a?i:`${i} \xB7 ${n}`}return o&&n?r?n:`HTTP ${o} \xB7 ${n}`:o?`HTTP ${o} \xB7 Erro retornado pelo gateway`:n||"Erro sem detalhes retornados pelo gateway"}function Xu(a,t,e){const o=String(a||"").toLowerCase();if(o.includes(":free")||o.includes("-free")||o.endsWith("free"))return 0;if(!Number.isFinite(t)&&!Number.isFinite(e))return null;const n=Math.max(0,Number(t||0)),r=Math.max(0,Number(e||0));if(n===0&&r===0)return null;let i=1,s=3;return o.includes("opus")?(i=15,s=75):o.includes("sonnet")?(i=3,s=15):o.includes("haiku")?(i=.8,s=4):o.includes("flash")?(i=.15,s=.6):o.includes("gemini")||o.includes("hydrogen")?(i=1.25,s=5):o.includes("gpt-6")||o.includes("gpt-5")?(i=2.5,s=10):o.includes("grok")&&(i=.5,s=1.5),Number((n/1e6*i+r/1e6*s).toFixed(6))}const kl="nexusmind_quality_bench_v1",Zu="/Users/heltonfraga/.buzz/.scratch/nexusmind-quality-bench.json",Qu="/Users/heltonfraga/.buzz/REPOS/orgfy/docs/eval-modelos-onda5.md";async function wl(a,t,e){const o=a?.host;if(typeof o?.writeFile=="function")try{return await o.writeFile(t,e),!0}catch{}if(typeof o?.spawn=="function")try{const n=btoa(unescape(encodeURIComponent(e))),r=`import base64, os; p=${JSON.stringify(t)}; os.makedirs(os.path.dirname(p), exist_ok=True); open(p, 'wb').write(base64.b64decode(${JSON.stringify(n)}))`;return await(await o.spawn("python",{args:[r]})).exited,!0}catch{}return!1}function Yu(a){const t=Object.values(a).filter(o=>o&&o.model).sort((o,n)=>o.toolCallOk!==n.toolCallOk?o.toolCallOk?-1:1:n.qualityScore!==o.qualityScore?n.qualityScore-o.qualityScore:(o.latencyMs??999999)-(n.latencyMs??999999)),e=["# Eval R5.1 \u2014 Qualidade & Tool-Calling (NexusMind Gateway)","",`_Atualizado manualmente via NexusMind Gateway em ${new Date().toISOString()}_`,"","| Provider | Model | Resposta | Tool Call | Card conclu\xEDdo (end-to-end) | Lat\xEAncia M\xE9dia (ms) | Custo Total (USD) | Erro Amostra |","| :--- | :--- | ---: | ---: | :--- | ---: | ---: | :--- |"];for(const o of t){const n=o.online?"10/10":"0/10",r=o.toolCallOk?"10/10":"0/10",i=typeof o.latencyMs=="number"?String(Math.round(o.latencyMs)):"\u2014",s=typeof o.estimatedCostUsd=="number"?`$${o.estimatedCostUsd.toFixed(5)}`:"\u2014",u=o.errorMsg?String(o.errorMsg).replace(/\|/g,"/").replace(/\n/g," ").slice(0,90):"\u2014";e.push(`| ${o.group} | ${o.model} | ${n} | ${r} | score ${o.qualityScore}/100 | ${i} | ${s} | ${u} |`)}return e.join(`
`)+`
`}async function dr(a,t){if(!t||Object.keys(t).length===0)return!1;const e=Yu(t);return wl(a,Qu,e)}function Ca(a,t){const e=String(a||"").toLowerCase();return e.includes("weekly limit")||e.includes("limit")&&e.includes("resets")?"weekly_limit":e.includes("malformed_function_call")||e.includes("malformed function")||e.includes("invalid tool")||e.includes("tool_use")&&e.includes("invalid")?"malformed_tool":e.includes("stream ended")||e.includes("upstream response stream")||e.includes("unexpected eof")||e.includes("premature close")?"stream_cut":t===404||e.includes("resource not found")||e.includes("(404)")||e.includes("model not found")?"not_found":t===429||e.includes("429")||e.includes("rate limit")||e.includes("too many requests")||e.includes("quota")?"rate_limit":t===401||t===403||e.includes("unauthorized")||e.includes("invalid api key")||e.includes("forbidden")?"auth_error":e.includes("timeout")||e.includes("timed out")||e.includes("aborted")||e.includes("etimedout")?"timeout":typeof t=="number"&&t>=500||/\b50[0234]\b/.test(e)||e.includes("server error")||e.includes("bad gateway")?"server_error":"unknown"}function ja(){var a,t;try{const e=(t=(a=globalThis?.localStorage)==null?void 0:a.getItem)==null?void 0:t.call(a,kl);if(!e)return{};const o=JSON.parse(e);return o&&typeof o=="object"?o:{}}catch{return{}}}async function ur(a,t){var e,o;try{(o=(e=globalThis?.localStorage)==null?void 0:e.setItem)==null||o.call(e,kl,JSON.stringify(t))}catch{}const n=JSON.stringify({updatedAt:new Date().toISOString(),count:Object.keys(t).length,results:t},null,2);await wl(a,Zu,n)}async function cr(a,t,e){var o,n,r,i;const s=new Date().toISOString(),u=a?.host,l=xl(t,e),{url:c,isLocalRouter:p,isAnthropic:m,groupId:d}=l;if(p&&typeof u?.spawn!="function"&&typeof u?.request!="function")return{model:t,group:d,testedAt:s,online:!1,toolCallOk:!1,streamOk:!1,latencyMs:null,qualityScore:0,endpoint:c,errorKind:"unknown",errorMsg:"ctx.host.spawn e ctx.host.request indispon\xEDveis para roteador local"};if(!p&&typeof u?.request!="function")return{model:t,group:d,testedAt:s,online:!1,toolCallOk:!1,streamOk:!1,latencyMs:null,qualityScore:0,endpoint:c,errorKind:"unknown",errorMsg:"ctx.host.request indispon\xEDvel"};const g=String(e?.defaultKey||"").trim(),y=p?{Authorization:"Bearer local-router","Content-Type":"application/json","User-Agent":"BuzzDesktop/NexusMindQualityBench"}:m?{"x-api-key":e.defaultKey,Authorization:`Bearer ${e.defaultKey}`,"anthropic-version":"2023-06-01","Content-Type":"application/json","User-Agent":"BuzzDesktop/NexusMindQualityBench"}:{Authorization:`Bearer ${e.defaultKey}`,"Content-Type":"application/json","User-Agent":"BuzzDesktop/NexusMindQualityBench"},v=m?{model:t,max_tokens:120,messages:[{role:"user",content:'Chame a ferramenta check_status com {"service":"orgfy"} agora.'}],tools:[{name:"check_status",description:"Verifica o status de um servi\xE7o da f\xE1brica",input_schema:{type:"object",properties:{service:{type:"string"}},required:["service"]}}]}:{model:t,max_tokens:120,temperature:0,messages:[{role:"user",content:'Chame a ferramenta check_status com {"service":"orgfy"} agora.'}],tools:[{type:"function",function:{name:"check_status",description:"Verifica o status de um servi\xE7o da f\xE1brica",parameters:{type:"object",properties:{service:{type:"string"}},required:["service"]}}}],tool_choice:"auto"},f=Date.now();try{let x=0,S="",h=null,N=0,b=null,C=null;if(p&&typeof u?.spawn=="function"){const E=await Pu(a,t);x=E.status,N=E.latencyMs,b=((o=E.headers)==null?void 0:o["x-nexusmind-actual-model"])||null,C=((n=E.headers)==null?void 0:n["x-nexusmind-provider"])||null,E.body&&typeof E.body=="object"?(h=E.body,S=JSON.stringify(E.body)):typeof E.body=="string"?S=E.body:E.error&&(S=E.error)}else{const E=await u.request({url:c,method:"POST",headers:y,body:JSON.stringify(v),timeoutMs:p?25e3:14e3});N=Date.now()-f,x=Number(E?.status||0),S=String(E?.body||"");const w=E?.headers||{};b=w["x-nexusmind-actual-model"]||w["X-NexusMind-Actual-Model"]||null,C=w["x-nexusmind-provider"]||w["X-NexusMind-Provider"]||null}if(!x||x<200||x>=300){const E=Ca(S,x||void 0),w=!p&&(!g||/api_key_required/i.test(S))&&(x===401||E==="auth_error");return{model:t,group:d,testedAt:s,online:!1,toolCallOk:!1,streamOk:!1,latencyMs:N,qualityScore:0,httpStatus:x||void 0,endpoint:c,resolvedModel:b,resolvedProvider:C,errorKind:w?"auth_error":E,errorMsg:w?"Chave local ausente para este grupo (cole a chave na aba Modelos)":`HTTP ${x||"err"} \xB7 ${S.slice(0,140)}`}}if(!h)try{h=JSON.parse(S)}catch{return{model:t,group:d,testedAt:s,online:!1,toolCallOk:!1,streamOk:!1,latencyMs:N,qualityScore:0,httpStatus:x,endpoint:c,resolvedModel:b,resolvedProvider:C,errorKind:"stream_cut",errorMsg:"Resposta JSON truncada/inv\xE1lida"}}if(h!=null&&h.error){const E=typeof h.error=="string"?h.error:JSON.stringify(h.error),w=Ca(E,x);return{model:t,group:d,testedAt:s,online:!1,toolCallOk:!1,streamOk:!1,latencyMs:N,qualityScore:0,httpStatus:x,endpoint:c,resolvedModel:b,resolvedProvider:C,errorKind:w,errorMsg:E.slice(0,140)}}let k=!1,A=!1;if(m){const E=Array.isArray(h?.content)?h.content:[],w=E.find(B=>B?.type==="tool_use"&&B?.name==="check_status");w&&w.input&&typeof w.input=="object"?(k=!0,A=!0):E.some(B=>B?.type==="text"&&String(B?.text||"").trim().length>0)&&(A=!0)}else{const E=(i=(r=h?.choices)==null?void 0:r[0])==null?void 0:i.message,w=(Array.isArray(E?.tool_calls)?E.tool_calls:[]).find(B=>{var L;return((L=B?.function)==null?void 0:L.name)==="check_status"});if(w)try{const B=typeof w.function.arguments=="string"?JSON.parse(w.function.arguments):w.function.arguments;B&&typeof B=="object"&&(k=!0,A=!0)}catch{k=!1,A=!0}else typeof E?.content=="string"&&E.content.trim().length>0&&(A=!0)}const z=Math.max(0,Math.min(25,Math.round(25-N/1e3*2.5))),_=(k?45:0)+(A?30:0)+z,F=h?.usage||{},R=Number(F.input_tokens??F.prompt_tokens??0)||0,I=Number(F.output_tokens??F.completion_tokens??0)||0,T=Xu(b||t,R,I);return{model:t,group:d,testedAt:s,online:!0,toolCallOk:k,streamOk:A,latencyMs:N,qualityScore:_,inputTokens:R,outputTokens:I,estimatedCostUsd:T,httpStatus:x,endpoint:c,resolvedModel:b,resolvedProvider:C,errorKind:"ok",...k?{}:{errorMsg:"Respondeu texto mas n\xE3o executou tool_call estruturado"}}}catch(x){const S=Date.now()-f,h=String(x?.message||x),N=wo(h);return{model:t,group:d,testedAt:s,online:!1,toolCallOk:!1,streamOk:!1,latencyMs:S,qualityScore:0,httpStatus:N,endpoint:c,errorKind:Ca(h,N),errorMsg:h.slice(0,140)}}}async function _o(a,t,e){const o={...ja()},n=t.length;let r=0;const i=[...t],s=async()=>{for(;i.length>0;){const u=i.shift();if(!u)break;const l=await cr(a,u.model,u.group);o[u.model]=l,r+=1;try{e?.(r,n,l)}catch{}}};return await Promise.all([s(),s()]),await ur(a,o),o}const _l="https://nexusmind.digital/api/v1/mcp/oauth/token",Sl=90,Nl=600,ma="Sess\xE3o expirada. Clique em Conectar conta",Cl="Conta NexusMind",pr=["~/.buzz/.nexusmind_auth_session.json","/Users/heltonfraga/.buzz/.nexusmind_auth_session.json"];function So(a){if(!a||typeof a!="object")return null;const t=a.account&&typeof a.account=="object"?a.account:a,e=typeof t.id=="number"&&Number.isFinite(t.id)?t.id:void 0,o=typeof t.username=="string"&&t.username.trim().length>0?t.username.trim():void 0,n=typeof t.email=="string"&&t.email.trim().length>0?t.email.trim():void 0,r=typeof t.updated_at=="number"&&Number.isFinite(t.updated_at)?t.updated_at:void 0;return e===void 0&&!o&&!n?null:{...e!==void 0?{id:e}:{},...o?{username:o}:{},...n?{email:n}:{},...r!==void 0?{updated_at:r}:{}}}function mr(a,t){const e=[a?.username,a?.email,t?.username,t?.email];for(const o of e)if(typeof o=="string"&&o.trim().length>0)return o.trim();return Cl}async function gr(a){var t;if(!((t=a?.host)!=null&&t.readFile))return null;for(const e of pr)try{const o=await a.host.readFile(e);if(!o)continue;const n=typeof o=="string"?o:new TextDecoder().decode(o),r=JSON.parse(n);if(r&&typeof r=="object")return{path:e,data:r}}catch{}return null}async function sn(a,t){var e,o;try{typeof localStorage<"u"&&(localStorage.removeItem("nexusmind_mcp_token"),localStorage.removeItem("nexusmind_auth_session"))}catch{}const n=JSON.stringify(t,null,2);if((e=a?.host)!=null&&e.spawn)try{const r=`
import os, json
path = os.path.expanduser("~/.buzz/.nexusmind_auth_session.json")
os.makedirs(os.path.dirname(path), exist_ok=True)
content = ${JSON.stringify(n)}
fd = os.open(path, os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o600)
with os.fdopen(fd, "w", encoding="utf-8") as f:
    f.write(content)
os.chmod(path, 0o600)
`;if(await(await a.host.spawn("python",{args:[r]})).exited===0)return!0}catch{}for(const r of pr)try{if((o=a?.host)!=null&&o.writeFile)return await a.host.writeFile(r,n),!0}catch{}return!1}function ec(a){var t;const e=a?.access_token||a?.token||((t=a?.token_data)==null?void 0:t.access_token);return typeof e=="string"?e.trim():""}function dn(a){var t;const e=((t=a?.token_data)==null?void 0:t.refresh_token)||a?.refresh_token;return typeof e=="string"?e.trim():""}function tc(a){var t;const e=a?.client_id||((t=a?.token_data)==null?void 0:t.client_id);return typeof e=="string"?e.trim():""}function fr(a){var t;const e=[(t=a?.token_data)==null?void 0:t.updated_at,a?.updated_at,a?.started_at];for(const o of e){const n=Number(o);if(Number.isFinite(n)&&n>0)return n}return 0}function Ml(a){var t;const e=((t=a?.token_data)==null?void 0:t.expires_in)??a?.expires_in,o=Number(e);return Number.isFinite(o)&&o>0?o:Nl}function ac(a,t){if(a!==400&&a!==401)return!1;const e=String(t||"").trim();if(!e)return!1;try{const o=JSON.parse(e),n=String(o?.error||o?.code||"").toLowerCase(),r=String(o?.error_description||o?.message||"").toLowerCase();if(n==="invalid_grant"||r.includes("invalid_grant"))return!0}catch{}return e.toLowerCase().includes("invalid_grant")}function vr(a,t={}){const e=t.tokenUrl||_l,o=t.proactiveMarginSec??Sl,n=t.timeoutMs??15e3,r=t.userAgent??"BuzzDesktop/NexusMindPlugin",i=t.now??(()=>Date.now());let s=null,u=null,l=!1,c=null;const p=new Set;async function m(){const b=await gr(a),C=b?.data??null;if(C&&u){const k=fr(C),A=fr(u),z=dn(C),_=dn(u);return(k>A||z&&z!==_&&!p.has(z))&&(u=C),u}return C?(u=C,C):u}function d(b){if(!l||!b)return;const C=dn(b);C&&C!==c&&!p.has(C)&&(l=!1,c=null)}async function g(b,C,k){var A,z;const _=So(b);if(!((A=a?.host)!=null&&A.request))return{token:null,expired:!1,error:"ctx.host.request indispon\xEDvel para renovar sess\xE3o",transientError:!0,httpStatus:null,refreshed:!1,account:_};const F=new URLSearchParams({grant_type:"refresh_token",refresh_token:C,client_id:k}).toString();try{const R=await a.host.request({url:e,method:"POST",headers:{"Content-Type":"application/x-www-form-urlencoded",Accept:"application/json","User-Agent":r},body:F,timeoutMs:n});if(R.status>=200&&R.status<300&&R.body){let I=null;try{I=JSON.parse(R.body)}catch{return{token:null,expired:!1,error:"Resposta inv\xE1lida ao renovar token OAuth",transientError:!0,httpStatus:R.status,refreshed:!1,account:_}}const T=typeof I?.access_token=="string"?I.access_token.trim():"";if(!T)return{token:null,expired:!1,error:"Servidor OAuth n\xE3o retornou access_token",transientError:!0,httpStatus:R.status,refreshed:!1,account:_};const E=typeof I?.refresh_token=="string"&&I.refresh_token.trim().length>0?I.refresh_token.trim():C,w=typeof I?.expires_in=="number"&&I.expires_in>0?I.expires_in:Ml(b),B=Math.floor(i()/1e3);E!==C&&p.add(C);const L={...b,status:"authorized",client_id:k,access_token:T,token:T,updated_at:B,token_data:{...b.token_data&&typeof b.token_data=="object"?b.token_data:{},access_token:T,refresh_token:E,expires_in:w,token_type:I?.token_type||((z=b?.token_data)==null?void 0:z.token_type)||"Bearer",updated_at:B},..._?{account:_}:{}};return await sn(a,L),u=L,l=!1,c=null,{token:T,expired:!1,error:null,transientError:!1,httpStatus:R.status,refreshed:!0,account:_}}return ac(R.status,R.body)?(p.add(C),l=!0,c=C,{token:null,expired:!0,error:ma,transientError:!1,httpStatus:R.status,refreshed:!1,account:_}):{token:null,expired:!1,error:`Falha tempor\xE1ria ao renovar sess\xE3o (HTTP ${R.status})`,transientError:!0,httpStatus:R.status,refreshed:!1,account:_}}catch(R){return{token:null,expired:!1,error:R!=null&&R.message?String(R.message):"Erro de rede ao renovar sess\xE3o",transientError:!0,httpStatus:null,refreshed:!1,account:_}}}async function y(b={}){if(s)return s;const C=await m();d(C);const k=So(C);if(l)return{token:null,expired:!0,error:ma,transientError:!1,httpStatus:401,refreshed:!1,account:k};if(!C)return{token:null,expired:!1,error:null,transientError:!1,httpStatus:null,refreshed:!1,account:null};const A=ec(C),z=dn(C),_=tc(C),F=fr(C),R=Ml(C),I=Math.floor(i()/1e3),T=R-(I-F),E=typeof b.failedToken=="string"?b.failedToken.trim():"";if(b.force&&E&&A&&A!==E&&T>=o)return{token:A,expired:!1,error:null,transientError:!1,httpStatus:null,refreshed:!0,account:k};const w=!!(z&&_),B=w&&T<o;if(!(b.force||B))return{token:A||null,expired:!1,error:null,transientError:!1,httpStatus:null,refreshed:!1,account:k};if(!w)return{token:b.force?null:A||null,expired:!1,error:null,transientError:!1,httpStatus:null,refreshed:!1,account:k};if(p.has(z))return{token:null,expired:l,error:l?ma:"Refresh token j\xE1 utilizado",transientError:!l,httpStatus:l?401:null,refreshed:!1,account:k};if(s)return s;const L=g(C,z,_).finally(()=>{s===L&&(s=null)});return s=L,L}async function v(b={}){return(await y(b)).token}async function f(b){if(!b||typeof b!="object")return!1;const C=typeof b.id=="number"&&Number.isFinite(b.id)?b.id:void 0,k=typeof b.username=="string"&&b.username.trim().length>0?b.username.trim():void 0,A=typeof b.email=="string"&&b.email.trim().length>0?b.email.trim():void 0;if(C===void 0&&!k&&!A)return!1;if(s)try{await s}catch{}const z=await m();if(!z||typeof z!="object")return!1;const _=So(z),F={..._?.id!==void 0?{id:_.id}:{},..._!=null&&_.username?{username:_.username}:{},..._!=null&&_.email?{email:_.email}:{},...C!==void 0?{id:C}:{},...k?{username:k}:{},...A?{email:A}:{},updated_at:Math.floor(i()/1e3)};if(_&&_.id===F.id&&_.username===F.username&&_.email===F.email)return!0;const R={...z,account:F},I=await sn(a,R);return I&&(u=R),I}async function x(){const b=await m();return So(b)}async function S(b){var C;if(s)try{await s}catch{}const k=((C=await gr(a))==null?void 0:C.data)||{},A=Math.floor(i()/1e3),z={...k.token_data&&typeof k.token_data=="object"?k.token_data:{},access_token:b.access_token,...b.refresh_token?{refresh_token:b.refresh_token}:{},...b.expires_in?{expires_in:b.expires_in}:{},updated_at:A},_={...k,status:"authorized",access_token:b.access_token,token:b.access_token,...b.client_id?{client_id:b.client_id}:{},...b.source?{source:b.source}:{},updated_at:A,token_data:z};l=!1,c=null,p.clear();const F=await sn(a,_);return u=_,F}function h(){s=null,u=null,l=!1,c=null,p.clear()}function N(){return{expired:l,error:l?ma:null,inFlight:!!s}}return{getAccessToken:v,getAccessTokenResult:y,saveAccountIdentity:f,getSavedAccount:x,syncAuthorizedSession:S,reset:h,getState:N}}const un=new WeakMap;function Ut(a,t){if(a&&(typeof a=="object"||typeof a=="function")){let e=un.get(a);return e||(e=vr(a,t),un.set(a,e)),e}return vr(a,t)}function Al(a){if(a&&(typeof a=="object"||typeof a=="function")){const t=un.get(a);t&&t.reset(),un.delete(a)}}async function oa(a){return Ut(a).getAccessToken()}const Tl="https://api.nexusmind.digital/api/v1/mcp",No="nm_mcp_v1:",oc="nm_mcp_day_v1:",Mt="Sess\xE3o expirada. Clique em Conectar conta",nc="Sem medi\xE7\xE3o de sa\xFAde ainda",hr=6,rc=5,cn=100;function Co(){try{if(typeof localStorage<"u"&&localStorage)return localStorage}catch{}return null}function Ka(a,t){if(!a)return null;try{const e=a.getItem(t);if(!e)return null;const o=JSON.parse(e);if(o&&typeof o=="object"&&typeof o.fetched_at=="string"&&"data"in o)return o}catch{}return null}function pn(a,t,e){if(a)try{a.setItem(t,JSON.stringify(e))}catch{}}function zl(a,t){const e=String(t||"").trim(),o=e.toLowerCase();return a===401||o.includes("invalid token")||o.includes("unauthorized")||o.includes("token expired")||o.includes("expired token")||o.includes("missing token")||o.includes("invalid_token")?Mt:a===403?"Sem permiss\xE3o para acessar este recurso na conta NexusMind.":a&&a>=500?`Servi\xE7o NexusMind temporariamente indispon\xEDvel (HTTP ${a}).`:e||(a?`Falha na consulta MCP (HTTP ${a}).`:"Falha ao consultar NexusMind via MCP.")}function Ma(a,t){if(a===401)return!0;const e=String(t||"").toLowerCase();return e.includes("invalid token")||e.includes("unauthorized")||e.includes("token expired")||e.includes("expired token")||e.includes("invalid_token")}function ic(a,t){if(a===404||a===501)return!0;const e=String(t||"").toLowerCase();return e.includes("unknown tool")||e.includes("tool not found")||e.includes("method not found")||e.includes("not found: user_get_model_catalog")||e.includes("unrecognized tool")||e.includes("unsupported tool")}function $t(a,t){return typeof t=="boolean"?t:on(a)}function yr(a){var t,e;const o=String(a||"").trim();if(!o)return{ok:!1,message:"Resposta vazia do servidor MCP"};let n=null;try{n=JSON.parse(o)}catch{const s=o.split(/\r?\n/).map(u=>u.trim()).filter(u=>u.startsWith("data:")).map(u=>u.slice(5).trim()).filter(u=>u.length>0&&u!=="[DONE]");for(let u=s.length-1;u>=0;u--)try{n=JSON.parse(s[u]);break}catch{}}if(!n||typeof n!="object")return{ok:!1,message:"Resposta MCP fora do formato JSON-RPC esperado"};if(n.error){const s=String(((t=n.error)==null?void 0:t.message)||"Erro JSON-RPC no servidor MCP"),u=Number((e=n.error)==null?void 0:e.code)===401||Ma(null,s);return{ok:!1,message:u?Mt:s,isUnauthorized:u}}const r=n.result??n;if(r&&typeof r=="object"&&r.isError){const s=(Array.isArray(r.content)?r.content.map(l=>l?.text||"").join(" ").trim():"")||String(r.message||"Ferramenta MCP retornou erro"),u=Ma(null,s);return{ok:!1,message:u?Mt:s,isUnauthorized:u}}let i=null;if(r&&typeof r=="object"&&r.structuredContent!==void 0)i=r.structuredContent;else if(Array.isArray(r?.content)){const s=r.content.find(u=>typeof u?.text=="string"&&u.text.trim().length>0);if(s)try{i=JSON.parse(s.text)}catch{i=s.text}}else i=r;if(i&&typeof i=="object"){if("code"in i&&typeof i.code=="number"&&i.code!==0){const s=String(i.message||i.error||`Erro c\xF3digo ${i.code}`),u=i.code===401||Ma(null,s);return{ok:!1,message:u?Mt:s,isUnauthorized:u}}if("result"in i&&i.result&&typeof i.result=="object"&&"data"in i.result)return{ok:!0,data:i.result.data};if("data"in i&&i.data!==void 0&&("code"in i||"message"in i||Object.keys(i).length<=3))return{ok:!0,data:i.data}}return{ok:!0,data:i}}function br(a,t){const e=/^(\d{4})-(\d{2})-(\d{2})$/.exec(String(a||"").trim()),o=/^(\d{4})-(\d{2})-(\d{2})$/.exec(String(t||"").trim());if(!e||!o)return[];const n=Date.UTC(Number(e[1]),Number(e[2])-1,Number(e[3])),r=Date.UTC(Number(o[1]),Number(o[2])-1,Number(o[3]));if(!Number.isFinite(n)||!Number.isFinite(r)||r<n)return[];const i=[],s=864e5,u=366;for(let l=n,c=0;l<=r&&c<u;l+=s,c++){const p=new Date(l),m=p.getUTCFullYear(),d=String(p.getUTCMonth()+1).padStart(2,"0"),g=String(p.getUTCDate()).padStart(2,"0");i.push(`${m}-${d}-${g}`)}return i}function Gt(a=Date.now()){const t=new Date(a);return`${t.getFullYear()}-${String(t.getMonth()+1).padStart(2,"0")}-${String(t.getDate()).padStart(2,"0")}`}function xr(){try{const a=Intl.DateTimeFormat().resolvedOptions().timeZone;if(a)return a}catch{}return"UTC"}function mn(a,t={}){const e=xr(),o=t.timezone&&t.timezone!==e?t.timezone:"",n=[t.api_key_id?`k${t.api_key_id}`:"",t.group_id?`g${t.group_id}`:"",t.model?`m${t.model}`:"",o?`tz${o}`:""].filter(Boolean).join("|");return`${oc}${n?`${n}:`:""}${a}`}function $l(a,t){const e=a!==void 0?a:Co();if(!e)return null;const o=br(t.start_date,t.end_date);if(o.length===0)return null;const n=[];let r=null;for(const i of o){const s=mn(i,t),u=Ka(e,s);u!=null&&u.data&&(n.push(u.data),(!r||u.fetched_at>r)&&(r=u.fetched_at))}return n.length===0||!r?null:{points:n,fetched_at:r,hitCount:n.length,totalDays:o.length,complete:n.length===o.length}}function kr(a,t,e={},o=new Date().toISOString(),n="shared:daily_curve"){const r=a!==void 0?a:Co();if(!(!r||!Array.isArray(t)))for(const i of t){const s=String(i?.date||"").slice(0,10);if(!/^\d{4}-\d{2}-\d{2}$/.test(s))continue;const u=mn(s,e);pn(r,u,{fetched_at:o,data:{...i,date:s},route:n})}}function Il(a,t){const e=a!==void 0?a:Co();return e?Ka(e,`${No}${t}`):null}function wr(a,t,e,o=new Date().toISOString(),n="shared:cache"){const r=a!==void 0?a:Co();r&&pn(r,`${No}${t}`,{fetched_at:o,data:e,route:n})}async function gn(a,t,e){const o=Math.max(1,Math.floor(t||1)),n=new Array(a.length);let r=0;const i=Array.from({length:Math.min(o,a.length)},async()=>{for(;;){const s=r++;if(s>=a.length)break;n[s]=await e(a[s],s)}});return await Promise.all(i),n}function fe(a,t=0){const e=Number(a);return Number.isFinite(e)?e:t}function El(a){const t=new Map;for(const e of a||[]){const o=String(e?.model||"").trim()||"desconhecido";let n=t.get(o);n||(n={model:o,requests:0,input_tokens:0,output_tokens:0,cache_creation_tokens:0,cache_read_tokens:0,total_tokens:0,cost:0,actual_cost:0},t.set(o,n));const r=fe(e?.input_tokens),i=fe(e?.output_tokens),s=fe(e?.cache_read_tokens),u=fe(e?.cache_creation_tokens),l=fe(e?.total_tokens,r+i+s+u),c=fe(e?.total_cost??e?.cost),p=fe(e?.actual_cost,c);n.requests+=1,n.input_tokens+=r,n.output_tokens+=i,n.cache_creation_tokens+=u,n.cache_read_tokens+=s,n.total_tokens+=l,n.cost+=c,n.actual_cost+=p}return Array.from(t.values()).sort((e,o)=>o.actual_cost!==e.actual_cost?o.actual_cost-e.actual_cost:o.requests!==e.requests?o.requests-e.requests:e.model.localeCompare(o.model))}function Fl(a,t={}){var e;const o=new Map;for(const n of a||[]){const r=n?.group_id,i=typeof r=="number"&&Number.isFinite(r)?r:null,s=String(n?.group_name||((e=n?.group)==null?void 0:e.name)||"").trim()||(i!==null&&t[i]?t[i]:"")||String(n?.platform||"").trim()||(i!==null?`Grupo #${i}`:"Sem grupo"),u=i!==null?`id:${i}`:`name:${s.toLowerCase()}`;let l=o.get(u);l||(l={group_id:i,group_name:s,requests:0,total_tokens:0,cost:0,actual_cost:0},o.set(u,l));const c=fe(n?.input_tokens),p=fe(n?.output_tokens),m=fe(n?.cache_read_tokens),d=fe(n?.cache_creation_tokens),g=fe(n?.total_tokens,c+p+m+d),y=fe(n?.total_cost??n?.cost),v=fe(n?.actual_cost,y);l.requests+=1,l.total_tokens+=g,l.cost+=y,l.actual_cost+=v}return Array.from(o.values()).sort((n,r)=>r.actual_cost!==n.actual_cost?r.actual_cost-n.actual_cost:r.requests!==n.requests?r.requests-n.requests:n.group_name.localeCompare(r.group_name))}function Ol(a,t=Gt()){const e={};for(const o of a||[]){const n=Number(o?.api_key_id);if(!Number.isFinite(n)||n<=0)continue;e[n]||(e[n]={requests:0,tokens:0,cost:0,actual_cost:0,today_requests:0,today_actual_cost:0});const r=fe(o?.input_tokens),i=fe(o?.output_tokens),s=fe(o?.total_tokens,r+i),u=fe(o?.total_cost??o?.cost),l=fe(o?.actual_cost,u);e[n].requests+=1,e[n].tokens+=s,e[n].cost+=u,e[n].actual_cost+=l;const c=String(o?.created_at||"").trim();if(c&&t){const p=Date.parse(c);(Number.isFinite(p)?Gt(p):c.slice(0,10))===t&&(e[n].today_requests+=1,e[n].today_actual_cost+=l)}}return e}function Ll(a){return`amostra das \xFAltimas ${Math.max(0,Math.floor(a))} requisi\xE7\xF5es`}function Aa(a){const t={};for(const[e,o]of Object.entries(a))o==null||o===""||(t[e]=o);return t}function It(a,t){const e=(t.mcpUrl||Tl).replace(/\/+$/,""),o=t.storage!==void 0?t.storage:Co(),n=t.timeoutMs??15e3,r=t.userAgent??"BuzzDesktop/2.3",i=t.now??(()=>Date.now()),s=t.sessionManager??Ut(a);let u=1;const l=async()=>{var p;const m=await t.getToken();if(typeof m=="string"&&m.trim().length>0)return m.trim();if((p=a?.host)!=null&&p.readFile){const d=await s.getAccessToken().catch(()=>null);if(typeof d=="string"&&d.trim().length>0)return d.trim()}return""};async function c(p,m={},d={}){var g,y;const v=`mcp:${p}`,f=d.cacheKey?`${No}${d.cacheKey}`:null,x=f&&!d.bypassCache?Ka(o,f):null,S=(b,C)=>{const k=zl(b,C),A=Ma(b,C);return!A&&x?{status:"stale",data:x.data,fetched_at:x.fetched_at,source:"cache",route:v,error:{http_status:b,message:k}}:{status:"error",data:null,fetched_at:null,source:"none",route:v,error:{http_status:A?401:b,message:k}}};if(!((g=a?.host)!=null&&g.request))return S(null,"ctx.host.request indispon\xEDvel neste runtime");const h=async b=>{const C=u++;return a.host.request({url:e,method:"POST",headers:{Authorization:`Bearer ${b}`,"Content-Type":"application/json",Accept:"application/json, text/event-stream","User-Agent":r},body:JSON.stringify({jsonrpc:"2.0",id:C,method:"tools/call",params:{name:p,arguments:m}}),timeoutMs:n})};let N=await l();if(!N)return S(401,Mt);try{let b=!1,C=await h(N);if((_=>{if(_.status===401)return!0;if(_.status>=200&&_.status<300){const F=yr(_.body);if(!F.ok&&F.isUnauthorized)return!0}return!1})(C)&&!b)if(b=!0,t.refreshToken){const _=await t.refreshToken(N).catch(()=>null);if(typeof _=="string"&&_.trim().length>0&&_.trim()!==N)N=_.trim(),C=await h(N);else return S(401,Mt)}else{const _=await s.getAccessTokenResult({force:!0,failedToken:N}).catch(()=>null);if(_!=null&&_.expired)return S(401,Mt);if(_!=null&&_.transientError)return S(_.httpStatus,_.error||"Falha tempor\xE1ria ao renovar sess\xE3o");if(_!=null&&_.token&&_.token!==N)N=_.token,C=await h(N);else return S(401,Mt)}if(C.status===401)return S(401,Mt);if(C.status<200||C.status>=300){let _=`HTTP ${C.status}`;try{const F=C.body?JSON.parse(C.body):null;_=((y=F?.error)==null?void 0:y.message)||F?.message||F?.error||_}catch{}return S(C.status,String(_))}const k=yr(C.body);if(!k.ok)return S(k.isUnauthorized?401:C.status,k.message);const A=d.transform?d.transform(k.data):k.data,z=new Date(i()).toISOString();return f&&pn(o,f,{fetched_at:z,data:A,route:v}),d.isEmpty&&d.isEmpty(A)?{status:"empty",data:A,fetched_at:z,source:"mcp",route:v}:{status:"live",data:A,fetched_at:z,source:"mcp",route:v}}catch(b){return S(null,b!=null&&b.message?String(b.message):"Erro de rede ao consultar MCP")}}return{mcpUrl:e,callTool:c,getProfile:async p=>{const m=await c("user_get_profile",{},{cacheKey:"user_profile",bypassCache:p?.bypassCache,transform:d=>{const g=d!=null&&d.user&&typeof d.user=="object"?d.user:d||{};return{id:typeof g.id=="number"?g.id:void 0,username:g.username||g.name||void 0,email:g.email||void 0,balance:typeof g.balance=="number"?g.balance:void 0,role:g.role||void 0,status:g.status||void 0,allowed_groups:Array.isArray(g.allowed_groups)?g.allowed_groups:void 0,concurrency:typeof g.concurrency=="number"?g.concurrency:void 0}}});return m.status==="live"&&m.data&&s.saveAccountIdentity(m.data).catch(()=>{}),m},getDashboard:p=>c("user_get_dashboard",{},{cacheKey:"user_dashboard",bypassCache:p?.bypassCache,transform:m=>{const d=m&&typeof m=="object"?m:{};return{total_api_keys:fe(d.total_api_keys),active_api_keys:fe(d.active_api_keys),total_requests:fe(d.total_requests),total_input_tokens:fe(d.total_input_tokens),total_output_tokens:fe(d.total_output_tokens),total_cache_creation_tokens:fe(d.total_cache_creation_tokens),total_cache_read_tokens:fe(d.total_cache_read_tokens),total_cache_tokens:fe(d.total_cache_tokens),total_tokens:fe(d.total_tokens),total_cost:fe(d.total_cost),total_actual_cost:fe(d.total_actual_cost,fe(d.total_cost)),today_requests:fe(d.today_requests),today_input_tokens:fe(d.today_input_tokens),today_output_tokens:fe(d.today_output_tokens),today_cache_creation_tokens:fe(d.today_cache_creation_tokens),today_cache_read_tokens:fe(d.today_cache_read_tokens),today_cache_tokens:fe(d.today_cache_tokens),today_tokens:fe(d.today_tokens),today_cost:fe(d.today_cost),today_actual_cost:fe(d.today_actual_cost,fe(d.today_cost)),average_duration_ms:fe(d.average_duration_ms),rpm:fe(d.rpm),tpm:fe(d.tpm)}}}),getUsageStats:async(p={},m)=>{const d=Aa({api_key_id:p.api_key_id,group_id:p.group_id,model:p.model,start_date:p.start_date,end_date:p.end_date,timezone:p.timezone,period:p.period,stream:p.stream}),g=xr(),y=Aa({...d,timezone:p.timezone&&p.timezone!==g?p.timezone:void 0}),v=`usage_stats:${JSON.stringify(y)}`,f=p.todayDateKey||Gt(i());if(p.end_date&&p.end_date<f&&!(m!=null&&m.bypassCache)){const x=Ka(o,`${No}${v}`);if(x!=null&&x.data){const S=x.data;return{status:fe(S.total_requests)===0&&fe(S.total_tokens)===0&&fe(S.total_actual_cost)===0?"empty":"live",data:S,fetched_at:x.fetched_at,source:"cache",route:"mcp:user_get_usage_stats"}}}return c("user_get_usage_stats",Object.keys(d).length>0?{query:d}:{},{cacheKey:v,bypassCache:m?.bypassCache,transform:x=>{const S=x&&typeof x=="object"?x:{},h=fe(S.total_cost??S.cost),N=fe(S.total_actual_cost??S.actual_cost,h);return{...S,total_requests:fe(S.total_requests??S.requests),total_input_tokens:fe(S.total_input_tokens??S.input_tokens),total_output_tokens:fe(S.total_output_tokens??S.output_tokens),total_cache_tokens:fe(S.total_cache_tokens??S.cache_tokens),total_tokens:fe(S.total_tokens??S.tokens),total_cost:h,total_actual_cost:N,average_duration_ms:fe(S.average_duration_ms??S.avg_duration_ms)}},isEmpty:x=>fe(x.total_requests)===0&&fe(x.total_tokens)===0&&fe(x.total_actual_cost)===0})},listUsage:(p={},m)=>{const d=Math.min(cn,Math.max(1,Number(p.page_size||100))),g=Aa({page:p.page??1,page_size:d,api_key_id:p.api_key_id,group_id:p.group_id,model:p.model,start_date:p.start_date,end_date:p.end_date,timezone:p.timezone,period:p.period,stream:p.stream});return c("user_list_usage",{query:g},{cacheKey:`usage_list:${JSON.stringify(g)}`,bypassCache:m?.bypassCache,transform:y=>{const v=Array.isArray(y)?y:Array.isArray(y?.items)?y.items:Array.isArray(y?.data)?y.data:[],f=fe(y?.total,v.length),x=fe(y?.page_size,d)||d;return{items:v,total:f,page:fe(y?.page,Number(p.page||1)),page_size:x,pages:y?.pages!==void 0?fe(y.pages):Math.max(1,Math.ceil(f/x))}},isEmpty:y=>!Array.isArray(y.items)||y.items.length===0})},listApiKeys:(p={},m)=>{const d=Math.min(cn,Math.max(1,Number(p.page_size||100))),g=Aa({page:p.page??1,page_size:d,search:p.search,status:p.status,group_id:p.group_id});return c("user_list_api_keys",{query:g},{cacheKey:`api_keys:${JSON.stringify(g)}`,bypassCache:m?.bypassCache,transform:y=>{const v=Array.isArray(y)?y:Array.isArray(y?.items)?y.items:Array.isArray(y?.keys)?y.keys:Array.isArray(y?.data)?y.data:[],f=fe(y?.total,v.length),x=fe(y?.page_size,d)||d;return{items:v,total:f,page:fe(y?.page,Number(p.page||1)),page_size:x,pages:y?.pages!==void 0?fe(y.pages):Math.max(1,Math.ceil(f/x))}},isEmpty:y=>!Array.isArray(y.items)||y.items.length===0})},listGroups:p=>c("user_list_groups",{},{cacheKey:"user_groups",bypassCache:p?.bypassCache,transform:m=>Array.isArray(m)?m:Array.isArray(m?.groups)?m.groups:Array.isArray(m?.items)?m.items:Array.isArray(m?.data)?m.data:[],isEmpty:m=>!Array.isArray(m)||m.length===0}),getPlatformQuotas:p=>c("user_get_platform_quotas",{},{cacheKey:"platform_quotas",bypassCache:p?.bypassCache,transform:m=>{if(Array.isArray(m))return{platform_quotas:m,quotas:m};const d=m&&typeof m=="object"?m:{},g=Array.isArray(d.platform_quotas)?d.platform_quotas:Array.isArray(d.quotas)?d.quotas:Array.isArray(d.items)?d.items:[];return{...d,platform_quotas:g}}}),getModelCatalog:(p={},m)=>{const d=Aa({if_none_match:p.if_none_match});return c("user_get_model_catalog",Object.keys(d).length>0?{query:d}:{},{bypassCache:m?.bypassCache??!0})},fetchDailyUsageCurve:async p=>{const m="mcp:user_get_usage_stats(daily_curve)",d=br(p.start_date,p.end_date);if(d.length===0)return{status:"empty",data:{trend:[],start_date:p.start_date,end_date:p.end_date,granularity:"day"},fetched_at:new Date(i()).toISOString(),source:"mcp",route:m};const g=p.todayDateKey||Gt(i()),y=Math.min(hr,Math.max(1,Number(p.concurrency??hr)));let v=null,f=!1,x=!1,S=null,h=null;const N=await gn(d,y,async _=>{var F,R;const I=_<g,T=mn(_,p);if(I&&!p.bypassCache){const M=Ka(o,T);if(M!=null&&M.data)return x=!0,(!h||M.fetched_at>h)&&(h=M.fetched_at),{ok:!0,point:M.data}}if(v)return{ok:!1,error:v};const E=Aa({start_date:_,end_date:_,timezone:p.timezone,api_key_id:p.api_key_id,group_id:p.group_id,model:p.model}),w=await c("user_get_usage_stats",{query:E},{bypassCache:!0});if(w.status==="error"){if(((F=w.error)==null?void 0:F.http_status)===401?v=w.error:!S&&w.error&&(S=w.error),((R=w.error)==null?void 0:R.http_status)!==401){const M=Ka(o,T);if(M!=null&&M.data)return x=!0,{ok:!0,point:M.data}}return{ok:!1,error:w.error||{http_status:null,message:"Erro ao consultar dia"}}}const B=w.data||{},L={date:_,requests:fe(B.total_requests),input_tokens:fe(B.total_input_tokens),output_tokens:fe(B.total_output_tokens),cache_creation_tokens:fe(B.total_cache_creation_tokens),cache_read_tokens:fe(B.total_cache_read_tokens,fe(B.total_cache_tokens)),total_tokens:fe(B.total_tokens),cost:fe(B.total_cost),actual_cost:fe(B.total_actual_cost,fe(B.total_cost))},X=w.fetched_at||new Date(i()).toISOString();return f=!0,(!h||X>h)&&(h=X),pn(o,T,{fetched_at:X,data:L,route:m}),{ok:!0,point:L}});if(v)return{status:"error",data:null,fetched_at:null,source:"none",route:m,error:v};const b=[];let C=0;for(const _ of N)_.ok?b.push(_.point):C+=1;if(b.length===0)return{status:"error",data:null,fetched_at:null,source:"none",route:m,error:S||{http_status:null,message:"N\xE3o foi poss\xEDvel carregar a curva de uso via MCP."}};const k={trend:b,start_date:p.start_date,end_date:p.end_date,granularity:"day"},A=b.some(_=>_.requests>0||_.total_tokens>0||_.actual_cost>0),z=h||new Date(i()).toISOString();return C>0&&!f?{status:"stale",data:k,fetched_at:z,source:"cache",route:m,error:S||void 0}:{status:A?"live":"empty",data:k,fetched_at:z,source:f?"mcp":x?"cache":"mcp",route:m,...S&&C>0?{error:S}:{}}},fetchPaginatedUsageLogs:async(p={},m={})=>{var d,g,y,v,f,x;const S="mcp:user_list_usage(paginated)",h=Math.min(cn,Math.max(1,Number(p.pageSize??cn))),N=Math.max(1,Number(p.maxPages??rc)),b=L=>c("user_list_usage",{query:Aa({page:L,page_size:h,start_date:p.start_date,end_date:p.end_date,timezone:p.timezone,period:p.period,api_key_id:p.api_key_id,group_id:p.group_id,model:p.model,stream:p.stream})},{cacheKey:`usage_list_p${L}_${h}_${p.start_date||""}_${p.end_date||""}_${p.model||""}_${p.api_key_id||""}_${p.group_id||""}`,bypassCache:p.bypassCache,transform:X=>{const M=Array.isArray(X)?X:Array.isArray(X?.items)?X.items:Array.isArray(X?.data)?X.data:[],P=fe(X?.total,M.length),V=fe(X?.page_size,h)||h;return{items:M,total:P,page:fe(X?.page,L),page_size:V,pages:X?.pages!==void 0?fe(X.pages):Math.max(1,Math.ceil(P/V))}}}),C=[];let k=0,A=0,z=!1,_=null,F=!1;const R=await b(1);if(R.status==="error")return{status:"error",data:null,fetched_at:null,source:"none",route:S,error:R.error};R.status==="stale"&&(F=!0),R.fetched_at&&(_=R.fetched_at);const I=Array.isArray((d=R.data)==null?void 0:d.items)?R.data.items:[];C.push(...I),A=1,typeof((g=R.data)==null?void 0:g.total)=="number"&&R.data.total>k&&(k=R.data.total);const T=typeof((y=R.data)==null?void 0:y.pages)=="number"&&R.data.pages>0?R.data.pages:k>0?Math.ceil(k/h):null;if(I.length>=h&&N>1&&(T===null||T>1)){const L=T!==null?Math.min(N,T):N,X=[];for(let M=2;M<=L;M++)X.push(M);if(X.length>0){const M=await gn(X,hr,P=>b(P));for(let P=0;P<M.length;P++){const V=M[P];if(V.status==="error"){if(((v=V.error)==null?void 0:v.http_status)===401)return{status:"error",data:null,fetched_at:null,source:"none",route:S,error:V.error};z=!0;break}V.status==="stale"&&(F=!0),V.fetched_at&&(!_||V.fetched_at>_)&&(_=V.fetched_at);const ae=Array.isArray((f=V.data)==null?void 0:f.items)?V.data.items:[];if(C.push(...ae),A+=1,typeof((x=V.data)==null?void 0:x.total)=="number"&&V.data.total>k&&(k=V.data.total),ae.length<h)break}}}(k>C.length||T!==null&&T>N||A===N&&C.length>=N*h)&&(z=!0);const E=Math.max(k,C.length);E>C.length&&(z=!0);const w={items:C,total:E,pagesFetched:A,maxPages:N,pageSize:h,truncated:z,sampleSize:C.length,notice:z&&C.length>0?Ll(C.length):null,byModel:El(C),byGroup:Fl(C,m),byApiKey:Ol(C,Gt(i())),byAgent:ko(C)},B=_||new Date(i()).toISOString();return C.length===0?{status:"empty",data:w,fetched_at:B,source:F?"cache":"mcp",route:S}:{status:F?"stale":"live",data:w,fetched_at:B,source:F?"cache":"mcp",route:S}}}}function Pl(a){const t=String(a||"").trim().toLowerCase();return t?t.includes("openai")?"OpenAI":t.includes("anthropic")||t.includes("claude")?"Claude":t.includes("antigravity")?"Antigravity":t.includes("gemini")?"Gemini":t.includes("grok")?"Grok":a.replace(/^nexusmind_/,""):"Roteador local"}function lc(a){if(a.length===0)return null;const t=[...a].sort((e,o)=>e-o);return t[Math.floor(t.length/2)]}async function Dl(a,t={}){const e=t.now??(()=>Date.now()),o="local:router-telemetry",n=new Map;try{const s=await ho(a),u=Array.isArray(s?.recent_events)?s.recent_events:[];for(const l of u){const c=String(l.provider||"nexusmind_router").trim()||"nexusmind_router";let p=n.get(c);p||(p={id:c,label:Pl(c),ok:0,total:0,latencies:[],source:"local_router"},n.set(c,p)),p.total+=1,Number(l.status)>=200&&Number(l.status)<300&&(p.ok+=1);const m=Number(l.latency_ms);Number.isFinite(m)&&m>0&&p.latencies.push(m)}}catch{}try{const s=t.qualityBench??ja();for(const u of Object.values(s||{})){if(!u||typeof u!="object")continue;const l=String(u.group||"quality_bench").trim()||"quality_bench";let c=n.get(l);c||(c={id:l,label:Pl(l),ok:0,total:0,latencies:[],source:"quality_bench"},n.set(l,c)),c.total+=1,u.online&&u.toolCallOk!==!1&&(c.ok+=1),typeof u.latencyMs=="number"&&Number.isFinite(u.latencyMs)&&u.latencyMs>0&&c.latencies.push(u.latencyMs)}}catch{}const r=Array.from(n.values()).filter(s=>s.total>0).map(s=>({id:s.id,label:s.label,availabilityPct:Math.round(s.ok/s.total*1e3)/10,p50Ms:lc(s.latencies),requests:s.total,source:s.source})).sort((s,u)=>u.requests-s.requests),i=new Date(e()).toISOString();return r.length===0?{status:"empty",data:[],fetched_at:i,source:"none",route:o}:{status:"live",data:r,fetched_at:i,source:"mcp",route:o}}function na(a){if(typeof a!="string")return!1;const t=a.trim();return!(t.length<8||t.includes("***")||t.includes("...")||t.includes("\u2022\u2022"))}function sc(){try{const a=new URL(an),t=a.hostname.startsWith("api.")?a.hostname:`api.${a.hostname}`;return`${a.protocol}//${t}`}catch{return"https://api.nexusmind.digital"}}const ft=sc(),st=`${ft}/v1`,Wa=`${ft}/v1beta`,Ul=`${ft}/antigravity/v1beta`;function Ga(a){return`${a}_API_KEY`}const _r=Object.freeze({openai:{platformKey:"openai",label:"OpenAI",logoKey:"openai",accentToken:"var(--accent-9)",accentSoftToken:"var(--accent-3)",accentBorderToken:"var(--accent-7)",engine:"openai",baseUrl:st,piApi:"openai-responses",piBaseUrl:st,apiKeyEnv:Ga("OPENAI"),defaultModel:"gpt-6.1-terra",defaultCtx:131072,defaultOut:8192,isGeneric:!1},anthropic:{platformKey:"anthropic",label:"Anthropic",logoKey:"claude",accentToken:"var(--accent-9)",accentSoftToken:"var(--accent-3)",accentBorderToken:"var(--accent-7)",engine:"anthropic",baseUrl:ft,piApi:"anthropic-messages",piBaseUrl:ft,apiKeyEnv:Ga("ANTHROPIC"),defaultModel:"claude-sonnet-4-6",defaultCtx:2e5,defaultOut:8192,isGeneric:!1},gemini:{platformKey:"gemini",label:"Gemini",logoKey:"gemini",accentToken:"var(--accent-9)",accentSoftToken:"var(--accent-3)",accentBorderToken:"var(--accent-7)",engine:"openai",baseUrl:st,nativeBaseUrl:Wa,piApi:"google-generative-ai",piBaseUrl:Wa,apiKeyEnv:Ga("GEMINI"),defaultModel:"gemini-2.5-flash",defaultCtx:1048576,defaultOut:65536,isGeneric:!1},antigravity:{platformKey:"antigravity",label:"Antigravity",logoKey:"gemini",accentToken:"var(--accent-9)",accentSoftToken:"var(--accent-3)",accentBorderToken:"var(--accent-7)",engine:"openai",baseUrl:st,nativeBaseUrl:Ul,piApi:"google-generative-ai",piBaseUrl:Ul,apiKeyEnv:Ga("ANTIGRAVITY"),defaultModel:"gemini-2.5-flash",defaultCtx:1048576,defaultOut:65536,isGeneric:!1},grok:{platformKey:"grok",label:"Grok",logoKey:"grok",accentToken:"var(--accent-9)",accentSoftToken:"var(--accent-3)",accentBorderToken:"var(--accent-7)",engine:"openai",baseUrl:st,piApi:"openai-completions",piBaseUrl:st,apiKeyEnv:Ga("GROK"),defaultModel:"grok-4.5",defaultCtx:131072,defaultOut:8192,isGeneric:!1}}),dc=Object.freeze({openai:"nexusmind_openai",anthropic:"nexusmind_anthropic",gemini:"nexusmind_gemini",antigravity:"nexusmind_antigravity",grok:"nexusmind_grok"});function Rt(a,t){const e=String(a||"").trim().toLowerCase();if(e==="claude")return"anthropic";if(e==="xai")return"grok";if(e==="google"||e==="google-ai"||e==="vertex-gemini")return"gemini";if(e)return e;const o=String(t||"").trim().toLowerCase();return o.includes("antigravity")?"antigravity":o.includes("gemini")?"gemini":o.includes("claude")||o.includes("anthropic")?"anthropic":o.includes("grok")||o.includes("xai")?"grok":o.includes("openai")||o.includes("gpt")?"openai":"custom"}function Sr(a){return String(a||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]+/g,"_").replace(/^_+|_+$/g,"").slice(0,40)||"group"}function Ta(a,t){const e=Rt(a,t),o=_r[e];if(o)return o;const n=e==="custom"?String(t||"").trim()||"Grupo":e.charAt(0).toUpperCase()+e.slice(1),r=Sr(e==="custom"?t||"custom":e).toUpperCase();return{platformKey:e,label:n,logoKey:"generic",accentToken:"var(--accent-9)",accentSoftToken:"var(--accent-3)",accentBorderToken:"var(--accent-7)",engine:"openai",baseUrl:st,piApi:"openai-completions",piBaseUrl:st,apiKeyEnv:Ga(`NEXUSMIND_${r}`),defaultModel:"",defaultCtx:131072,defaultOut:8192,isGeneric:!0}}function Mo(a,t){const e=Rt(a.platform,a.name),o=dc[e];if(o&&!t.has(o))return t.add(o),o;const n=Sr(a.name||e),r=n.startsWith("nexusmind_")?n:`nexusmind_${n}`;if(!t.has(r))return t.add(r),r;const i=`${r}_${a.id}`;return t.add(i),i}function uc(a){return typeof a!="number"||!Number.isFinite(a)||a<=0?"1x":`${Number(a.toFixed(2))}x`}function Rl(a){const t=Array.isArray(a.keys)?a.keys:[],e=a.rates&&typeof a.rates=="object"?a.rates:{},o=a.localKeys&&typeof a.localKeys=="object"?a.localKeys:{},n=new Map;for(const p of t)!p||typeof p.group_id!="number"||String(p.status||"active").toLowerCase()!=="active"||n.has(p.group_id)||n.set(p.group_id,p);const r=!!a.onlyKeyedGroups&&n.size>0,i=new Map;for(const p of Array.isArray(a.groups)?a.groups:[])if(p&&typeof p.id=="number"){if(r&&!n.has(p.id))continue;i.set(p.id,p)}for(const p of t)if(p!=null&&p.group&&typeof p.group.id=="number"){if(r&&!n.has(p.group.id))continue;i.has(p.group.id)||i.set(p.group.id,p.group)}const s={openai:1,anthropic:2,antigravity:3,grok:4,gemini:5},u=Array.from(i.values()).sort((p,m)=>{const d=s[Rt(p.platform,p.name)]??99,g=s[Rt(m.platform,m.name)]??99;return d!==g?d-g:String(p.name||"").localeCompare(String(m.name||""))}),l=new Set,c=[];for(const p of u){const m=Mo(p,l),d=Ta(p.platform,p.name),g=n.get(p.id)||null,y=typeof o[m]=="string"?o[m].trim():"",v=typeof g?.key=="string"?g.key.trim():"",f=na(v)?v:na(y)?y:"",x=!!f,S=!!(g||x),h=String(p.name||d.label).trim()||d.label,N=S&&!x?`chave ${h} sem segredo neste computador`:null,b=String(p.status||"active").toLowerCase(),C=b==="active",k=C&&S;let A=null;C?S?N&&(A=N):A="Sem chave ativa vinculada a este grupo":A=`Grupo inativo na conta (${b})`;const z=e[String(p.id)],_=typeof z=="number"&&Number.isFinite(z)&&z>0?z:typeof p.rate_multiplier=="number"&&Number.isFinite(p.rate_multiplier)&&p.rate_multiplier>0?p.rate_multiplier:1,F=h.toLowerCase().startsWith("nexusmind")?h:`NexusMind ${h}`;c.push({id:m,groupId:p.id,platformKey:d.platformKey,platformLabel:d.label,groupName:h,displayName:F,description:String(p.description||"").trim()||`Grupo ${h} (${d.label}) via NexusMind Gateway`,logoKey:d.logoKey,accentToken:d.accentToken,accentSoftToken:d.accentSoftToken,accentBorderToken:d.accentBorderToken,rateMultiplier:_,subscriptionType:String(p.subscription_type||"standard"),isExclusive:!!p.is_exclusive,status:b,hasActiveKey:S,hasLocalSecret:x,missingSecretWarning:N,enabled:k,disabledReason:A,activeKeyId:g?.id??null,activeKeyName:g?.name??null,defaultKey:f,defaultModel:d.defaultModel,defaultCtx:d.defaultCtx,defaultOut:d.defaultOut,engine:d.engine,baseUrl:d.baseUrl,nativeBaseUrl:d.nativeBaseUrl,piApi:d.piApi,piBaseUrl:d.piBaseUrl,apiKeyEnv:d.apiKeyEnv,isGenericPlatform:d.isGeneric,isOfflineFallback:!1})}return c}function Va(a={}){return[{id:"nexusmind_openai",platform:"openai",name:"Saldo OpenAI"},{id:"nexusmind_anthropic",platform:"anthropic",name:"Saldo Claude"},{id:"nexusmind_antigravity",platform:"antigravity",name:"Antigravity-Saldo"},{id:"nexusmind_grok",platform:"grok",name:"Grok"},{id:"nexusmind_gemini",platform:"gemini",name:"Gemini-Saldo"}].map(t=>{const e=Ta(t.platform,t.name),o=typeof a[t.id]=="string"?a[t.id].trim():"",n=na(o);return{id:t.id,groupId:null,platformKey:e.platformKey,platformLabel:e.label,groupName:t.name,displayName:`NexusMind ${t.name}`,description:`${t.name} (modo offline \u2014 sem conex\xE3o)`,logoKey:e.logoKey,accentToken:e.accentToken,accentSoftToken:e.accentSoftToken,accentBorderToken:e.accentBorderToken,rateMultiplier:1,subscriptionType:"standard",isExclusive:!1,status:"offline",hasActiveKey:n,hasLocalSecret:n,missingSecretWarning:n?null:`chave ${t.name} sem segredo neste computador`,enabled:n,disabledReason:n?null:"Sem conex\xE3o e sem chave local em auth.json",activeKeyId:null,activeKeyName:null,defaultKey:n?o:"",defaultModel:e.defaultModel,defaultCtx:e.defaultCtx,defaultOut:e.defaultOut,engine:e.engine,baseUrl:e.baseUrl,nativeBaseUrl:e.nativeBaseUrl,piApi:e.piApi,piBaseUrl:e.piBaseUrl,apiKeyEnv:e.apiKeyEnv,isGenericPlatform:e.isGeneric,isOfflineFallback:!0}})}function Ao(a){const t={};for(const e of a)e!=null&&e.id&&(t[e.id]=e);return t}async function Nr(a,t){var e;const o=await t.getToken(),n=$t(o,t.preferMcp);let r,i,s=null;if(n){const g=It(a,{mcpUrl:t.mcpUrl,getToken:()=>o,storage:t.storage,timeoutMs:t.timeoutMs,now:t.now?()=>t.now().getTime():void 0}),[y,v]=await Promise.all([g.listGroups(),g.listApiKeys({page:1,page_size:100})]);r=y,i=v}else{const g=Wt(a,{baseUrl:t.baseUrl,getToken:()=>o,storage:t.storage,timeoutMs:t.timeoutMs,now:t.now}),[y,v,f]=await Promise.all([g.listAvailableGroups(),g.listApiKeys({page:1,page_size:100}),g.getUserGroupRates()]);r=y,i=v,s=f}const u=Array.isArray(r.data)?r.data:[],l=Array.isArray((e=i.data)==null?void 0:e.items)?i.data.items:[],c=s!=null&&s.data&&typeof s.data=="object"?s.data:null;if((r.status==="error"||r.status==="empty")&&u.length===0&&l.length===0)return{status:r.status==="error"?"error":"empty",data:null,fetched_at:r.fetched_at||i.fetched_at||null,source:r.source,route:n?"mcp:user_list_api_keys":"/groups/available",error:r.error||i.error};const p=t.onlyKeyedGroups!==void 0?t.onlyKeyedGroups:l.length>0,m=Rl({groups:u,keys:l,rates:c,localKeys:t.localKeys,onlyKeyedGroups:p}),d=r.status==="stale"||i.status==="stale";return{status:m.length===0?"empty":d?"stale":"live",data:m,fetched_at:r.fetched_at||i.fetched_at||(t.now?t.now():new Date).toISOString(),source:r.source!=="none"?r.source:i.source,route:n?"mcp:user_list_api_keys":"/groups/available",...r.error||i.error?{error:r.error||i.error}:{}}}function ql(a){const t={};for(const e of a)e!=null&&e.id&&(t[e.id]={id:e.id,groupName:e.groupName,platform:e.platformKey,engine:e.engine,api_key_env:e.apiKeyEnv,base_url:e.baseUrl,...e.nativeBaseUrl?{native_base_url:e.nativeBaseUrl}:{},display_name:e.displayName,description:e.description,default_ctx:e.defaultCtx,default_out:e.defaultOut,default_model:e.defaultModel,pi_api:e.piApi,pi_baseUrl:e.piBaseUrl,rate_multiplier:e.rateMultiplier,enabled:e.enabled,has_active_key:e.hasActiveKey,has_local_secret:e.hasLocalSecret,missing_secret_warning:e.missingSecretWarning});return t}const Bl=`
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
`;function jl(a,t){const e={};if(!Array.isArray(a)||!Array.isArray(t))return e;const o=new Map;for(const n of t)if(n&&typeof n.id=="number"&&Number.isFinite(n.id)&&typeof n.provider_id=="string"){const r=n.provider_id.trim();r&&o.set(n.id,r)}for(const n of a){if(!n||typeof n!="object"||String(n.status??"active").trim().toLowerCase()!=="active")continue;const r=typeof n.group_id=="number"&&Number.isFinite(n.group_id)?n.group_id:null;if(r===null)continue;const i=o.get(r);if(!i)continue;const s=typeof n.key=="string"?n.key.trim():"";s&&(e[i]||(e[i]=s))}return e}function Cr(a,t){const e={};if(!t)return e;const o=a||{};for(const[n,r]of Object.entries(t)){const i=typeof r=="string"?r.trim():"";!n||!i||o[n]!==i&&(e[n]=i)}return e}async function To(a,t){var e;const o={};for(const[i,s]of Object.entries(t||{})){const u=String(i||"").trim(),l=typeof s=="string"?s.trim():"";u&&l&&(o[u]=l)}const n=Object.keys(o);if(n.length===0)return{written:0,providers:[]};if(!((e=a?.host)!=null&&e.spawn))throw new Error("ctx.host.spawn indispon\xEDvel para gravar segredos locais com 0600");const r=await a.host.spawn("python",{args:[Bl,JSON.stringify(o)]});return r&&r.exited&&await r.exited,{written:n.length,providers:n}}async function Kl(a){var t;const{apiClient:e,group:o,saveLocalKeys:n}=a,r=String(a.keyName||`Buzz ${o.name}`).trim()||`Buzz Grupo ${o.id}`,i=await e.createApiKey({name:r,group_id:o.id});if(i.status!=="live"||!i.data)return{ok:!1,providerId:o.provider_id,groupId:o.id,error:((t=i.error)==null?void 0:t.message)||`Falha ao criar chave para ${o.name}`};const s=typeof i.data.key=="string"?i.data.key.trim():"";return s?(await n({[o.provider_id]:s}),{ok:!0,keyId:i.data.id,keyName:i.data.name||r,providerId:o.provider_id,groupId:o.id}):{ok:!1,providerId:o.provider_id,groupId:o.id,error:"A API criou a chave, mas n\xE3o retornou o segredo."}}const Mr="nm_model_catalog_snapshot_v1",Wl=5*60*1e3,Gl=10*60*1e3,Ha="chave sem segredo neste computador",Ar="as mudan\xE7as nos modelos entram em vigor depois de reiniciar o Buzz";let Tr=null;function zo(a){Tr=a}function zr(){return Tr}const cc=new Uint32Array([1116352408,1899447441,3049323471,3921009573,961987163,1508970993,2453635748,2870763221,3624381080,310598401,607225278,1426881987,1925078388,2162078206,2614888103,3248222580,3835390401,4022224774,264347078,604807628,770255983,1249150122,1555081692,1996064986,2554220882,2821834349,2952996808,3210313671,3336571891,3584528711,113926993,338241895,666307205,773529912,1294757372,1396182291,1695183700,1986661051,2177026350,2456956037,2730485921,2820302411,3259730800,3345764771,3516065817,3600352804,4094571909,275423344,430227734,506948616,659060556,883997877,958139571,1322822218,1537002063,1747873779,1955562222,2024104815,2227730452,2361852424,2428436474,2756734187,3204031479,3329325298]);function pc(a){if(typeof TextEncoder<"u")return new TextEncoder().encode(a);const t=[];for(let e=0;e<a.length;e++){let o=a.charCodeAt(e);o<128?t.push(o):o<2048?t.push(192|o>>6,128|o&63):t.push(224|o>>12,128|o>>6&63,128|o&63)}return new Uint8Array(t)}function mc(a){const t=pc(a),e=t.length*8,o=Math.ceil((t.length+9)/64)*64,n=new Uint8Array(o);n.set(t),n[t.length]=128;const r=new DataView(n.buffer);r.setUint32(o-8,Math.floor(e/4294967296),!1),r.setUint32(o-4,e>>>0,!1);let i=1779033703,s=3144134277,u=1013904242,l=2773480762,c=1359893119,p=2600822924,m=528734635,d=1541459225;const g=new Uint32Array(64);for(let y=0;y<o;y+=64){for(let k=0;k<16;k++)g[k]=r.getUint32(y+k*4,!1);for(let k=16;k<64;k++){const A=(g[k-15]>>>7|g[k-15]<<25)^(g[k-15]>>>18|g[k-15]<<14)^g[k-15]>>>3,z=(g[k-2]>>>17|g[k-2]<<15)^(g[k-2]>>>19|g[k-2]<<13)^g[k-2]>>>10;g[k]=g[k-16]+A+g[k-7]+z>>>0}let v=i,f=s,x=u,S=l,h=c,N=p,b=m,C=d;for(let k=0;k<64;k++){const A=(h>>>6|h<<26)^(h>>>11|h<<21)^(h>>>25|h<<7),z=h&N^~h&b,_=C+A+z+cc[k]+g[k]>>>0,F=(v>>>2|v<<30)^(v>>>13|v<<19)^(v>>>22|v<<10),R=v&f^v&x^f&x,I=F+R>>>0;C=b,b=N,N=h,h=S+_>>>0,S=x,x=f,f=v,v=_+I>>>0}i=i+v>>>0,s=s+f>>>0,u=u+x>>>0,l=l+S>>>0,c=c+h>>>0,p=p+N>>>0,m=m+b>>>0,d=d+C>>>0}return[i,s,u,l,c,p,m,d].map(y=>y.toString(16).padStart(8,"0")).join("")}function $r(a){if(a===null||typeof a!="object")return JSON.stringify(a);if(Array.isArray(a))return`[${a.map(e=>$r(e)).join(",")}]`;const t=a;return`{${Object.keys(t).sort().map(e=>`${JSON.stringify(e)}:${$r(t[e])}`).join(",")}}`}function Ir(a){const t={keys:[...a.keys].sort((e,o)=>e.id-o.id).map(e=>({id:e.id,name:e.name,status:e.status,group_id:e.group_id,expires_at:e.expires_at})),groups:[...a.groups].sort((e,o)=>e.id-o.id||e.provider_id.localeCompare(o.provider_id)).map(e=>({id:e.id,provider_id:e.provider_id,name:e.name,platform:e.platform,rate_multiplier:e.rate_multiplier,has_key:e.has_key,has_local_secret:e.has_local_secret,accounts:e.accounts,models:[...e.models].sort((o,n)=>o.id.localeCompare(n.id)).map(o=>({id:o.id,price:o.price,context_window:o.context_window,max_output:o.max_output,input:[...o.input].sort(),reasoning:o.reasoning,available:o.available}))}))};return mc($r(t))}function ga(a){if(a==null||a==="")return null;const t=Number(a);return Number.isFinite(t)?t:null}function Er(a,t=1){const e=Number(a);return Number.isFinite(e)&&e>0?e:t}function gc(a){const t=String(a||"").trim().toLowerCase();return t==="litellm"||t==="models.dev"||t==="openrouter"||t==="override"||t==="channel"||t==="none"?t:"none"}function fc(a,t){if(!a||typeof a!="object")return{input_per_mtok:null,output_per_mtok:null,cache_read_per_mtok:null,cache_write_per_mtok:null,source:"none",effective_multiplier:t};const e=gc(a.source),o=ga(a.input_per_mtok),n=ga(a.output_per_mtok),r=ga(a.cache_read_per_mtok),i=ga(a.cache_write_per_mtok),s=Er(a.effective_multiplier,t);return e==="none"||o===null&&n===null?{input_per_mtok:null,output_per_mtok:null,cache_read_per_mtok:null,cache_write_per_mtok:null,source:"none",effective_multiplier:s}:{input_per_mtok:o,output_per_mtok:n,cache_read_per_mtok:r,cache_write_per_mtok:i,source:e,effective_multiplier:s}}function vc(a,t){const e=String(typeof a=="string"?a:a?.id||"").trim();if(!e)return null;const o=typeof a=="object"&&a!==null?a:{},n=Array.isArray(o.input)?o.input.map(i=>String(i||"").trim()).filter(Boolean):[],r=Array.isArray(o.thinking_levels)?o.thinking_levels.map(i=>String(i||"").trim()).filter(Boolean):void 0;return{id:e,...typeof o.name=="string"&&o.name.trim()?{name:o.name.trim()}:{},price:fc(o.price,t),context_window:ga(o.context_window??o.contextWindow),max_output:ga(o.max_output??o.maxTokens),input:n,reasoning:typeof o.reasoning=="boolean"?o.reasoning:null,available:typeof o.available=="boolean"?o.available:!0,...r&&r.length>0?{thinking_levels:r}:{},...typeof o.tier=="string"&&o.tier.trim()?{tier:o.tier.trim()}:{}}}function Vl(a){const t=new Map,e=new Map,o=new Map;if(!a)return{byProviderId:t,byGroupId:e,byKeyId:o};if(Array.isArray(a)){for(const n of a){const r=String(n?.secret||"").trim();r&&(n.providerId&&t.set(String(n.providerId).trim(),r),typeof n.groupId=="number"&&Number.isFinite(n.groupId)&&e.set(n.groupId,r),typeof n.keyId=="number"&&Number.isFinite(n.keyId)&&o.set(n.keyId,r))}return{byProviderId:t,byGroupId:e,byKeyId:o}}for(const[n,r]of Object.entries(a)){const i=String(r||"").trim();i&&t.set(n.trim(),i)}return{byProviderId:t,byGroupId:e,byKeyId:o}}function Hl(a,t){if(t&&String(t).trim())return String(t).trim();const e=String(a||"").trim();return e?e.length<=10?`${e.slice(0,3)}\u2026`:`${e.slice(0,6)}\u2026${e.slice(-4)}`:""}function Fr(a,t={}){const e=t.nowIso||new Date().toISOString(),o=Vl(t.localKeys),n=Array.isArray(a?.keys)?a.keys:[],r=Array.isArray(a?.groups)?a.groups:[],i=new Set,s=new Map,u=[...r].sort((d,g)=>Number(d?.id??0)-Number(g?.id??0));for(const d of u){const g=Number(d?.id);if(!Number.isFinite(g))continue;const y=typeof d?.provider_id=="string"&&d.provider_id.trim()?d.provider_id.trim():null;if(y&&!i.has(y))i.add(y),s.set(g,y);else{const v=Mo({id:g,name:String(d?.name||""),platform:String(d?.platform||"")},i);s.set(g,v)}}const l=n.filter(d=>d&&typeof d=="object").map(d=>{const g=Number(d.id),y=typeof d.group_id=="number"&&Number.isFinite(d.group_id)?d.group_id:null,v=y!==null?s.get(y):void 0,f=!!(o.byKeyId.has(g)||y!==null&&o.byGroupId.has(y)||v&&o.byProviderId.has(v));return{id:Number.isFinite(g)?g:0,name:String(d.name||"").trim()||`Chave #${g}`,status:String(d.status||"active").trim().toLowerCase(),key_hint:Hl(null,d.key_hint),group_id:y,expires_at:typeof d.expires_at=="string"?d.expires_at:null,has_local_secret:f}}),c=new Map;for(const d of l){if(d.group_id===null)continue;const g=c.get(d.group_id)||[];g.push(d),c.set(d.group_id,g)}const p=u.filter(d=>d&&typeof d=="object").map(d=>{const g=Number(d.id),y=String(d.name||"").trim()||`Grupo #${g}`,v=Rt(d.platform,y),f=s.get(g)||Mo({id:g,name:y,platform:v},i),x=Er(d.rate_multiplier,1),S=c.get(g)||[],h=S.some(T=>T.status==="active"),N=typeof d.has_key=="boolean"?d.has_key:h,b=!!(o.byProviderId.has(f)||o.byGroupId.has(g)||S.some(T=>T.has_local_secret)),C=N&&!b,k=C?Ha:null,A=Array.isArray(d.models)?d.models:[],z=new Map;for(const T of A){const E=vc(T,x);E&&!z.has(E.id)&&z.set(E.id,E)}const _=d.endpoints&&typeof d.endpoints=="object"?d.endpoints:{},F={openai:typeof _.openai=="string"&&_.openai.trim()?_.openai.trim():st,anthropic:typeof _.anthropic=="string"&&_.anthropic.trim()?_.anthropic.trim():ft,...typeof _.gemini=="string"&&_.gemini.trim()?{gemini:_.gemini.trim()}:v==="gemini"?{gemini:Wa}:{}},R=d.accounts&&typeof d.accounts=="object"?d.accounts:null,I=R?{active:Math.max(0,Number(R.active)||0),rate_limited:Math.max(0,Number(R.rate_limited)||0),error:Math.max(0,Number(R.error)||0)}:null;return{id:Number.isFinite(g)?g:0,provider_id:f,name:y,platform:v,rate_multiplier:x,has_key:N,has_local_secret:b,warning:k,needs_key_paste:C,endpoints:F,accounts:I,models:Array.from(z.values()).sort((T,E)=>T.id.localeCompare(E.id)),keys:S}}),m=(typeof a?.hash=="string"&&a.hash.trim()?a.hash.trim():"")||Ir({keys:l,groups:p});return{generated_at:typeof a?.generated_at=="string"&&a.generated_at.trim()?a.generated_at.trim():e,synced_at:e,hash:m,source:t.source??"mcp",keys:l,groups:p}}function Ja(){return{hasChanges:!1,affectsPi:!1,groupsAdded:[],groupsRemoved:[],keysAdded:[],keysRemoved:[],groupDiffs:[],totalModelsAdded:0,totalModelsRemoved:0,totalPriceChanges:0,totalUnavailable:0}}function hc(a,t){return a.input_per_mtok!==t.input_per_mtok||a.output_per_mtok!==t.output_per_mtok||a.cache_read_per_mtok!==t.cache_read_per_mtok||a.cache_write_per_mtok!==t.cache_write_per_mtok||a.source!==t.source}function Jl(a,t){if(!a){const f=t.groups.map(N=>({id:N.id,providerId:N.provider_id,name:N.name,modelCount:N.models.length})),x=t.keys.map(N=>({id:N.id,name:N.name,groupId:N.group_id})),S=t.groups.reduce((N,b)=>N+b.models.length,0),h=t.groups.reduce((N,b)=>N+b.models.filter(C=>!C.available).length,0);return{hasChanges:f.length>0||x.length>0||S>0,affectsPi:S>0||f.length>0,groupsAdded:f,groupsRemoved:[],keysAdded:x,keysRemoved:[],groupDiffs:[],totalModelsAdded:S,totalModelsRemoved:0,totalPriceChanges:0,totalUnavailable:h}}const e=new Map;for(const f of a.groups)e.set(f.id,f);const o=new Map;for(const f of t.groups)o.set(f.id,f);const n=new Map;for(const f of a.keys)n.set(f.id,f);const r=new Map;for(const f of t.keys)r.set(f.id,f);const i=[],s=[],u=[],l=[],c=[];for(const f of t.keys)n.has(f.id)||u.push({id:f.id,name:f.name,groupId:f.group_id});for(const f of a.keys)r.has(f.id)||l.push({id:f.id,name:f.name,groupId:f.group_id});let p=0,m=0,d=0,g=0;for(const f of t.groups){const x=e.get(f.id);if(!x){i.push({id:f.id,providerId:f.provider_id,name:f.name,modelCount:f.models.length}),p+=f.models.length,g+=f.models.filter(z=>!z.available).length;continue}const S=new Map;for(const z of x.models)S.set(z.id,z);const h=new Map;for(const z of f.models)h.set(z.id,z);const N=[],b=[],C=[],k=[],A=[];for(const z of f.models){const _=S.get(z.id);_?(hc(_.price,z.price)&&C.push({modelId:z.id,beforeInput:_.price.input_per_mtok,afterInput:z.price.input_per_mtok,beforeOutput:_.price.output_per_mtok,afterOutput:z.price.output_per_mtok}),_.available&&!z.available?k.push(z.id):!_.available&&z.available&&A.push(z.id)):(N.push(z.id),z.available||k.push(z.id))}for(const z of x.models)h.has(z.id)||b.push(z.id);(N.length>0||b.length>0||C.length>0||k.length>0||A.length>0)&&(c.push({groupId:f.id,providerId:f.provider_id,groupName:f.name,modelsAdded:N,modelsRemoved:b,priceChanges:C,becameUnavailable:k,becameAvailable:A}),p+=N.length,m+=b.length,d+=C.length,g+=k.length)}for(const f of a.groups)o.has(f.id)||(s.push({id:f.id,providerId:f.provider_id,name:f.name}),m+=f.models.length);const y=i.length>0||s.length>0||u.length>0||l.length>0||c.length>0,v=i.length>0||s.length>0||p>0||m>0||d>0||c.some(f=>f.becameUnavailable.length>0||f.becameAvailable.length>0);return{hasChanges:y,affectsPi:v,groupsAdded:i,groupsRemoved:s,keysAdded:u,keysRemoved:l,groupDiffs:c,totalModelsAdded:p,totalModelsRemoved:m,totalPriceChanges:d,totalUnavailable:g}}function Xl(a){if(!a.hasChanges)return null;const t=[];for(const o of a.groupsAdded)t.push(o.modelCount>0?`+grupo ${o.name} (${o.modelCount} ${o.modelCount===1?"modelo":"modelos"})`:`+grupo ${o.name}`);for(const o of a.groupsRemoved)t.push(`-grupo ${o.name}`);for(const o of a.groupDiffs){const n=[];o.modelsAdded.length>0&&n.push(`+${o.modelsAdded.length} ${o.modelsAdded.length===1?"modelo":"modelos"}`),o.modelsRemoved.length>0&&n.push(`-${o.modelsRemoved.length} ${o.modelsRemoved.length===1?"modelo":"modelos"}`),o.priceChanges.length>0&&n.push(`${o.priceChanges.length} ${o.priceChanges.length===1?"pre\xE7o atualizado":"pre\xE7os atualizados"}`),o.becameUnavailable.length>0&&n.push(`${o.becameUnavailable.length} ${o.becameUnavailable.length===1?"indispon\xEDvel":"indispon\xEDveis"}`),o.becameAvailable.length>0&&n.push(`${o.becameAvailable.length} ${o.becameAvailable.length===1?"reativado":"reativados"}`),n.length>0&&t.push(`${o.groupName}: ${n.join(", ")}`)}if(t.length===0&&(a.keysAdded.length>0&&t.push(`+${a.keysAdded.length} ${a.keysAdded.length===1?"chave":"chaves"}`),a.keysRemoved.length>0&&t.push(`-${a.keysRemoved.length} ${a.keysRemoved.length===1?"chave":"chaves"}`)),t.length===0)return null;const e=t.join(" \xB7 ");return a.affectsPi?`${e} \u2014 ${Ar}`:e}function Zl(a,t={}){const e=[];for(const o of a.groups){if(!o.models||o.models.length===0)continue;const n=Rt(o.platform,o.name)==="anthropic",r=n?"anthropic-messages":"openai-completions",i=n?o.endpoints.anthropic||ft:o.endpoints.openai||st,s=o.models.filter(l=>l.available!==!1).map(l=>{const c={id:l.id,name:l.name||l.id};return typeof l.context_window=="number"&&Number.isFinite(l.context_window)&&l.context_window>0&&(c.contextWindow=l.context_window),typeof l.max_output=="number"&&Number.isFinite(l.max_output)&&l.max_output>0&&(c.maxTokens=l.max_output),typeof l.reasoning=="boolean"&&(c.reasoning=l.reasoning),Array.isArray(l.thinking_levels)&&l.thinking_levels.length>0&&(c.thinkingLevels=[...l.thinking_levels]),Array.isArray(l.input)&&l.input.length>0&&(c.input=[...l.input]),l.price.source!=="none"&&l.price.input_per_mtok!==null&&l.price.output_per_mtok!==null&&(c.cost={input:l.price.input_per_mtok,output:l.price.output_per_mtok,...l.price.cache_read_per_mtok!==null?{cacheRead:l.price.cache_read_per_mtok}:{},...l.price.cache_write_per_mtok!==null?{cacheWrite:l.price.cache_write_per_mtok}:{}}),typeof l.tier=="string"&&l.tier.trim()&&(c.tier=l.tier.trim()),c});if(s.length===0)continue;const u=o.name.toLowerCase().startsWith("nexusmind")?o.name:`NexusMind ${o.name}`;e.push({id:o.provider_id,name:u,api:r,baseUrl:i,models:s})}return{version:1,generatedAt:a.generated_at,source:t.sourceVersion||"nexusmind-buzz-plugin",providers:e}}function Ql(a){const t={};for(const e of a.groups){if(!e.models||e.models.length===0)continue;const o=Ta(e.platform,e.name),n=o.engine,r=n==="anthropic"?e.endpoints.anthropic||ft:e.endpoints.openai||st,i=e.models.filter(u=>u.available!==!1).map(u=>{const l={name:u.id};return typeof u.context_window=="number"&&Number.isFinite(u.context_window)&&u.context_window>0&&(l.context_limit=u.context_window),u.price.source!=="none"&&u.price.input_per_mtok!==null&&u.price.output_per_mtok!==null&&(l.input_token_cost=u.price.input_per_mtok/1e6,l.output_token_cost=u.price.output_per_mtok/1e6),l});if(i.length===0)continue;const s=e.name.toLowerCase().startsWith("nexusmind")?e.name:`NexusMind ${e.name}`;t[`custom_${e.provider_id}`]={name:`custom_${e.provider_id}`,engine:n,display_name:s,description:`Grupo ${e.name} (${o.label}) via NexusMind Gateway`,api_key_env:o.apiKeyEnv,base_url:r,models:i,supports_streaming:!0,requires_auth:!0}}return t}function Yl(a,t={}){return async({piCatalog:e,gooseProviders:o})=>{var n;if(!((n=a?.host)!=null&&n.writeFile))return{piWritten:!1,gooseWritten:!1,piPath:null,goosePaths:[]};const r=`${(t.piAgentDir||"~/.pi/agent/packages/nexusmind").replace(/\/+$/,"")}/catalog.json`,i=t.gooseConfigDir||"~/.config/goose/custom_providers";let s=!1,u=!1;const l=[];try{await a.host.writeFile(r,`${JSON.stringify(e,null,2)}
`),s=!0}catch(c){return{piWritten:!1,gooseWritten:!1,piPath:r,goosePaths:l,error:c!=null&&c.message?String(c.message):"Falha ao gravar catalog.json do Pi"}}try{for(const[c,p]of Object.entries(o)){const m=`${i.replace(/\/+$/,"")}/${c}.json`;await a.host.writeFile(m,`${JSON.stringify(p,null,2)}
`),l.push(m)}u=l.length>0}catch(c){return{piWritten:s,gooseWritten:!1,piPath:r,goosePaths:l,error:c!=null&&c.message?String(c.message):"Falha ao gravar provedores Goose"}}return{piWritten:s,gooseWritten:u,piPath:r,goosePaths:l}}}function yc(){try{if(typeof localStorage<"u"&&localStorage)return localStorage}catch{}return null}function bc(a){if(!a)return null;try{const t=a.getItem(Mr);if(!t)return null;const e=JSON.parse(t);if(e&&typeof e=="object"&&typeof e.hash=="string"&&Array.isArray(e.groups))return e}catch{}return null}function Or(a,t){if(a)try{a.setItem(Mr,JSON.stringify(t))}catch{}}async function xc(a,t,e,o){var n,r,i,s;const[u,l]=await Promise.all([t.listApiKeys({page:1,page_size:100},{bypassCache:!0}),t.listGroups({bypassCache:!0})]),c=Array.isArray((n=u.data)==null?void 0:n.items)?u.data.items:[],p=Array.isArray(l.data)?l.data:[];if(u.status==="error"&&l.status==="error"&&c.length===0&&p.length===0)return{ok:!1,error:((r=u.error)==null?void 0:r.message)||((i=l.error)==null?void 0:i.message)||"Falha ao carregar chaves e grupos no fallback"};const m=new Map;for(const h of p)h&&typeof h.id=="number"&&m.set(h.id,h);for(const h of c)h!=null&&h.group&&typeof h.group.id=="number"&&!m.has(h.group.id)?m.set(h.group.id,h.group):typeof h?.group_id=="number"&&!m.has(h.group_id)&&m.set(h.group_id,{id:h.group_id,name:h.name||`Grupo #${h.group_id}`,description:"",platform:"",rate_multiplier:1,is_exclusive:!1,status:"active",subscription_type:"standard",daily_limit_usd:null,weekly_limit_usd:null,monthly_limit_usd:null});const d=Vl(e),g=new Set,y=Array.from(m.values()).sort((h,N)=>h.id-N.id),v=[],f=[],x={};for(const h of y){const N=Rt(h.platform,h.name),b=Mo(h,g),C=Er(h.rate_multiplier,1),k=c.filter(E=>E&&E.group_id===h.id);let A=d.byProviderId.get(b)||d.byGroupId.get(h.id)||"";const z=k.map(E=>{const w=String(E.status||"active").toLowerCase()==="active"&&typeof E.key=="string"&&E.key.trim()?E.key.trim():"",B=d.byKeyId.get(E.id)||w||A;w&&!x[b]&&(x[b]=w),!A&&B&&(A=B);const L={id:E.id,name:String(E.name||`Chave #${E.id}`),status:String(E.status||"active").toLowerCase(),key_hint:Hl(E.key,E.key_hint),group_id:h.id,expires_at:typeof E.expires_at=="string"?E.expires_at:null,has_local_secret:!!B};return v.push(L),L}),_=z.some(E=>E.status==="active")||!!A,F=!!A,R=_&&!F,I=R?Ha:null;let T=[];if(F&&(s=a?.host)!=null&&s.request)try{const E=await a.host.request({url:`${st}/models`,method:"GET",headers:{Authorization:`Bearer ${A}`,Accept:"application/json","User-Agent":"BuzzDesktop/2.3"},timeoutMs:12e3});if(E.status>=200&&E.status<300&&E.body){const w=JSON.parse(E.body),B=Array.isArray(w?.data)?w.data:Array.isArray(w)?w:[],L=new Set;for(const X of B){const M=String(typeof X=="string"?X:X?.id||"").trim();!M||L.has(M)||(L.add(M),T.push({id:M,price:{input_per_mtok:null,output_per_mtok:null,cache_read_per_mtok:null,cache_write_per_mtok:null,source:"none",effective_multiplier:C},context_window:ga(X?.context_window??X?.context_length),max_output:ga(X?.max_output??X?.max_completion_tokens),input:Array.isArray(X?.input)?X.input:[],reasoning:typeof X?.reasoning=="boolean"?X.reasoning:null,available:!0}))}T.sort((X,M)=>X.id.localeCompare(M.id))}}catch{}f.push({id:h.id,provider_id:b,name:String(h.name||`Grupo #${h.id}`).trim(),platform:N,rate_multiplier:C,has_key:_,has_local_secret:F,warning:I,needs_key_paste:R,endpoints:{openai:st,anthropic:ft,...N==="gemini"?{gemini:Wa}:{}},accounts:null,models:T,keys:z})}const S=Ir({keys:v,groups:f});return{ok:!0,snapshot:{generated_at:o,synced_at:o,hash:S,source:"fallback",keys:v,groups:f},discoveredSecrets:x}}function ra(a){const t=a!==void 0?a:Tr;return!t||!Array.isArray(t.groups)?[]:t.groups}function Xa(a,t){const e=ra(t).find(o=>{if(typeof a=="number")return o.id===a;const n=String(a||"").trim().toLowerCase();return o.provider_id.toLowerCase()===n||o.name.toLowerCase()===n||String(o.id)===n});return e?e.models:[]}function Lr(a,t,e){const o=String(a||"").trim();if(!o)return null;if(t!=null&&t!==""){const n=Xa(t,e).find(r=>r.id===o);return n?n.price:null}for(const n of ra(e)){const r=n.models.find(i=>i.id===o);if(r)return r.price}return null}function $o(a,t={}){return(a||[]).map(e=>{var o,n,r;const i=Ta(e.platform,e.name),s=e.keys.find(m=>m.status==="active")||e.keys[0]||null,u=typeof t[e.provider_id]=="string"?t[e.provider_id].trim():"",l=e.has_key,c=e.has_key?e.warning||null:"Sem chave ativa vinculada a este grupo",p=e.name.toLowerCase().startsWith("nexusmind")?e.name:`NexusMind ${e.name}`;return{id:e.provider_id,groupId:e.id,platformKey:i.platformKey,platformLabel:i.label,groupName:e.name,displayName:p,description:`Grupo ${e.name} (${i.label}) \xB7 ${e.models.length} modelos`,logoKey:i.logoKey,accentToken:i.accentToken,accentSoftToken:i.accentSoftToken,accentBorderToken:i.accentBorderToken,rateMultiplier:e.rate_multiplier,subscriptionType:"standard",isExclusive:!1,status:"active",hasActiveKey:e.has_key,enabled:l,disabledReason:c,activeKeyId:s?.id??null,activeKeyName:s?.name??null,defaultKey:u,defaultModel:((o=e.models[0])==null?void 0:o.id)||i.defaultModel,defaultCtx:((n=e.models[0])==null?void 0:n.context_window)||i.defaultCtx,defaultOut:((r=e.models[0])==null?void 0:r.max_output)||i.defaultOut,engine:i.engine,baseUrl:e.endpoints.openai||i.baseUrl,nativeBaseUrl:e.endpoints.gemini||i.nativeBaseUrl,piApi:i.piApi,piBaseUrl:i.piApi==="anthropic-messages"?e.endpoints.anthropic||i.piBaseUrl:e.endpoints.openai||i.piBaseUrl,apiKeyEnv:i.apiKeyEnv,isGenericPlatform:i.isGeneric,isOfflineFallback:!1,hasLocalSecret:!!u,missingSecretWarning:e.needs_key_paste?e.warning||`chave ${e.name} sem segredo neste computador`:null}})}function es(a,t={}){const e=t.storage!==void 0?t.storage:yc(),o=t.staleMs??Wl,n=t.pollIntervalMs??Gl,r=t.now??(()=>Date.now()),i=t.targetWriter??Yl(a,{piAgentDir:t.piAgentDir,gooseConfigDir:t.gooseConfigDir}),s=t.mcpClient??It(a,{mcpUrl:t.mcpUrl,getToken:t.getToken??(()=>null),storage:e,now:r});let u=bc(e);u&&zo(u);let l=null,c=null;const p=new Set,m=h=>{for(const N of p)try{N(h)}catch{}},d=()=>{if(!(u!=null&&u.synced_at))return!0;const h=Date.parse(u.synced_at);return Number.isFinite(h)?r()-h>=o:!0};async function g(h={}){var N,b,C;const k=!!h.force,A=h.reason??(k?"manual":"open");if(A==="open"&&!k&&u&&!d())return{status:"fresh",reason:A,source:"cache",unchanged:!0,filesWritten:!1,snapshot:u,diff:Ja(),banner:null,writeResult:null};const z=new Date(r()).toISOString(),_=t.getLocalKeys?await Promise.resolve(t.getLocalKeys()).catch(()=>({})):{},F=Array.isArray(_)?Object.fromEntries(_.filter(D=>D?.providerId&&D?.secret).map(D=>[String(D.providerId).trim(),String(D.secret).trim()])):{..._||{}},R=async D=>{var K;const te=Cr(F,D);if(Object.keys(te).length===0)return F;try{t.saveLocalKeys?await t.saveLocalKeys(te):(K=a?.host)!=null&&K.spawn&&await To(a,te),Object.assign(F,te)}catch{}return F},I=async D=>{if(!t.fetchAccountKeys||!Array.isArray(D)||D.length===0)return!1;const K=await t.fetchAccountKeys().catch(()=>null);if(!Array.isArray(K)||K.length===0)return!1;const te=jl(K,D);return Object.keys(Cr(F,te)).length===0?!1:(await R(te),!0)},T=u,E=!k&&T!=null&&T.hash?T.hash:void 0;let w=null,B=!1;if(t.forceFallback)B=!0;else{const D=await s.getModelCatalog(E?{if_none_match:E}:{},{bypassCache:!0});if(D.status==="live"&&D.data){const K=D.data;if(K&&typeof K=="object"&&K.unchanged===!0&&T){const ge=await I(T.groups)?T.groups.map(ie=>{const pe=ie.has_local_secret||!!F[ie.provider_id],q=ie.has_key&&!pe;return{...ie,has_local_secret:pe,needs_key_paste:q,warning:q?Ha:null}}):T.groups,de={...T,groups:ge,synced_at:z};u=de,zo(de),Or(e,de);const U={status:"unchanged",reason:A,source:"mcp",unchanged:!0,filesWritten:!1,snapshot:de,diff:Ja(),banner:null,writeResult:null};return m(U),U}const te=Fr(K,{localKeys:_,nowIso:z,source:"mcp"});w=await I(te.groups)?Fr(K,{localKeys:F,nowIso:z,source:"mcp"}):te}else if(D.status==="error"&&ic((N=D.error)==null?void 0:N.http_status,(b=D.error)==null?void 0:b.message))B=!0;else{const K={status:"error",reason:A,source:"none",unchanged:!0,filesWritten:!1,snapshot:T,diff:Ja(),banner:null,writeResult:null,error:((C=D.error)==null?void 0:C.message)||"Falha ao sincronizar cat\xE1logo via MCP"};return m(K),K}}if(B){const D=await xc(a,s,_,z);if(!D.ok){const K={status:"error",reason:A,source:"none",unchanged:!0,filesWritten:!1,snapshot:T,diff:Ja(),banner:null,writeResult:null,error:D.error};return m(K),K}await R(D.discoveredSecrets),await I(D.snapshot.groups)||Object.keys(D.discoveredSecrets).length>0?w={...D.snapshot,groups:D.snapshot.groups.map(K=>{const te=K.has_local_secret||!!F[K.provider_id],ge=K.has_key&&!te;return{...K,has_local_secret:te,needs_key_paste:ge,warning:ge?Ha:null}})}:w=D.snapshot}if(!w){const D={status:"error",reason:A,source:"none",unchanged:!0,filesWritten:!1,snapshot:T,diff:Ja(),banner:null,writeResult:null,error:"Cat\xE1logo vazio ou inv\xE1lido"};return m(D),D}if(T&&T.hash===w.hash){const D={...T,synced_at:z};u=D,zo(D),Or(e,D);const K={status:"unchanged",reason:A,source:w.source,unchanged:!0,filesWritten:!1,snapshot:D,diff:Ja(),banner:null,writeResult:null};return m(K),K}const L=Jl(T,w),X=Zl(w,{sourceVersion:t.sourceVersion}),M=Ql(w),P=await i({snapshot:w,piCatalog:X,gooseProviders:M});u=w,zo(w),Or(e,w);const V=Xl(L),ae={status:"updated",reason:A,source:w.source,unchanged:!1,filesWritten:!!(P!=null&&P.piWritten||P!=null&&P.gooseWritten),snapshot:w,diff:L,banner:V,writeResult:P,...P!=null&&P.error?{error:P.error}:{}};return m(ae),ae}function y(h={}){return l||(l=g(h).finally(()=>{l=null}),l)}function v(){return f(),y({force:!1,reason:"open"}),c=setInterval(()=>{y({force:!1,reason:"interval"})},n),()=>f()}function f(){c!==null&&(clearInterval(c),c=null)}function x(){return y({force:!0,reason:"key_change"})}function S(h){return p.add(h),()=>{p.delete(h)}}return{sync:y,startAutoRefresh:v,stopAutoRefresh:f,notifyKeyChanged:x,subscribe:S,isStale:d,getSnapshot:()=>u,groupsWithModels:()=>ra(u),modelsByGroup:h=>Xa(h,u),priceOf:(h,N)=>Lr(h,N,u)}}const ts="https://nexusmind.digital/api/v1",as="nexusmind_channel_monitor_v2_cache:",os=[{value:"90m",label:"90 min"},{value:"24h",label:"24 h"},{value:"7d",label:"7 dias"},{value:"30d",label:"30 dias"}];function Za(a,t){const e=new URLSearchParams;if(a!=null&&a.range&&e.set("range",a.range),a!=null&&a.platforms&&a.platforms.length>0){const n=a.platforms.map(r=>r.trim()).filter(Boolean);n.length>0&&e.set("platform",n.join(","))}if(a!=null&&a.models&&a.models.length>0){const n=a.models.map(r=>r.trim()).filter(Boolean);n.length>0&&e.set("model",n.join(","))}if(a!=null&&a.group_ids&&a.group_ids.length>0){const n=a.group_ids.filter(r=>Number.isInteger(r)&&r>0);n.length>0&&e.set("group_id",n.join(","))}t&&e.set("group_by",t);const o=e.toString();return o?`?${o}`:""}function kc(a){var t,e;try{const o=(e=(t=globalThis?.localStorage)==null?void 0:t.getItem)==null?void 0:e.call(t,a);if(!o)return null;const n=JSON.parse(o);return n&&typeof n=="object"&&"data"in n&&typeof n.fetched_at=="string"?n:null}catch{return null}}function wc(a,t,e){var o,n;try{(n=(o=globalThis?.localStorage)==null?void 0:o.setItem)==null||n.call(o,a,JSON.stringify({data:t,fetched_at:e}))}catch{}}function _c(a){if(!a||!a.trim())return{ok:!1,error:"Resposta vazia do gateway"};let t;try{t=JSON.parse(a)}catch{return{ok:!1,error:"JSON inv\xE1lido retornado pelo gateway"}}if(t&&typeof t=="object"&&"code"in t){if(t.code!==0){const e=t.message||t.reason||`Erro API (code=${t.code})`;return{ok:!1,error:String(e)}}return{ok:!0,data:t.data}}return{ok:!0,data:t}}async function Io(a,t,e,o,n,r){var i;const s=(r!=null&&r.now?r.now():new Date).toISOString(),u=`${(r?.baseUrl||ts).replace(/\/+$/,"")}/channel-monitor-v2/${e}${o}`,l=r?.useCache!==!1,c=`${as}${e}${o}`,p=(g,y)=>{if(l){const v=kc(c);if(v&&v.data!==null&&v.data!==void 0)return{status:"stale",data:v.data,fetched_at:v.fetched_at,http_status:y,error:g,source:"cache"}}return{status:"error",data:null,fetched_at:s,http_status:y,error:g,source:"none"}},m=String(t||"").trim();if(!m)return p("Token de autentica\xE7\xE3o ausente");const d=a?.host;if(!d||typeof d.request!="function")return p("ctx.host.request indispon\xEDvel neste runtime");try{const g=await d.request({url:u,method:"GET",headers:{Authorization:`Bearer ${m}`,Accept:"application/json","User-Agent":"BuzzDesktop/NexusMindQualityV2"},timeoutMs:r?.timeoutMs??12e3}),y=Number(g?.status||0),v=typeof g?.body=="string"?g.body:"";if(y<200||y>=300){let S=`HTTP ${y||"ERR"}`;try{const h=v?JSON.parse(v):null,N=h?.message||((i=h?.error)==null?void 0:i.message)||h?.reason;N&&(S=`HTTP ${y}: ${String(N)}`)}catch{}return p(S,y||void 0)}const f=_c(v);if(!f.ok)return p(f.error,y);const x=f.data;return x==null||n(x)?{status:"empty",data:x??null,fetched_at:s,http_status:y,source:"channel-monitor-v2"}:(l&&wc(c,x,s),{status:"live",data:x,fetched_at:s,http_status:y,source:"channel-monitor-v2"})}catch(g){const y=g!=null&&g.message?String(g.message):String(g||"Falha de rede");return p(y)}}function Sc(a){var t,e,o,n,r,i;if(!a||typeof a!="object")return!0;const s=Array.isArray(a.trend)&&a.trend.length>0,u=a.metrics,l=typeof u?.success_rate=="number"&&(u.success_rate>0||typeof u.error_rate=="number"&&u.error_rate>0),c=((t=u?.ttft)==null?void 0:t.p50_ms)!==null&&((e=u?.ttft)==null?void 0:e.p50_ms)!==void 0||((o=u?.duration)==null?void 0:o.p50_ms)!==null&&((n=u?.duration)==null?void 0:n.p50_ms)!==void 0,p=((r=a.health)==null?void 0:r.score)!==null&&((i=a.health)==null?void 0:i.score)!==void 0;return!s&&!l&&!c&&!p}async function ns(a,t,e,o){const n=Za(e);return Io(a,t,"dimensions",n,r=>(!Array.isArray(r?.platforms)||r.platforms.length===0)&&(!Array.isArray(r?.groups)||r.groups.length===0)&&(!Array.isArray(r?.models)||r.models.length===0),o)}async function rs(a,t,e,o){const n=Za(e);return Io(a,t,"snapshot",n,Sc,o)}async function Pr(a,t,e,o){const n=Za(e);return Io(a,t,"models",n,r=>!Array.isArray(r?.items)||r.items.length===0,o)}async function is(a,t,e,o="platform_model",n){const r=Za(e,o);return Io(a,t,"matrix",r,i=>!Array.isArray(i?.items)||i.items.length===0,n)}async function ls(a,t,e,o){const n=Za(e);return Io(a,t,"errors",n,r=>!Array.isArray(r?.items)||r.items.length===0,o)}async function Dr(a,t,e,o="platform_model",n){if(on(t)){const c={status:"empty",data:null,fetched_at:(n!=null&&n.now?n.now():new Date).toISOString(),source:"none"};return{dimensions:c,snapshot:c,models:c,matrix:c,errors:c}}const[r,i,s,u,l]=await Promise.all([ns(a,t,e,n),rs(a,t,e,n),Pr(a,t,e,n),is(a,t,e,o,n),ls(a,t,e,n)]);return{dimensions:r,snapshot:i,models:s,matrix:u,errors:l}}function fa(a){if(typeof a!="number"||!Number.isFinite(a))return null;const t=a<=1&&a>=0?a*100:a;return Math.max(0,Math.min(100,t))}function Ur(a){const t=fa(a);return t===null?"\u2014":`${t.toFixed(1)}%`}function Rr(a){const t=fa(a);return t===null?"\u2014":`${t.toFixed(2)}%`}function ht(a){return typeof a!="number"||!Number.isFinite(a)?"\u2014":a>=1e3?`${(a/1e3).toFixed(2)}s`:`${Math.round(a)}ms`}function fn(a,t=Date.now()){if(!a)return"\u2014";const e=Date.parse(a);if(!Number.isFinite(e))return"\u2014";const o=Math.max(0,Math.floor((t-e)/1e3));if(o<10)return"agora";if(o<60)return`h\xE1 ${o}s`;const n=Math.floor(o/60);if(n<60)return`h\xE1 ${n}min`;const r=Math.floor(n/60);return r<24?`h\xE1 ${r}h`:`h\xE1 ${Math.floor(r/24)}d`}function ss(a,t){var e,o,n,r,i,s;const u=t||{},l=new Map;for(const[m,d]of Object.entries(u))d&&d.model&&(l.set(m.toLowerCase(),d),l.set(d.model.toLowerCase(),d));const c=new Set,p=[];for(const m of a||[]){if(!(m!=null&&m.model))continue;const d=u[m.model]||l.get(m.model.toLowerCase())||null;d!=null&&d.model&&c.add(d.model.toLowerCase());const g=m.metrics,y=typeof g?.success_rate=="number"&&(g.success_rate>0||typeof g.error_rate=="number"&&g.error_rate>0||g.request_count>0);p.push({key:`${m.platform||"unknown"}::${m.model}`,platform:m.platform||"\u2014",model:m.model,availabilityPct:y?fa(g.success_rate):null,errorRatePct:y?fa(g.error_rate):null,ttftP50Ms:typeof((e=g?.ttft)==null?void 0:e.p50_ms)=="number"?g.ttft.p50_ms:null,ttftP95Ms:typeof((o=g?.ttft)==null?void 0:o.p95_ms)=="number"?g.ttft.p95_ms:null,durationP50Ms:typeof((n=g?.duration)==null?void 0:n.p50_ms)=="number"?g.duration.p50_ms:null,durationP95Ms:typeof((r=g?.duration)==null?void 0:r.p95_ms)=="number"?g.duration.p95_ms:null,healthBand:((i=m.health)==null?void 0:i.overall)||"unknown",healthScore:typeof((s=m.health)==null?void 0:s.score)=="number"?m.health.score:null,hasGatewayData:!0,bench:d})}for(const m of Object.values(u))m!=null&&m.model&&(c.has(m.model.toLowerCase())||p.push({key:`bench::${m.model}`,platform:m.group?m.group.replace(/^nexusmind_/,""):"local",model:m.model,availabilityPct:null,errorRatePct:null,ttftP50Ms:null,ttftP95Ms:null,durationP50Ms:null,durationP95Ms:null,healthBand:"unknown",healthScore:null,hasGatewayData:!1,bench:m}));return p}function ds(a){const t=a.platform||"unknown";return a.group_name?`${t} \xB7 ${a.group_name}`:a.group_id?`${t} #${a.group_id}`:t}function us(a){const t=new Set,e=new Set,o={};for(const n of a?.items||[]){const r=ds(n),i=n.model||"(todos)";t.add(r),e.add(i),o[r]||(o[r]={}),o[r][i]=n}return{channels:Array.from(t).sort((n,r)=>n.localeCompare(r)),models:Array.from(e).sort((n,r)=>n.localeCompare(r)),cells:o}}const cs="overview_snapshot_v1";function ps(a){const t=Il(a,cs);return t!=null&&t.data?{snapshot:t.data,fetched_at:t.fetched_at}:null}function qr(a,t){wr(a,cs,t,t.generatedAt,"overview:snapshot")}const Nc=["janeiro","fevereiro","mar\xE7o","abril","maio","junho","julho","agosto","setembro","outubro","novembro","dezembro"],Cc=["jan","fev","mar","abr","mai","jun","jul","ago","set","out","nov","dez"];function We(a){if(typeof a=="number"&&Number.isFinite(a))return a;if(typeof a=="string"&&a.trim()!==""){const t=Number(a);if(Number.isFinite(t))return t}return null}function za(a){const t=We(a);if(t===null)return"\u2014";const e=Math.abs(t),o=new Intl.NumberFormat("pt-BR",{minimumFractionDigits:2,maximumFractionDigits:2}).format(e);return t<0?`-US$ ${o}`:`US$ ${o}`}function ia(a){const t=We(a);return t===null?"\u2014":new Intl.NumberFormat("pt-BR",{maximumFractionDigits:0}).format(Math.round(t))}function vn(a){const t=We(a);if(t===null)return"\u2014";const e=Math.abs(t),o=t<0?"-":"";return e>=1e9?`${o}${new Intl.NumberFormat("pt-BR",{maximumFractionDigits:2}).format(e/1e9)}B`:e>=1e6?`${o}${new Intl.NumberFormat("pt-BR",{maximumFractionDigits:1}).format(e/1e6)}M`:e>=1e3?`${o}${new Intl.NumberFormat("pt-BR",{maximumFractionDigits:1}).format(e/1e3)}k`:ia(t)}function hn(a){const t=We(a);return t===null||t<0?"\u2014":t>=1e3?`${new Intl.NumberFormat("pt-BR",{minimumFractionDigits:1,maximumFractionDigits:1}).format(t/1e3)} s`:`${Math.round(t)} ms`}function Eo(a,t=1){const e=We(a);return e===null?"\u2014":`${new Intl.NumberFormat("pt-BR",{minimumFractionDigits:t,maximumFractionDigits:t}).format(e)}%`}function Br(a){const t=a.getUTCDate(),e=Nc[a.getUTCMonth()]??"";return`${t} de ${e}`}function Mc(a){const t=/^(\d{4})-(\d{2})-(\d{2})/.exec(String(a||"").trim());if(!t)return String(a||"");const e=Number(t[3]),o=Number(t[2])-1,n=Cc[o]??t[2];return`${e} ${n}`}function ms(a){const t=new Date(a),e=t.getUTCFullYear(),o=String(t.getUTCMonth()+1).padStart(2,"0"),n=String(t.getUTCDate()).padStart(2,"0");return`${e}-${o}-${n}`}function Ac(a,t){const e=/^(\d{4})-(\d{2})-(\d{2})/.exec(a);if(!e)return a;const o=Date.UTC(Number(e[1]),Number(e[2])-1,Number(e[3]));return ms(o+t*864e5)}function $a(a,t){const e=t?.http_status??null,o=String(t?.message||"").trim();return Ma(e,o)||o===Mt?Mt:e===403?`N\xE3o foi poss\xEDvel carregar ${a}: sem permiss\xE3o (HTTP 403).`:typeof e=="number"&&e>0?`N\xE3o foi poss\xEDvel carregar ${a}: HTTP ${e}.`:o?`N\xE3o foi poss\xEDvel carregar ${a}: ${o}.`:`N\xE3o foi poss\xEDvel carregar ${a}.`}function jr(a,t){if(!Array.isArray(a)||a.length===0)return[];const e=new Map;for(const o of a){const n=String(o?.date||"").slice(0,10);if(!/^\d{4}-\d{2}-\d{2}$/.test(n)||n>t)continue;const r=Math.max(0,We(o.actual_cost)??We(o.cost)??0),i=Math.max(0,We(o.total_tokens)??(We(o.input_tokens)??0)+(We(o.output_tokens)??0)),s=Math.max(0,We(o.requests)??0),u=e.get(n);u?(u.cost+=r,u.tokens+=i,u.requests+=s):e.set(n,{date:n,labelShort:Mc(n),cost:r,tokens:i,requests:s,isPartialToday:n===t})}return Array.from(e.values()).sort((o,n)=>o.date.localeCompare(n.date))}function Kr(a,t,e=7){const o=a.filter(m=>!m.isPartialToday&&m.date<t).sort((m,d)=>m.date.localeCompare(d.date));if(o.length===0)return{avgDailyCost:null,avgDailyTokens:null,avgDailyRequests:null,completeDaysUsed:0,hasHistory:!1};const n=o.slice(-Math.max(1,e)),r=n.length,i=n.reduce((m,d)=>m+d.cost,0),s=n.reduce((m,d)=>m+d.tokens,0),u=n.reduce((m,d)=>m+d.requests,0),l=i/r,c=s/r,p=u/r;return{avgDailyCost:l,avgDailyTokens:c,avgDailyRequests:p,completeDaysUsed:r,hasHistory:l>0}}function Wr(a,t,e=Date.now()){if(a===null||!Number.isFinite(a))return{days:null,avgDailyCost:t,estimatedDateLabel:null,sentence:"Ainda sem hist\xF3rico para estimar a dura\xE7\xE3o do saldo",hasHistory:!1};if(t===null||!Number.isFinite(t)||t<=0)return{days:null,avgDailyCost:null,estimatedDateLabel:null,sentence:"Ainda sem hist\xF3rico para estimar a dura\xE7\xE3o do saldo",hasHistory:!1};const o=Math.max(0,a)/t,n=Math.floor(o),r=za(t);if(n<=0)return{days:0,avgDailyCost:t,estimatedDateLabel:Br(new Date(e)),sentence:`No ritmo dos \xFAltimos 7 dias (${r}/dia), o saldo deve se esgotar hoje.`,hasHistory:!0};const i=new Date(e+n*864e5),s=Br(i),u=n===1?"dia":"dias";return{days:n,avgDailyCost:t,estimatedDateLabel:s,sentence:`No ritmo dos \xFAltimos 7 dias (${r}/dia), dura cerca de ${ia(n)} ${u} \u2014 at\xE9 ${s}.`,hasHistory:!0}}const Tc=2*60*60*1e3,zc=24*60*60*1e3;function Ia(a,t,e=!0,o=new Date){const n=o instanceof Date?o:new Date(o);if(!Number.isFinite(n.getTime()))return{pct:null,label:"",tone:"neutral"};const r=((n.getHours()*60+n.getMinutes())*60+n.getSeconds())*1e3+n.getMilliseconds();if(r<Tc)return{pct:null,label:"",tone:"neutral"};if(a===null||t===null||!Number.isFinite(a)||!Number.isFinite(t)||t<=0)return{pct:null,label:"",tone:"neutral"};const i=Math.min(1,r/zc),s=t*i;if(s<=0)return{pct:null,label:"",tone:"neutral"};const u=(a-s)/s*100,l=Math.round(u),c=`${l>0?"+":l<0?"\u2212":""}${Math.abs(l)}% contra o mesmo hor\xE1rio`;let p="neutral";return e?p=l<=0?"ok":"warn":p=l>=0?"ok":"warn",{pct:u,label:c,tone:p}}function Gr(a){var t,e,o;const n=new Map,r=(d,g)=>{const y=String(g||d).trim()||d,v=y.toLowerCase();let f=n.get(v);return f||(f={id:d,name:y,costUsd:0,requests:0,tokens:0},n.set(v,f)),f};if(Array.isArray(a.snapshotGroups)&&a.snapshotGroups.length>0)for(const d of a.snapshotGroups){const g=String(d.group_name||(d.group_id?`Grupo #${d.group_id}`:"Sem grupo")).trim(),y=r(String(d.group_id??g),g);y.costUsd+=Math.max(0,We(d.actual_cost)??We(d.cost)??0),y.requests+=Math.max(0,We(d.requests)??0),y.tokens+=Math.max(0,We(d.total_tokens)??0)}else if(Array.isArray(a.apiKeys)&&a.apiKeys.length>0&&(t=a.apiKeysUsage)!=null&&t.stats)for(const d of a.apiKeys){const g=String(((e=d.group)==null?void 0:e.name)||(d.group_id?`Grupo #${d.group_id}`:d.name||`Chave #${d.id}`)),y=r(String(d.group_id??d.id),g),v=a.apiKeysUsage.stats[String(d.id)];v&&(y.costUsd+=Math.max(0,We(v.total_actual_cost)??0))}if(Array.isArray(a.catalogGroups))for(const d of a.catalogGroups){const g=String(d?.name||"").trim();g&&r(String(d.id??d.provider_id??g),g)}if(Array.isArray(a.apiKeys))for(const d of a.apiKeys)(o=d.group)!=null&&o.name&&r(String(d.group_id??d.group.id??d.group.name),d.group.name);if(Array.isArray(a.availableChannels))for(const d of a.availableChannels){const g=String(d.name||d.platform||"").trim();g&&r(String(d.id??g),g)}const i=Array.from(n.values()).sort((d,g)=>g.costUsd!==d.costUsd?g.costUsd-d.costUsd:d.name.localeCompare(g.name)),s=i.reduce((d,g)=>d+g.costUsd,0),u=i.map(d=>{const g=d.costUsd<=0&&d.requests<=0,y=s>0?d.costUsd/s*100:0;return{id:d.id,name:d.name,costUsd:d.costUsd,requests:d.requests,tokens:d.tokens,sharePct:y,unused:g,subtitle:g?"sem uso":d.requests>0?`${ia(d.requests)} ${d.requests===1?"requisi\xE7\xE3o":"requisi\xE7\xF5es"}`:""}}),l=new Map;if(Array.isArray(a.snapshotModels))for(const d of a.snapshotModels){const g=String(d.model||"").trim();if(!g)continue;const y=g.toLowerCase();let v=l.get(y);v||(v={id:g,name:g,costUsd:0,requests:0,tokens:0},l.set(y,v)),v.costUsd+=Math.max(0,We(d.actual_cost)??We(d.cost)??0),v.requests+=Math.max(0,We(d.requests)??0),v.tokens+=Math.max(0,We(d.total_tokens)??0)}const c=Array.from(l.values()).sort((d,g)=>g.costUsd!==d.costUsd?g.costUsd-d.costUsd:d.name.localeCompare(g.name)),p=c.reduce((d,g)=>d+g.costUsd,0),m=c.map(d=>{const g=d.costUsd<=0&&d.requests<=0,y=p>0?d.costUsd/p*100:0;return{id:d.id,name:d.name,costUsd:d.costUsd,requests:d.requests,tokens:d.tokens,sharePct:y,unused:g,subtitle:g?"sem uso":d.requests>0?`${ia(d.requests)} ${d.requests===1?"requisi\xE7\xE3o":"requisi\xE7\xF5es"}`:""}});return{groups:u,models:m,totalGroupCostUsd:s,totalModelCostUsd:p}}function $c(a,t){const e=String(a||"").toLowerCase();return e==="critical"||e==="error"?"err":e==="warning"||e==="degraded"?"warn":e==="healthy"||e==="ok"?"ok":typeof t=="number"?t<95?"err":t<99?"warn":"ok":"ok"}function gs(a){return a==="err"?"Cr\xEDtico":a==="warn"?"Inst\xE1vel":"Est\xE1vel"}function Ic(a,t,e,o){const n=a.toLowerCase();if(Array.isArray(t)&&t.length>0){for(const i of t){if(i.ignored)continue;const s=(i.details||[]).find(u=>u.platform&&u.platform.toLowerCase()===n);if(s){const u=s.status_code?`HTTP ${s.status_code}`:"",l=i.category||"erro upstream";return u?`${l} (${u})`:l}}const r=t.find(i=>!i.ignored);if(r&&e!==null&&e>0)return`${r.category} (${Eo(fa(r.rate),1)})`}return e!==null&&e>=1?`Taxa de erro elevada (${Eo(e,1)})`:o!==null&&o>=2500?`Lat\xEAncia inicial alta (TTFT p50 ${hn(o)})`:null}function fs(a){var t,e,o,n,r,i,s,u,l,c,p,m,d,g,y,v,f,x;if(!a)return[];const S=((e=(t=a.errors)==null?void 0:t.data)==null?void 0:e.items)||[],h=((n=(o=a.matrix)==null?void 0:o.data)==null?void 0:n.items)||[],N=((i=(r=a.models)==null?void 0:r.data)==null?void 0:i.items)||[],b=new Map,C={ok:0,warn:1,err:2},k=(A,z,_,F,R,I,T,E)=>{const w=z.toLowerCase(),B=Math.max(1,F||1),L=fa(R),X=fa(I),M=$c(E,L);let P=b.get(w);P||(P={id:A,name:z,platform:_,weightSum:0,successWeighted:0,errorWeighted:0,ttftValues:[],worstTone:M},b.set(w,P)),P.weightSum+=B,L!==null&&(P.successWeighted+=L*B),X!==null&&(P.errorWeighted+=X*B),typeof T=="number"&&Number.isFinite(T)&&P.ttftValues.push(T),C[M]>C[P.worstTone]&&(P.worstTone=M)};if(h.length>0)for(const A of h){const z=A.group_name||A.platform||"Grupo";k(String(A.group_id??A.platform??z),z,A.platform||z,((s=A.metrics)==null?void 0:s.request_count)||0,(u=A.metrics)==null?void 0:u.success_rate,(l=A.metrics)==null?void 0:l.error_rate,(p=(c=A.metrics)==null?void 0:c.ttft)==null?void 0:p.p50_ms,(m=A.health)==null?void 0:m.overall)}else if(N.length>0)for(const A of N){const z=A.platform||"Gateway";k(z,z,z,((d=A.metrics)==null?void 0:d.request_count)||0,(g=A.metrics)==null?void 0:g.success_rate,(y=A.metrics)==null?void 0:y.error_rate,(f=(v=A.metrics)==null?void 0:v.ttft)==null?void 0:f.p50_ms,(x=A.health)==null?void 0:x.overall)}return Array.from(b.values()).map(A=>{const z=A.weightSum>0?A.successWeighted/A.weightSum:null,_=A.weightSum>0?A.errorWeighted/A.weightSum:null,F=A.ttftValues.length>0?A.ttftValues.reduce((I,T)=>I+T,0)/A.ttftValues.length:null,R=A.worstTone!=="ok"?Ic(A.platform,S,_,F):null;return{id:A.id,name:A.name,tone:A.worstTone,statusLabel:gs(A.worstTone),availabilityPct:z,ttftP50Ms:F,errorRatePct:_,cause:R}}).sort((A,z)=>C[z.tone]!==C[A.tone]?C[z.tone]-C[A.tone]:A.name.localeCompare(z.name))}function Vr(a){if(!a||typeof a!="object")return a;const t=a.host;return!t||typeof t.request!="function"?a:{...a,host:{...t,request:e=>t.request(e)}}}function yt(a,t){const e=t instanceof Error?t.message:String(t||"Erro inesperado");return{status:"error",data:null,fetched_at:null,source:"none",route:a,error:{http_status:null,message:e}}}function Hr(a,t){return{status:a.status,data:a.data?t(a.data):null,fetched_at:a.fetched_at,source:a.source,route:a.route,error:a.error}}function Ec(a){return a.map(t=>{const e=t.availabilityPct,o=e===null?"ok":e<95?"err":e<99?"warn":"ok",n=e!==null?Math.max(0,Math.round((100-e)*10)/10):null;return{id:t.id,name:t.label,tone:o,statusLabel:gs(o),availabilityPct:e,ttftP50Ms:t.p50Ms,errorRatePct:n,cause:o!=="ok"&&n!==null?`Taxa de erro local de ${Eo(n,1)}`:null}})}async function Fc(a,t,e,o,n,r){var i,s,u,l;const c=It(a,{mcpUrl:t.mcpUrl,getToken:()=>r,storage:t.storage,now:()=>e,userAgent:"BuzzDesktop/3.0"}),p=xr(),[m,d,g,y,v,f,x]=await Promise.all([c.getProfile().catch(K=>yt("mcp:user_get_profile",K)),c.getDashboard().catch(K=>yt("mcp:user_get_dashboard",K)),c.fetchDailyUsageCurve({start_date:n,end_date:o,timezone:p,todayDateKey:o}).catch(K=>yt("mcp:user_get_usage_stats",K)),c.listGroups().catch(K=>yt("mcp:user_list_groups",K)),c.listApiKeys({page:1,page_size:100}).catch(K=>yt("mcp:user_list_api_keys",K)),c.fetchPaginatedUsageLogs({start_date:n,end_date:o,timezone:p,maxPages:t.usageMaxPages??5,pageSize:100}).catch(K=>yt("mcp:user_list_usage",K)),Dl(a,{now:()=>e}).catch(K=>yt("local:router-telemetry",K))]),S=We((i=m.data)==null?void 0:i.balance),h=S!==null&&m.data?Hr(m,K=>{var te;return{balanceUsd:S,username:K.username??null,email:K.email??null,activeApiKeys:We(((te=d.data)==null?void 0:te.active_api_keys)??K.active_api_keys)}}):m.status==="error"?{status:"error",data:null,fetched_at:m.fetched_at,source:m.source,route:m.route,error:m.error}:{status:"empty",data:{balanceUsd:null,username:null,email:null,activeApiKeys:null},fetched_at:m.fetched_at,source:m.source,route:"mcp:user_get_profile"},N=jr((s=g.data)==null?void 0:s.trend,o),b=Kr(N,o,7),C=Wr(((u=h.data)==null?void 0:u.balanceUsd)??null,b.avgDailyCost,e),k=g.status==="error"&&N.length===0?{status:"error",data:null,fetched_at:g.fetched_at,source:g.source,route:g.route,error:g.error}:{status:N.length===0&&g.status==="live"?"empty":g.status,data:{points:N,average7d:b,runway:C},fetched_at:g.fetched_at,source:g.source,route:g.route,error:g.error},A=N.find(K=>K.isPartialToday)??null,z=d.status==="error"&&!A?{status:"error",data:null,fetched_at:d.fetched_at,source:d.source,route:d.route,error:d.error}:(()=>{const K=d.data,te=We(K?.today_actual_cost)??We(K?.today_cost)??(A?A.cost:null),ge=We(K?.today_tokens)??(A?A.tokens:null),de=We(K?.today_requests)??(A?A.requests:null),U=We(K?.average_duration_ms);return{status:d.status==="error"?"stale":d.status,data:{costUsd:te,tokens:ge,requests:de,ttftMs:U,costDelta:Ia(te,b.avgDailyCost,!0,e),tokensDelta:Ia(ge,b.avgDailyTokens,!0,e),requestsDelta:Ia(de,b.avgDailyRequests,!0,e)},fetched_at:d.fetched_at??k.fetched_at,source:d.source,route:d.route,error:d.error}})(),_=ra(t.catalogSnapshot??zr()),F={},R=[];for(const K of _)typeof K.id=="number"&&K.name&&(F[K.id]=K.name);for(const K of Array.isArray(y.data)?y.data:[])K&&typeof K.id=="number"&&K.name&&!F[K.id]&&(F[K.id]=String(K.name)),K&&(K.name||K.platform)&&R.push({name:String(K.name||K.platform),description:String(K.description||""),platforms:[]});const I=Array.isArray((l=v.data)==null?void 0:l.items)?v.data.items:[],T=f.data,E=(T?.byGroup||[]).map(K=>({group_id:K.group_id??0,group_name:K.group_id&&F[K.group_id]||K.group_name,requests:K.requests,total_tokens:K.total_tokens,cost:K.cost,actual_cost:K.actual_cost})),w=T?.byModel||[],B={...Gr({snapshotGroups:E,snapshotModels:w,apiKeys:I,availableChannels:R,catalogGroups:_}),sampleNotice:T?.notice??null},L=B.groups.length>0||B.models.length>0,X=f.status==="error"&&!L?{status:"error",data:null,fetched_at:f.fetched_at,source:f.source,route:f.route,error:f.error}:{status:L?f.status==="error"?"stale":f.status:"empty",data:B,fetched_at:f.fetched_at??y.fetched_at,source:f.source!=="none"?f.source:y.source,route:"mcp:user_list_usage",error:f.error},M=Array.isArray(x.data)?x.data:[],P=Ec(M),V={status:P.length>0?"live":"empty",data:P,fetched_at:x.fetched_at,source:P.length>0?"mcp":"none",route:"local:router-telemetry"};let ae;if(f.status==="error"&&!T)ae={status:"error",data:null,fetched_at:f.fetched_at,source:f.source,route:f.route,error:f.error};else{const K=T?.byAgent??ko([]),te=K.totals.attributed_requests>0;ae={status:te?f.status==="stale"?"stale":"live":"empty",data:{report:K,hasAttributedAgents:te,sampleNotice:T?.notice??null},fetched_at:f.fetched_at,source:f.source,route:"mcp:user_list_usage",error:f.error}}const D={generatedAt:new Date(e).toISOString(),todayDateKey:o,balance:h,trend:k,today:z,money:X,health:V,agents:ae};return qr(t.storage,D),D}async function vs(a,t){var e,o,n,r,i,s,u,l,c,p,m,d,g,y;const v=t.nowMs??Date.now(),f=ms(v),x=Ac(f,-29),S=String(t.token||"").trim();if(!t.client&&$t(S,t.preferMcp))return Fc(a,t,v,f,x,S);const h=t.client??Wt(a,{getToken:()=>S,baseUrl:t.baseUrl,storage:t.storage,now:()=>new Date(v),userAgent:"BuzzDesktop/3.0"}),N=Vr(a),b=t.channelMonitorFetcher??Dr,[C,k,A,z,_,F,R,I]=await Promise.all([h.getUserProfile().catch(H=>yt("/user/profile",H)),h.getWalletBalance().catch(H=>yt("/wallet/balance",H)),h.getDashboardStats().catch(H=>yt("/usage/dashboard/stats",H)),h.getDashboardSnapshotV2({start_date:x,end_date:f,granularity:"day",include_trend:!0,include_model_stats:!0,include_group_stats:!0}).catch(H=>yt("/usage/dashboard/snapshot-v2",H)),h.listApiKeys({page:1,page_size:100}).catch(H=>yt("/keys",H)),h.listAvailableChannels().catch(H=>yt("/groups/available",H)),h.listUsage({start_date:x,end_date:f,page:1,page_size:200}).catch(H=>yt("/usage",H)),b(N,S,{range:"24h"},"platform_group_model").catch(H=>({__error:H}))]);let T=null;(z.status==="error"||!z.data||!Array.isArray(z.data.trend))&&(T=await h.getDashboardTrend({start_date:x,end_date:f,granularity:"day"}).catch(()=>null));const E=Array.isArray((e=_.data)==null?void 0:e.items)?_.data.items:[];let w=null;if((!((o=z.data)!=null&&o.groups)||z.data.groups.length===0)&&E.length>0){const H=E.map(ne=>ne.id).filter(ne=>typeof ne=="number"&&ne>0).slice(0,100);if(H.length>0){const ne=await h.getApiKeysUsage(H).catch(()=>null);ne!=null&&ne.data&&(w=ne.data)}}let B;const L=We((n=C.data)==null?void 0:n.balance),X=We((r=k.data)==null?void 0:r.balance_usd);L!==null&&C.data?B=Hr(C,H=>({balanceUsd:L,username:H.username??null,email:H.email??null,activeApiKeys:We(H.active_api_keys)})):X!==null&&k.data?B=Hr(k,()=>{var H,ne,me;return{balanceUsd:X,username:((H=C.data)==null?void 0:H.username)??null,email:((ne=C.data)==null?void 0:ne.email)??null,activeApiKeys:We((me=C.data)==null?void 0:me.active_api_keys)}}):C.status==="error"?B={status:"error",data:null,fetched_at:C.fetched_at,source:C.source,route:C.route,error:C.error}:k.status==="error"?B={status:"error",data:null,fetched_at:k.fetched_at,source:k.source,route:k.route,error:k.error}:B={status:"empty",data:{balanceUsd:null,username:null,email:null,activeApiKeys:null},fetched_at:C.fetched_at??k.fetched_at,source:C.source,route:"/user/profile"};const M=(i=z.data)!=null&&i.trend&&z.data.trend.length>0?z.data.trend:((s=T?.data)==null?void 0:s.trend)??null,P=(u=z.data)!=null&&u.trend&&z.data.trend.length>0?z:T??z;Array.isArray(M)&&M.length>0&&kr(t.storage,M,{},P.fetched_at||new Date(v).toISOString(),P.route);const V=jr(M,f),ae=Kr(V,f,7),D=Wr(((l=B.data)==null?void 0:l.balanceUsd)??null,ae.avgDailyCost,v),K=P.status==="error"&&V.length===0?{status:"error",data:null,fetched_at:P.fetched_at,source:P.source,route:P.route,error:P.error}:{status:V.length===0&&P.status==="live"?"empty":P.status,data:{points:V,average7d:ae,runway:D},fetched_at:P.fetched_at,source:P.source,route:P.route,error:P.error},te=V.find(H=>H.isPartialToday)??null,ge=A.status==="error"&&!te?{status:"error",data:null,fetched_at:A.fetched_at,source:A.source,route:A.route,error:A.error}:(()=>{var H,ne,me,ue;const he=A.data,Ie=We(he?.today_actual_cost)??We(he?.today_cost)??(te?te.cost:null),je=We(he?.today_tokens)??(te?te.tokens:null),Oe=We(he?.today_requests)??(te?te.requests:null),G=(I&&!I.__error?We((ue=(me=(ne=(H=I.snapshot)==null?void 0:H.data)==null?void 0:ne.metrics)==null?void 0:me.ttft)==null?void 0:ue.p50_ms):null)??We(he?.average_duration_ms);return{status:A.status==="error"?"stale":A.status,data:{costUsd:Ie,tokens:je,requests:Oe,ttftMs:G,costDelta:Ia(Ie,ae.avgDailyCost,!0,v),tokensDelta:Ia(je,ae.avgDailyTokens,!0,v),requestsDelta:Ia(Oe,ae.avgDailyRequests,!0,v)},fetched_at:A.fetched_at??K.fetched_at,source:A.source,route:A.route,error:A.error}})(),de=Gr({snapshotGroups:(c=z.data)==null?void 0:c.groups,snapshotModels:(p=z.data)==null?void 0:p.models,apiKeys:E,apiKeysUsage:w,availableChannels:F.data??void 0}),U=de.groups.length>0||de.models.length>0,ie=z.status==="error"&&!U?{status:"error",data:null,fetched_at:z.fetched_at,source:z.source,route:z.route,error:z.error}:{status:U?z.status:"empty",data:de,fetched_at:z.fetched_at??_.fetched_at,source:z.source,route:z.route,error:z.error};let pe;if(I&&I.__error)pe=yt("/channel-monitor-v2/matrix",I.__error);else{const H=I,ne=fs(H),me=((m=H.matrix)==null?void 0:m.status)!=="empty"?H.matrix:H.models,ue=((d=H.matrix)==null?void 0:d.status)!=="empty"?"/channel-monitor-v2/matrix":"/channel-monitor-v2/models";ne.length===0&&me?.status==="error"?pe={status:"error",data:null,fetched_at:me.fetched_at,source:"none",route:ue,error:{http_status:me.http_status??null,message:me.error||"Falha ao carregar sa\xFAde dos grupos"}}:pe={status:ne.length===0?"empty":me?.status==="stale"?"stale":"live",data:ne,fetched_at:me?.fetched_at??((g=H.snapshot)==null?void 0:g.fetched_at)??null,source:me?.status==="stale"?"cache":"channel-monitor-v2",route:ue,error:me!=null&&me.error?{http_status:me.http_status??null,message:me.error}:void 0}}let q;if(R.status==="error"&&!R.data)q={status:"error",data:null,fetched_at:R.fetched_at,source:R.source,route:R.route,error:R.error};else{const H=Array.isArray((y=R.data)==null?void 0:y.items)?R.data.items:[],ne=ko(H),me=ne.totals.attributed_requests>0;q={status:me?R.status==="stale"?"stale":"live":"empty",data:{report:ne,hasAttributedAgents:me},fetched_at:R.fetched_at,source:R.source,route:R.route,error:R.error}}const oe={generatedAt:new Date(v).toISOString(),todayDateKey:f,balance:B,trend:K,today:ge,money:ie,health:pe,agents:q};return qr(t.storage,oe),oe}const Jr={strategy:"balanced",forceFree:!1,maxCostPerReqUsd:null,autoAssignBlocked:[],tierPins:{}},hs="/Users/heltonfraga/.buzz/.scratch/nexusmind-model-ranking.json",Oc=["/Users/heltonfraga/.buzz/.scratch/nm_usage_summary.json","~/.buzz/.scratch/nm_usage_summary.json"],Lc=["/Users/heltonfraga/.buzz/.scratch/nm_usage.json","~/.buzz/.scratch/nm_usage.json"],Pc="nexusmind_model_ranking",ys="nexusmind_routing_policy";function Ea(){var a,t;try{const e=(t=(a=globalThis?.localStorage)==null?void 0:a.getItem)==null?void 0:t.call(a,ys);if(!e)return{...Jr};const o=JSON.parse(e);return{strategy:["balanced","speed","quality","cost"].includes(o?.strategy)?o.strategy:"balanced",forceFree:!!(o!=null&&o.forceFree),maxCostPerReqUsd:typeof o?.maxCostPerReqUsd=="number"&&o.maxCostPerReqUsd>0?o.maxCostPerReqUsd:null,autoAssignBlocked:Array.isArray(o?.autoAssignBlocked)?o.autoAssignBlocked.map(String):[],tierPins:o!=null&&o.tierPins&&typeof o.tierPins=="object"?{...o.tierPins}:{}}}catch{return{...Jr}}}function Dc(a){var t,e;try{(e=(t=globalThis?.localStorage)==null?void 0:t.setItem)==null||e.call(t,ys,JSON.stringify(a))}catch{}}function bs(a){return typeof a=="string"?a:a instanceof Uint8Array?new TextDecoder("utf-8").decode(a):a instanceof ArrayBuffer?new TextDecoder("utf-8").decode(new Uint8Array(a)):ArrayBuffer.isView(a)?new TextDecoder("utf-8").decode(new Uint8Array(a.buffer,a.byteOffset,a.byteLength)):String(a??"")}function yn(a){const t=String(a||"").trim();if(!t)return"";const e=t.split("/").filter(n=>n.length>0);if(e.length<=1)return t;const o=[];for(const n of e){const r=o[o.length-1];r&&r.toLowerCase()===n.toLowerCase()||o.push(n)}return o.join("/")}function it(a){const t=yn(a).toLowerCase();if(!t)return"";const e=t.split("/").filter(Boolean);return e.length<=1?t:e[0]==="tier"||e[0]==="vip"||e[0]==="group"?e.join("/"):e[e.length-1]||t}function Xr(a,t){const e=it(a);if(!e)return"";const o=String(t||"").trim().toLowerCase();return o?`${o}::${e}`:e}function At(a,t){const e=String(a||"").toLowerCase(),o=Object.values(t),n=r=>o.find(i=>i.platformKey===r&&i.defaultKey)||o.find(i=>i.platformKey===r);if(e.includes("grok")){const r=t.nexusmind_grok||n("grok");if(r)return r}if(e.includes("/")||e.includes(":free")){const r=t.nexusmind_openai||n("openai");if(r)return r}if(e.includes("antigravity")||e.includes("thinking")||e.includes("-high")||e.includes("-medium")||e.includes("-low")){const r=t.nexusmind_antigravity||n("antigravity");if(r)return r}if(e.includes("gemini")){const r=t.nexusmind_gemini||n("gemini")||t.nexusmind_antigravity||n("antigravity");if(r)return r}if(e.includes("claude")){const r=t.nexusmind_anthropic||n("anthropic");if(r)return r}return t.nexusmind_openai?t.nexusmind_openai:o.find(r=>!!r.defaultKey)||o[0]}async function va(a){var t,e,o,n;try{const i=ps(),s=(o=(e=(t=i?.snapshot)==null?void 0:t.money)==null?void 0:e.data)==null?void 0:o.models;if(Array.isArray(s)&&s.length>0){const u={};let l=0;for(const c of s){const p=String(c?.id||c?.name||"").trim(),m=Number(c?.requests||0),d=Number(c?.costUsd||0);if(!p||m<=0)continue;l+=m;const g=u[p];if(g){const y=g.calls+m,v=g.totalCostUsd+d;g.calls=y,g.totalCostUsd=Number(v.toFixed(4)),g.avgCostUsd=y>0?Number((v/y).toFixed(6)):0}else u[p]={calls:m,avgDurationMs:null,avgFirstTokenMs:null,totalCostUsd:Number(d.toFixed(4)),avgCostUsd:m>0?Number((d/m).toFixed(6)):0,cacheHitPct:null,lastSeenAt:i?.fetched_at||null}}if(l>0)return{sampleSize:l,byModel:u,source:"overview_30d"}}}catch{}const r=a?.host;if(typeof r?.readFile!="function")return{sampleSize:0,byModel:{}};for(const i of Oc)try{const s=await r.readFile(i);if(!s)continue;const u=JSON.parse(bs(s));if(u&&typeof u.byModel=="object"&&u.sampleSize>0)return{sampleSize:Number(u.sampleSize||0),byModel:u.byModel,source:"summary"}}catch{}for(const i of Lc)try{const s=await r.readFile(i);if(!s||(typeof s=="string"?s.length:s?.byteLength??0)>12e6)continue;const u=JSON.parse(bs(s)),l=Array.isArray((n=u?.data)==null?void 0:n.items)?u.data.items:Array.isArray(u?.items)?u.items:Array.isArray(u)?u:[];if(l.length===0)continue;const c=new Map;for(const m of l){const d=String(m?.model||"").trim();if(!d)continue;let g=c.get(d);g||(g={calls:0,durSum:0,durN:0,ttftSum:0,ttftN:0,cost:0,inputTok:0,cacheReadTok:0,lastSeen:null},c.set(d,g)),g.calls+=1;const y=Number(m?.actual_cost??m?.total_cost??0);Number.isFinite(y)&&y>=0&&(g.cost+=y);const v=Number(m?.duration_ms);Number.isFinite(v)&&v>0&&v<6e5&&(g.durSum+=v,g.durN+=1);const f=Number(m?.first_token_ms);Number.isFinite(f)&&f>0&&f<12e4&&(g.ttftSum+=f,g.ttftN+=1);const x=Number(m?.input_tokens??0),S=Number(m?.cache_read_tokens??0);Number.isFinite(x)&&x>0&&(g.inputTok+=x),Number.isFinite(S)&&S>0&&(g.cacheReadTok+=S),typeof m?.created_at=="string"&&(!g.lastSeen||m.created_at>g.lastSeen)&&(g.lastSeen=m.created_at)}const p={};for(const[m,d]of c.entries()){const g=d.inputTok+d.cacheReadTok;p[m]={calls:d.calls,avgDurationMs:d.durN>0?Math.round(d.durSum/d.durN):null,avgFirstTokenMs:d.ttftN>0?Math.round(d.ttftSum/d.ttftN):null,totalCostUsd:Number(d.cost.toFixed(4)),avgCostUsd:d.calls>0?Number((d.cost/d.calls).toFixed(6)):0,cacheHitPct:g>0?Number((d.cacheReadTok/g*100).toFixed(1)):null,lastSeenAt:d.lastSeen}}return{sampleSize:l.length,byModel:p}}catch{}return{sampleSize:0,byModel:{}}}function Uc(a,t,e,o,n){const r=t==="geral"?"tier2_balanced":t,{capability:i,tierMatch:s}=tn(a,r),u=e?.calls??0,l=u>0?Math.min(100,Math.round(Math.log10(u+1)*26)):0;let c=60;o?.status==="ok"&&typeof o.latency=="number"?c=Math.max(15,Math.min(100,Math.round(100-o.latency/1e3*12))):e!=null&&e.avgFirstTokenMs&&e.avgFirstTokenMs>0?c=Math.max(20,Math.min(98,Math.round(100-e.avgFirstTokenMs/1e3*8))):e!=null&&e.avgDurationMs&&e.avgDurationMs>0&&(c=Math.max(20,Math.min(95,Math.round(100-e.avgDurationMs/1e3*1.4))));const p=e?.avgCostUsd??0,m=p<=0?100:Math.max(10,Math.round(100-Math.min(90,p*1800)));let d;n.strategy==="speed"||t==="tier1_fast"||t==="decision"?d=c*.4+s*.3+l*.15+i*.15:n.strategy==="quality"||t==="tier3_frontier"||t==="reasoning"?d=i*.48+s*.32+l*.1+c*.1:n.strategy==="cost"?d=m*.4+s*.25+l*.2+i*.15:d=i*.32+s*.28+l*.22+c*.18,e!=null&&e.cacheHitPct&&e.cacheHitPct>=50&&(d+=Math.min(5,(e.cacheHitPct-40)/12));const g=Kt(a);return n.forceFree?d+=g?18:-25:g&&(d-=20),o?.status==="ok"?d+=8:o?.status==="error"&&(d-=60),{score:Number(Math.max(0,Math.min(100,d)).toFixed(1)),capabilityScore:i,tierMatchScore:s,adoptionScore:l,speedScore:c}}const Rc=["group/frontier","group/reasoning","group/code","group/fast"],qc={tier1_fast:"group/fast",decision:"group/fast",tier2_balanced:"group/code",tier3_frontier:"group/frontier",reasoning:"group/reasoning"};function Bc(a){const{modelId:t,targetTier:e,isDisabled:o,accessMode:n,cpRow:r,qEntry:i,controlPlaneTierLadders:s}=a,u=t.toLowerCase(),l=s,c=[];if(l&&typeof l=="object")for(const p of Rc){const m=l[p];Array.isArray(m)&&m.some(d=>String(d?.model||"").trim().toLowerCase()===u)&&c.push(p)}if(o||n==="blocked"||r?.policyState==="blocked")return{inLadder:!1,ladderTiers:c,ladderExclusionReason:"bloqueado"};if(r!=null&&r.quarantined||r!=null&&r.quarantineReason||i){const p=String(r?.quarantineReason||i?.reason||"quarentena ativa").trim();return{inLadder:!1,ladderTiers:c,ladderExclusionReason:`quarentena: ${p}`}}if(n==="vip"||r?.policyState==="vip")return{inLadder:!1,ladderTiers:c,ladderExclusionReason:"VIP"};if(!r)return{inLadder:!1,ladderTiers:c,ladderExclusionReason:"eval reprovado: sem eval no Control Plane"};if(r.evalApproved===!1){const p=String(r.error||(r.toolCallOk===!1?"tool-calling falhou":r.online===!1?"offline no eval":"nota abaixo do corte")).trim();return{inLadder:!1,ladderTiers:c,ladderExclusionReason:`eval reprovado: ${p}`}}if(r.online===!1){const p=String(r.error||"offline no eval").trim();return{inLadder:!1,ladderTiers:c,ladderExclusionReason:`eval reprovado: ${p}`}}if(l&&typeof l=="object"){const p=qc[e];if(p?c.includes(p):c.length>0)return{inLadder:!0,ladderTiers:c,ladderExclusionReason:null};if(c.length>0){const m=c.map(d=>d.replace("group/","tier/")).join(", ");return{inLadder:!1,ladderTiers:c,ladderExclusionReason:`fora deste tier (em ${m})`}}return{inLadder:!1,ladderTiers:c,ladderExclusionReason:"fora da escada do Control Plane"}}return{inLadder:r.evalApproved===!0,ladderTiers:c,ladderExclusionReason:r.evalApproved===!0?null:"eval reprovado: sem aprova\xE7\xE3o no Control Plane"}}function ha(a){var t,e,o,n;const r=a.tier||"geral",i={...Jr,...a.policy||{},forceFree:((t=a.policy)==null?void 0:t.forceFree)??a.avoidFree===!1,autoAssignBlocked:Array.isArray((e=a.policy)==null?void 0:e.autoAssignBlocked)?a.policy.autoAssignBlocked:[],tierPins:(o=a.policy)!=null&&o.tierPins?{...a.policy.tierPins}:{}},s=new Set(a.disabledModels||[]),u=new Set((a.disabledModels||[]).map(I=>it(I)).filter(Boolean)),l=new Set(i.autoAssignBlocked.map(I=>I.toLowerCase())),c=new Set(i.autoAssignBlocked.map(I=>it(I)).filter(Boolean)),p=a.liveProbes||{},m=a.qualityBench||{},d=a.quarantines||{},g=(I,T)=>{if(!I)return{...T};const E=!!(I.quarantined||T.quarantined||I.quarantineReason||T.quarantineReason),w=I.quarantineReason||T.quarantineReason,B=I.policyState==="blocked"||T.policyState==="blocked"?"blocked":I.policyState==="vip"||T.policyState==="vip"?"vip":I.policyState||T.policyState,L=E?!1:I.online===!0||T.online===!0?!0:I.online??T.online,X=E?!1:I.evalApproved===!0||T.evalApproved===!0?!0:I.evalApproved??T.evalApproved,M=I.toolCallOk===!0||T.toolCallOk===!0?!0:I.toolCallOk===!1||T.toolCallOk===!1?!1:I.toolCallOk??T.toolCallOk,P=typeof I.evalScore=="number"&&typeof T.evalScore=="number"?Math.max(I.evalScore,T.evalScore):I.evalScore??T.evalScore,V=typeof I.qualityScore=="number"&&typeof T.qualityScore=="number"?Math.max(I.qualityScore,T.qualityScore):I.qualityScore??T.qualityScore,ae=typeof I.latencyMs=="number"&&typeof T.latencyMs=="number"?Math.min(I.latencyMs,T.latencyMs):I.latencyMs??T.latencyMs,D=Math.max(Number(I.calls||0),Number(T.calls||0)),K=typeof I.avgCostUsd=="number"&&I.avgCostUsd>0?I.avgCostUsd:T.avgCostUsd;return{...I,...T,model:I.model||T.model,provider:I.provider||T.provider,online:L,evalApproved:X,evalScore:P,qualityScore:V,toolCallOk:M,latencyMs:ae,calls:D,avgCostUsd:K,policyState:B,quarantined:E,quarantineReason:w,tierScores:{...I.tierScores||{},...T.tierScores||{}}}},y=new Map,v=new Map,f=new Map,x=(I,T)=>{if(!I||gt(I))return;const E=it(I);if(!E)return;const w=Xr(I,T?.id),B=f.get(w);if(B){B.aliases.add(I),B.aliases.add(yn(I));return}const L=new Set([I,yn(I)]);f.set(w,{id:I,canonicalKey:w,slug:E,aliases:L,group:T})};for(const I of a.controlPlaneModels||[]){const T=String(I?.model||"").trim();if(!T||gt(T))continue;const E=I.provider&&a.groups[I.provider]||At(T,a.groups),w=Xr(T,E?.id),B=it(T);y.set(w,g(y.get(w),I)),B&&v.set(B,g(v.get(B),I)),x(T,E)}if(a.catalogSnapshot){const I=ra(a.catalogSnapshot);for(const T of I){const E=$o([T])[0],w=a.groups[T.provider_id]||{id:T.provider_id,platformKey:E?.platformKey||T.platform||"openai",groupName:E?.groupName||T.name,displayName:E?.displayName||T.name,defaultKey:E?.defaultKey||"",defaultModel:((n=T.models[0])==null?void 0:n.id)||"",defaultCtx:E?.defaultCtx||128e3,defaultOut:E?.defaultOut||8192};for(const B of Xa(T.provider_id,a.catalogSnapshot)){const L=String(B?.id||"").trim();x(L,w)}}}for(const I of a.catalogModels||[]){const T=String(I?.id||"").trim();if(!T||gt(T))continue;const E=I.primaryGroup&&a.groups[I.primaryGroup]||Array.isArray(I.groups)&&I.groups[0]&&a.groups[I.groups[0]]||At(T,a.groups);x(T,E)}for(const I of Object.keys(a.usageByModel||{}))gt(I)||x(I,At(I,a.groups));for(const I of Object.values(a.groups))I.defaultModel&&!gt(I.defaultModel)&&x(I.defaultModel,I);const S=new Map;for(const[I,T]of Object.entries(a.usageByModel||{})){if(!T)continue;const E=it(I);if(!E)continue;const w=S.get(E);if(!w)S.set(E,{...T});else{const B=(w.calls||0)+(T.calls||0),L=Number(((w.totalCostUsd||0)+(T.totalCostUsd||0)).toFixed(4));S.set(E,{calls:B,avgDurationMs:w.avgDurationMs??T.avgDurationMs??null,avgFirstTokenMs:w.avgFirstTokenMs??T.avgFirstTokenMs??null,totalCostUsd:L,avgCostUsd:B>0?Number((L/B).toFixed(6)):w.avgCostUsd||T.avgCostUsd||0,cacheHitPct:w.cacheHitPct??T.cacheHitPct??null,lastSeenAt:w.lastSeenAt&&T.lastSeenAt?w.lastSeenAt>T.lastSeenAt?w.lastSeenAt:T.lastSeenAt:w.lastSeenAt??T.lastSeenAt??null})}}const h=new Map;for(const[I,T]of Object.entries(p)){if(!T)continue;const E=it(I);if(!E)continue;const w=h.get(E);(!w||T.status==="testing"||w.status!=="ok")&&h.set(E,T)}const N=new Map;for(const[I,T]of Object.entries(m)){if(!T)continue;const E=it(I);E&&(N.has(E)||N.set(E,T))}const b=new Map;for(const[I,T]of Object.entries(d)){if(!T)continue;const E=it(I);E&&(b.has(E)||b.set(E,T))}const C=I=>{var T,E;const w=i.tierPins[I],B=w?it(w):"",L=[];for(const M of f.values()){const P=((T=a.usageByModel)==null?void 0:T[M.id])??S.get(M.slug),V=p[M.id]??h.get(M.slug),ae=m[M.id]??N.get(M.slug),D=y.get(M.canonicalKey)??v.get(M.slug),K=d[M.id]??b.get(M.slug),te=s.has(M.id)||u.has(M.slug),ge=gt(M.id);if(ge)continue;const de=D?.policyState==="blocked",U=l.has(M.id.toLowerCase())||c.has(M.slug),ie=a.vipPolicy?qa(M.id,M.group.id,a.vipPolicy,a.disabledModels):te||de||U?"blocked":D?.policyState==="vip"?"vip":"auto",pe=ge||de||U||ie!=="auto",q=!!(D!=null&&D.quarantined)||!!(D!=null&&D.quarantineReason),oe=!!K||q,H=D?.quarantineReason||K?.reason,ne=Bc({modelId:M.id,targetTier:I,isDisabled:te,accessMode:ie,cpRow:D,qEntry:K,controlPlaneTierLadders:a.controlPlaneTierLadders}),me=Kt(M.id),ue=P?.avgCostUsd??D?.avgCostUsd??0,he=i.maxCostPerReqUsd!==null&&ue>0&&ue>i.maxCostPerReqUsd,Ie=i.forceFree?!me:!1,je=V?.status==="ok"?!0:V?.status==="error"?!1:typeof D?.online=="boolean"?D.online:ae?ae.online:null,Oe=typeof D?.toolCallOk=="boolean"?D.toolCallOk:ae?ae.toolCallOk:null,G=!te&&!pe&&!oe&&je!==!1&&Oe!==!1&&!he&&!Ie,be=Uc(M.id,I,P,V,i);let Ee=be.score;if(D&&typeof D.evalScore=="number"){const Ye=(E=D.tierScores)==null?void 0:E[I];Ee=Number(Math.max(0,Math.min(100,typeof Ye=="number"?Ye:D.evalScore)).toFixed(1))}else ae&&(Ee=ae.online?Number(Math.max(0,Math.min(100,be.score*.55+ae.qualityScore*.45+(ae.toolCallOk?6:-10))).toFixed(1)):Math.max(0,Number((be.score-50).toFixed(1))));oe&&(Ee=Math.max(0,Number((Ee-45).toFixed(1)))),ie==="blocked"&&(Ee=0),L.push({rank:0,model:M.id,canonicalKey:M.canonicalKey,group:M.group.id,platform:M.group.platformKey,isFree:me,isDisabled:te,autoAssignBlocked:pe,accessMode:ie,quarantined:oe,quarantineReason:H,inLadder:ne.inLadder,ladderTiers:ne.ladderTiers,ladderExclusionReason:ne.ladderExclusionReason,qualityScore:typeof D?.qualityScore=="number"?D.qualityScore:ae?ae.qualityScore:null,toolCallOk:Oe,eligibleForAuto:G,score:te?-1:Ee,capabilityScore:be.capabilityScore,tierMatchScore:be.tierMatchScore,adoptionScore:be.adoptionScore,speedScore:be.speedScore,online:je,probeStatus:V?.status??null,pingLatencyMs:typeof V?.latency=="number"?V.latency:D?.latencyMs??ae?.latencyMs??null,pingError:V?.errorMsg||(ae!=null&&ae.online||ae==null?void 0:ae.errorMsg),calls:P?.calls??D?.calls??0,avgDurationMs:P?.avgDurationMs??null,avgFirstTokenMs:P?.avgFirstTokenMs??null,cacheHitPct:P?.cacheHitPct??null,avgCostUsd:ue,totalCostUsd:P?.totalCostUsd??0})}const X=M=>M.isDisabled?6:M.accessMode==="blocked"?5:B&&it(M.model)===B&&!M.autoAssignBlocked&&M.online!==!1&&!M.quarantined?0:M.eligibleForAuto?1:M.accessMode==="vip"&&!M.quarantined&&M.online!==!1?2:!M.quarantined&&M.online!==!1?3:4;return L.sort((M,P)=>{const V=X(M),ae=X(P);if(V!==ae)return V-ae;const D=M.toolCallOk===!0,K=P.toolCallOk===!0;return D!==K?D?-1:1:P.score!==M.score?P.score-M.score:P.calls!==M.calls?P.calls-M.calls:(M.pingLatencyMs??999999)-(P.pingLatencyMs??999999)}),L.forEach((M,P)=>{M.rank=P+1}),L},k=["geral","tier1_fast","tier2_balanced","tier3_frontier","reasoning","decision"],A={};let z=[];for(const I of k){const T=C(I);I===r&&(z=T);const E=i.tierPins[I],w=E?it(E):"",B=w?T.find(X=>it(X.model)===w&&!X.isDisabled&&!X.autoAssignBlocked&&!X.quarantined&&X.online!==!1):void 0,L=B||T.find(X=>X.eligibleForAuto)||T.find(X=>!X.isDisabled&&!X.autoAssignBlocked&&!X.quarantined&&X.online!==!1)||null;A[I]=L?{model:L.model,group:L.group,platform:L.platform,score:L.score,pingLatencyMs:L.pingLatencyMs,calls:L.calls,online:L.online,avgCostUsd:L.avgCostUsd,cacheHitPct:L.cacheHitPct,pinned:!!B}:null}const _=a.usageSampleSize>0,F=Object.values(p).some(I=>I.status==="ok"||I.status==="error"),R=_&&F?"gateway_usage+live_probe":_?"gateway_usage":F?"live_probe":"catalog";return{version:2,generatedAt:new Date().toISOString(),source:R,usageSampleSize:a.usageSampleSize,tier:r,policy:i,bestByTier:A,models:z}}async function Zr(a,t){var e,o;const n=JSON.stringify({...t,models:t.models.slice(0,80)},null,2);try{(o=(e=globalThis?.localStorage)==null?void 0:e.setItem)==null||o.call(e,Pc,n)}catch{}const r=a?.host;if(typeof r?.writeFile=="function")try{return await r.writeFile(hs,n),!0}catch{}if(typeof r?.spawn=="function")try{const i=btoa(unescape(encodeURIComponent(n))),s=`import base64, os; p=${JSON.stringify(hs)}; os.makedirs(os.path.dirname(p), exist_ok=True); open(p, 'wb').write(base64.b64decode(${JSON.stringify(i)}))`;return await(await r.spawn("python",{args:[s]})).exited,!0}catch{}return!1}const jc=[{brand:"claude",keys:["ClaudeLogoArtwork","ClaudeLogoIcon","ClaudeIcon","claude"]},{brand:"openai",keys:["CodexLogoArtwork","OpenAILogoArtwork","OpenAILogoIcon","openai","codex"]},{brand:"grok",keys:["GrokLogoIcon","GrokLogoArtwork","GrokIcon","grok"]},{brand:"deepseek",keys:["DeepSeekLogoIcon","DeepSeekLogoArtwork","DeepSeekIcon","deepseek"]},{brand:"glm",keys:["ZaiLogoIcon","ZaiLogoArtwork","ZaiIcon","glm","zai"]},{brand:"kimi",keys:["KimiLogoIcon","KimiLogoArtwork","KimiIcon","kimi"]},{brand:"goose",keys:["GooseLogoIcon","GooseLogoArtwork","goose"]},{brand:"pi",keys:["PiLogoIcon","PiLogoArtwork","pi"]},{brand:"hermes",keys:["HermesLogoArtwork","HermesLogoIcon","hermes"]},{brand:"builderlab",keys:["BuilderlabLogoIcon","BuilderlabLogoArtwork","builderlab"]}];let xs=!1;function Qa(a,t){if(!(!a||typeof a!="object"&&typeof a!="function"))try{return a[t]}catch{return}}function Ya(a){var t,e;const o={foundNames:[]};if(!a||typeof a!="object")return o;const n=[];try{const s=typeof((t=a.reflect)==null?void 0:t.get)=="function"?a.reflect.get("icons"):null;s&&typeof s=="object"&&n.push(s)}catch{}try{const s=typeof((e=a.reflect)==null?void 0:e.get)=="function"?a.reflect.get("ui"):null;if(s&&typeof s=="object"){n.push(s);const u=Qa(s,"icons");u&&typeof u=="object"&&n.push(u)}}catch{}const r=Qa(a,"ui");if(r&&typeof r=="object"){n.push(r);const s=Qa(r,"icons");s&&typeof s=="object"&&n.push(s)}const i=Qa(a,"icons");i&&typeof i=="object"&&n.push(i),!r&&!Qa(a,"reflect")&&!i&&n.push(a);for(const{brand:s,keys:u}of jc)for(const l of n){let c=!1;for(const p of u){const m=Qa(l,p);if(typeof m=="function"){o[s]=m,o.foundNames.includes(p)||o.foundNames.push(p),c=!0;break}}if(c)break}if(!xs&&n.length>0){xs=!0;try{console.info("[NEXUSMIND] Probe de \xEDcones do host:",o.foundNames.length>0?o.foundNames.join(", "):"nenhum logo exposto; usando artworks oficiais locais")}catch{}}return o}function Fa(a){const t=String(a.model||"").trim().toLowerCase(),e=String(a.platform||"").trim().toLowerCase(),o=String(a.groupId||"").trim().toLowerCase(),n=String(a.groupLabel||"").trim().toLowerCase();if(t){if(t.includes("claude")||t.startsWith("anthropic/"))return"claude";if(t.startsWith("gpt-")||t.includes("/gpt-")||/^o[134]($|[-_])/.test(t)||t.includes("codex")||t.startsWith("openai/")||t.includes("chatgpt"))return"openai";if(t.includes("gemma"))return"google";if(t.includes("gemini")||t.includes("imagen"))return"gemini";if(t.startsWith("google/"))return"google";if(t.includes("antigravity"))return"antigravity";if(t.includes("grok")||t.startsWith("xai/")||t.startsWith("x-ai/"))return"grok";if(t.includes("nemotron")||t.startsWith("nvidia/")||t.includes("nvidia-"))return"nvidia";if(t.includes("deepseek"))return"deepseek";if(t.includes("glm")||t.includes("zhipu")||t.startsWith("zai/")||t.startsWith("z-ai/"))return"glm";if(t.includes("kimi")||t.includes("moonshot"))return"kimi";if(t.includes("qwen")||t.includes("qwq"))return"qwen";if(t.includes("minimax"))return"minimax";if(t.includes("mistral")||t.includes("mixtral")||t.includes("codestral")||t.includes("magistral")||t.includes("pixtral"))return"mistral";if(t.includes("llama")||t.startsWith("meta-llama/")||t.startsWith("meta/"))return"llama"}const r=`${e} ${o} ${n}`.trim();return r.includes("anthropic")||r.includes("claude")?"claude":r.includes("openai")||r.includes("codex")?"openai":r.includes("gemini")||r.includes("google")?"gemini":r.includes("grok")||r.includes("xai")?"grok":r.includes("deepseek")?"deepseek":r.includes("glm")||r.includes("zai")||r.includes("zhipu")?"glm":r.includes("kimi")||r.includes("moonshot")?"kimi":r.includes("nvidia")||r.includes("nemotron")?"nvidia":r.includes("minimax")?"minimax":r.includes("qwen")?"qwen":r.includes("mistral")?"mistral":r.includes("llama")||r.includes("meta")?"llama":r.includes("antigravity")?"antigravity":r.includes("goose")?"goose":r==="pi"||r.includes("pi-")?"pi":"unknown"}const Vt=Object.freeze({claude:"Claude",openai:"OpenAI",gemini:"Gemini",google:"Google",grok:"Grok",deepseek:"DeepSeek",glm:"GLM",kimi:"Kimi",nvidia:"NVIDIA",minimax:"MiniMax",qwen:"Qwen",mistral:"Mistral",llama:"Meta",antigravity:"Antigravity",goose:"Goose",pi:"Pi",unknown:"Modelo"}),Kc=Object.freeze({claude:"C",openai:"O",gemini:"G",google:"G",grok:"X",deepseek:"D",glm:"Z",kimi:"K",nvidia:"N",minimax:"M",qwen:"Q",mistral:"M",llama:"M",antigravity:"A",goose:"G",pi:"P",unknown:"\u2022"}),Tt="#",Wc="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAHgAAAB4CAYAAAA5ZDbSAAAACXBIWXMAABYlAAAWJQFJUiTwAAAAAXNSR0IArs4c6QAAAARnQU1BAACxjwv8YQUAAAAOdEVYdFNvZnR3YXJlAEZpZ21hnrGWYwAALItJREFUeAHtXQd8VFXWv69M7zOZ9E5IIAGMRkGkGFBBUFBZsK0iNsDFgqKiawN7r7i6KLiK2BBdQUCqgaX3YkiAhPQyyfRMn1e+e18yIYSZTMkkAT///iLJzKv33Hv6OReAv/AX/sJfiBQY/ME7/O4POPgLEYMEfQt8Wl4e8eJ1eV9mx8gnNTu9LI/A6/ZW6ipsXvqozulc8+AP27bB43jwxwt6B2iisR3+vaCBgb4DRzTLO7PKjQZrhptm0MNgDPxQQOCAh+NArZaB8nrDu0PeXjEP9A6RuXu8O/6yPOv6fSULAECPQ8AfGlyg6CsCI7bLlD1z6wdCnHjY7oXUZdlzWDENWCpGIiKdFPtB2otfzQU9B6zthzn2xM2f9U/U3EcwjGflsYoXbv3PhtdBK6ejwAWIviAwN5g/3jnxkvGDEvfVGq0UDrCAogLySCYrXsXe9vn/xCuKi9EgMyC64FjxlzcNzb5l9KUHmw1Wid3rpRg44TRiIS7XKipFcz7KABcokftCgcELCwvxvxWk7qvVW+muiIsARx9vMNmIf1yW8A8QfeJyt/h7VpZ8+vWjTpyu0wsdXi8L70kSGIabnW7W0mxJL5k75VXQStwLTuHriwem37lEs7m80cziOEaEcoLd5WWG52YsbPsz2s/M3DsyY35lpQ4QBPc8HbkaZnS6qPTkmKcX/W1EHrgA0SczssHisBGQuqEej2EAt7tp+afTRlwDoqvZcu8/Mj/rEbfH65c7EJDDVDdbmDEZSctBz3CQHkWfEJhl6INh0JeD3uZgbsrN+hicMWGign9PvWKczeaSYF2MhZhH4qXN5t/BBYg+IfCRU7r1CqkQhAcWkylE/d8aPQQpPNEiMHNRYuyLBpuzS67AJwlQZ7XvBxcg+oLA2JFKwwExj6DD5LVYnc7Mjhs+8BMQRVaZGaOKgxpzlxNGIRGCfeXGI6Bv/QYRoS8IzK6orXU2trhKMDY8EkOqsrnxqvHzry5QgFYHRLdB4kAZ7Bh0I0bkrQYXoGerz9T+E6XVPwpFAhAeWLxObwVX94tHZku3vUt5eXl8IUFIgx0H3We25XvKrCA6wCL8LiL0lS8aX0xrX/5Bq3qmpLoRgzZnyM/hpGjmqtz0mTMLCuYuPnAAETlidp0toWU8HtG1HQ5V+MomUwOIDjhX6INQj2iwWJQkjnPPjuGs8JjLXlxc3OwEUXaL9hWBmRUrVmDfCsZPnpCXvK7JbEMvGhI3gQfhTaYWfHi2YvbiA2AR6AacTWZZcGWehf+RR0H3gcbau/PhG58eOiD1VdbhOnMHOIkAn2/mP/SRCkTZY9aXnhns9q/X/4a7PQcZLDzOZHS4mNsvy34ZtMrEiN/h6sE5WqvD3eUxYj4P7Kmq3wu6B45o9Qvu3JYTq3z1ZGUjdbrZAnw/FU1moNMZlcfmTUUKZFQ9Zn1JYLRqyaeLDl4Jnfs4w7Ahz1rkRrS4vPKvrh06HnRD8bF7nclsELGnhHrC8SZDdwjMEZf+4KFjbi81qrnFyfgTSTbo/x6QrJ390o1X9ANRRF/7Vul/FRXbio+dfkIiEaKXDplYJouNmXjlkMWgG6vY6/WkBmMeOAxb4kBSBiIDkrlUxcI791brDYM8FMsEcqggn/ypegP9xOghB0Db5AdRQF8TGBGHvOizdW8nqBVmmmHDUZgwEQ5SX580JmIf8YTc9FSD3dXlMXweQVUU7UFKVrgaLqdQNbx89xYhAy7zeGhk5XU53gT0zTebWhSH501dCqIkh8+H6Agncz4pOjYhJUbBmZwhnofVm2zslLxYn+MjbBPDZHen4l2MAJp9TVZ79YpWzTYcUcARt+nVe1cCLzXG4vKErETa3V46O1Z5M4gSzpvw18M/Fe32OpwH2SBepY5goIKbHqcatWD8cDWI4F2SVeJkpovpJCRwcLjRFK785bTlhmfvWkS7PVOsLg+NhfFsPAInDtYYloEoIVICB/Ii+TIjwgWXGvPh7vJr+sWrMTZkW5DFTzeY2BnD078CreeEde8khSyW7oLCfCEf6GuaNoHQgcaFOvr41FliCTHH4nJTIEyPm1YhAetP1n8OouT0iESQoxvTP9x9zZX95LLXD9QZjgl5eAOMuBgP1Bh3v/b7gT0gMluOWbB+l/GmQSmfy4XkfR4qNBpDJYlNlCmve7uwIObxogMmEIajwElRiq6+V/BJcMDBbAehgRuX/f+YPCYjXvNpdZOJIsNw4CDAic3KSJImNuw5BKKEcGcJd/zauycMvGZIenFlk5kRkwSOXAGQXQKNSgpcFF2imf95Hjhz7XAUJ2Ia/N+37z/ghBoljChiIc5+jOHzyKKMl7++CoSeDYm73rjPUWVsCegv7R+nZK/712bRurIyT5Brcpzro78VZs8ekVNS1mDywofngfDBYji2O/u1764AUUI4LJrLYX5oVFbMhPyM4hNQpWcYBrd5vMDuoYDTS4FaGBjXG1ty2I8eZL6cPGoQaCVuOC9KQ4WG2X20/G6lVISIG6Jiw4IktXTsgyMuTgz1ncYNiRMRJMEPfEXkUPHUQ+K6QfDnIKbl5ZEPjh1cUtpgpCMkLhOrlGJFpxs/BFFEOARmhycn8z+8bUJDcV0zxfOXbtOaGYkXV+uoW8bkHdk3d8qToDXVNRxWhY9cumE5DNE1hWE24RU6M/PYmNwfQCuLDvpeHqtIhnfh5YDOCFDWbD4MgoOzdb+aNaa6uEpH8XE8kigXC7kV5mXA7pnfF30HohQpQwhLyRqcrtB6nB6Ch+FdEoyH4yRUfrz9YhRv6F65Zzdolced850CgSPQ+5sOj8mMVYVjNoFktXzE3ML89FCOHZuboEXcJxAUAh7YXa3fDLoGpzHXv3bP+oZGQxwvZJFyNmiWpdO1cmfsM0uGt10zagGHsAh8cntxvcdDuUM5lsAAr7nFwbTYHEM978xyPnnNxXGgldWFNAj/XLfnuN7lKAIh6wksXtFkYp4YOWglaJ0UXb6bzmzJxLtwYwmgi9Kut2zt4v7oc6p43q2zhR56nLdVHQ9b84XEpXLi1OQrqw+kgR5IzQ2LwEXw5m6a1ofxFjhks1iZzkS+et3wuj0P3HgjaJ2dwWQU56p7/re9k7OSNRi0jUOb0XD6KGSCS5ZMG5MT7NBrB6bl6G3OgN9LSRKsbXKfAv7lL6dUfXXLuEGZ8bJPGu3OiAIE8CWpZJWM3FlWc82CogN60AMVFGE/VKPJfpINc6Ii5/qJOj2Vk6r+ufLZv0M9ql0ud3UheumOEy2Hy5veFKOkqJDA4rUGGzPl0vSgq1hvd+WQXaxgG+3V7zhxoiXA18SCwkL8jsv7HatostBEmOZQKzBGyidJndX58ahP1iBbOwylMnSETeDDjYbNaokQtJURhQwSx0g4OWgSB1Mdb9xXDbVOPMgzcH7qgvd/fCopQeNimdBWMTQzAI8l8t65fuRFXR03Nish2xnQ1sagRWA9HuBLTql6cmJ2xYkGA03gkcldZFqqNcri/q9982DbNXuk/ilcApN3LN/yCk/IK0EmGwgTcMEQduh0h7Zn4vczr3Qvv2vcJaBrU4qTR5t3FM9Uy8WhzXCoydcYW5j7RuT8BLpYxU4PnRToclIBCQ7V+FWwWt2QL9z1S5PVloyHm/vbBi/N0jmpWlYy92NkSqL36rGiunAJjAacp3zys9zs9LgWAi5HNtyZBwkAb0qU1jbTN+al7S9/6vYXQNemFD7umy3LpCKhiQnRbILDjsGVlfnGjcOHggBUTFZLNYFy/hRQwTrSaEB50GdVOcAfquyJW2fw+dhkl5em/RXMBQPNAm92Sgzx2Zq9uaAXKhcj8UVzxMAe+FAhEPB/TtLICZplwtb8CGgvVhkslERILGh67V6Uc+xTVDo/E2c2/bijdHKCSkpwvC04sBpDCzNrWO6PwE+8OCsrS0B2kWwn4BHAYnOVgDOTg1Oqvpw4NDs5Rf2FzuL0YpHZqky8Qsw7cLp25sy1e0+CXsjSjDTYgIhBpjz/5ZQVB8tHDEyOR6uPCVcuo7IQi8vLWCz2i5n3H2CW3DJmMAgQ7J7+c9F2L8uUMiEOSusqBilvXX95Ieh0zkgVpcK6WH1eFtgWHziJtFrfCubKXadfP6z0dLWeRiYgCB8sTmC4G+C/D/9g1Weg9R17vBSmO+FCbsXd892W3djDH2FyqfBgjEyII7surKvAgUalmqV1Bub2ywccPvn0LW+0Xbujls3J0iW/l43PjFXgbGgDg9XCVXzvyNxvQadVzOPx4pkucrKhDK/wPR1oU4AMr886XFrZ6CtQCxtwctJZWrU54ZklY0EvlqJ2Nx7MtP0QCc99eVlNk/Xh7AQNiQq3QZhA2mhFg4GSCwRPWt6ZecKflv3Upu3V5c2WDXAFhaTcIPcfH8PjX5s0FA1qO0XlLjbOG+ASPBhBqqtp+l+He3tL5t+y0OO0XwQfMSKWSjEMlZceR876ZVN/0Mt1xtEK+CM5SeZ/+NNHr/+8P7V/nMoNA9e+z0MGsidR9kNtoznrB6hlb50zZRQ4o2VzE+mTo5XTMhKR8yOkayNZTP/jisHfgA6reFheRoLZ5vB7ggKa3AdbPO2FZounFeZnxKufN7lgRAWwkYwXnaxRkL8fqrhhcdHJHnFmdIVoZnRwLPvZbfvqeY/9WyoQkb/FKKREJCwb2sx4aa2ezk9WbK18djoijk/LZj5at8d6tKTmI1GIzg8oiwnIHeJemXhpe+mp0elOJgNYOBKxEJTpmpHShy1YsADcXzjoUFk9lLsgEmcGAHwCJ6wuz69jP1uzCvSQM6MrRL2YGrS5IpOeWzahsrx+8sD0BJLBsLAVMFQc3mB2UBigbnO8M6thRn4+0nrR4AgeK1n9WGqckmJCFAVIo549YsjStvMRy0wMxOVJkqAZr6QOHfuUqPZ4aVUzw4ssQsSx5sRYtTFlwVeTQJSDCKGip3Ky0IojCpasW73w902CBAHvoFopCVsBQ60UoL0JqhrN2iV3DTftmTkJ+bLdRUWA3nSs5mG1SBBSqi1crLhCLEieVpDJZXCMH5CcCFeV32MbzC0nFh844NW/evdvjdCdGaEvA0AfPDUgOZacvXL9ANCH/T16MumOy5FasKKYVi5cdtnJ8tobB6ZoSQxEspqhY6TeQOVkxP5c//KMdfAj9prFqz7RSMQGKjS7GJgsdjAyLXEy+t3poeIDRZLsTk+KbuH0GofDM97l9jKRODOQ8ydeKSWPlFRP/eJ/Zc2gD9sw9Va9K+exmQb/ff/FGTukfGJYPVR+8DD9uEixEpA4EauSGues2Zg0UBw76P4r8vbBsGRIp4todkfq2z+M2j/3b+UKIS8zkKmECs5gBCviTgI8qB5ICGx93IvLrwV93GertwuauZdddc+ECZPyM9eeqtOjUQyrMgEdjAIPqSo5DQP2boPDISKCJCD4Ts2IV9H8Rz/l2d6e2VjXbIkDPQAvlLsDk+McxCOLkDjo89ZLfVGxzhF5ASTqzJfu2iomyJH1ppaIozLhQAhXVo3Z8X6cTHQvdGvLQJQBwy9UhlZBvrVmT/KzW47oQO8RN2CiYV+2JGhdzfdNGDtpcL/NZQ16AFlmyBUAkQCyC0rIJ0ho0rIYhkX93XHowxa6PZ+nvPXj/SD07M5gCHidR3OT1XKZWrxwz9Fa0DpubOdj+5LACL6cK7b25Ts3S3D+2AYjXM1Ez6/maIOCLCE3NRbHHlqExjSqcveenByZMpHMjBXKhg5NjxmeGaMYqhDw0qVioQR6DUGtwbLlzd/3z1y8s6wctPnNfef2NYF94AZk4z2TRl5dkL7tVHUzBpXjHl3NUQYbIxFh207VTb9p2cZwyk7OWp2FhenCRLMoZVhqTEGaWnxlboLmchh96ifmkzK32wsc0JkGPX2I0wH2jILIIIsgRavEbSxzaOqvG64oKqpsT/U9XwiM4CMmU/fy9M1Sgj+2zmjtFdncXUD7nklLUDZKHl2cBEJcvXcOGSJJiAWDB8eqx1+SEjs8RizKV4kFMVCFJ8x2J3BC+99NUVxBQUhEgs4ktUSIf7v/1OyHf9nx7/aPwfkHboB+m3ndmPGD0reU1RsYhpuL7Pm6mpnEGDn+8dYj+U/9uvcP0CZyOh5QUFDAG8ia00ZnpY0ZHCe7vl+scrhGLNI6vBQw21qJyeXHsN0T2ci0oxnsx7y3v2+vTjwfCYzQng9dv3DGdjGfuKLB1ELhWGT+4J4E9DUDt5f9fsBb393q+2zOVQM0iXzp0MGJ2klDU7SFKqkwE2NYgdHuAjbIZqELs0cGPkktB+9tPJD73KaDpeA8ZNH+wK3m1TPGTbr+kv6roDeLwVtn+XmzmlHUrMLUsvpkk+X30f3ib8rUKi8mcVyKen8gd6iHpnslvIBi5HEKSbXqn0szQAfZ7o/A0VLvo4VWu7mwkHzkqvQ9UKO4RGexU8T5spqh7EM9Q2QCHjA7Q6oJiCo4dxukWFyMAmzfe3LG9T8Ufdnx+84E5jwvc0cNTDhYbyGzSJk59bbb7DBs1tddVn2bd9A7H7rxtuFZSd+U1jUzqH9GJL7iCxmt/lMMyOGE0shESI45T+vNB0p15jVTWrvTBzSTuLYDR56Y+vag5Lh5LNXqhHG4KbeTouwCHm6rN9mtdRaHHvqDG2U8YeOqkvJaAUnqYkTihh3Fp00mMc8iIoU20tlsO85L9hyAURkQXXATEGmg790xbD/jdA8w2N1ePLIcqQsGKEFfBOPUMUIeoDFgr9K37NlV3bByv65pjXb0LTUdFuBZxEU4awWb3n9gv83QUmDzePy22Uf2li98xkBFASXAo74xNDRZ5VIRHP22+UUzoIWm4TWAg88n7X/U6VsgGzPyCEyvMzv0hxoNeomApxfhvObqFltzcYPRKCZ4VrFM1ryqrMFSW1uLOqMEEhNn9ld4bNrLiUrJM3q780KymbsG1tqbSyUTA+hkZ/UtzuaTxpa9J0/VrtzTYlu/+H8lDeeeEVikthMYRXr+8/r9nhqzlYFehqjJN67arINXkIRKiRi69JDpg/QlEfxdIuSjDThaNQX4IyAJR5XeahTwSN3BuqYqu5s6bXI6yw/Um06lK8S1q4816DUikQ3V7h59YtoGCUleQzF9LUXCAxdhgeMi4ZNcHjYfjoOHZvU1+paDB6saN5ZWNm/c49KXbTiqs7edEtF2P2et4Irnbl8JI7VT3BQdcagsWmgL2QFIZG5pQrEAZHAgECFFJA8pFhTACVCtN5FtlX3n9QrmEsugzgCdGUAB2S1Fec2lOuuhww36jX80GrZUNdHFK4qLbR1OiYqye44Mdr73QFNFg1FDYH8SltdHQAQVwkmphqJLClmuzeHWHdMZN+6oal55Ul+zbcmuWiPoBXRepcSTk0eIX7/mEmutzsB5WP5CcPiWmQRymxi5CNrGPMpoc5zeV9u8Znd148+VDdTBZUePdovVRgrM39/vTh7er79W+UhunHJskkqW7qFQUSAgeXxowre50xALbYHGPIyitGo9GJdkBp3h3rNkLgKDmrQw55Np3W2gt8GVAj5QycVI43ToDJbiXXWm/+6ravi1uMF1oq23B0KvErQz/MnZzqo2VlhYSFRWVpI3JyXxaqh6MesWiIxuu/Tq/kkKEgNqL8Wo3TSt0YqlysvTYuU2j0sOLyCHbyP3UqwsUS6UJKsVIopihAxghFDP5kOC86ECjsMoDLwf/I0FqGUG1vnpaIoGDshJOk4aBmrpRuhUQBq920vTqGoR9CKQ9wpO5J/XnKx7/bi57tQ326tNnQ45b5xFfalIcYVmMwsKsJMyA5FilBM1uJUnc/DJFp6HFBFeEmrPvCyZkj8kUSmwehiBh6FlMFgfK+MLtVdmxWrdFIvnaBVPQ6WwV/UFOEFZimVOGe3eJi9Du1RSQe2akpoqFY9foaeclfsqm3VaucAqwPjOdbUtzmDXmzFjhqennEnnuy86KFzvzGqpajIHbcvfE0BiisC4FFmggho+EkUoLUiMfm9r2QF90dDVhgVezRwFMC+PIGwnG40OeEmDWEg2/+9UfZ2HYRukQkHt6Yqm+jKa1mlIQt9obrEc0dns6oED3UVFRb7mNnSXl7/AwL3QDBgcf+TSoSs1QnLin0UZ9GURIfNQwudMQSiOWCCVCoEQiiMk+HnwXxbHWB6PZE83GjdkvfbdBNAhln7ONcGFg/aco/X3TXzimrzUN043mwE02VGzz/MujNgLYPjQa5QWq2R/31NaeNU3W7bBz1Bjt7My+i8EAre7Jr+4efTE24cN/N5gcUgtLjeNY72f7dEWvWH6aZW43UUBg90BPDTTZwNJ0wydEKsiaID9GvPkv30lMu3ZnOdzOowveY15aUJB5uqZkw/318r/UWuw4ZziDEN0oA+A3IsCnDSqn/tColEJfhOzpDVdI49JUUvVPOhsh1p9r25wCC0J3O70MCTL5Nw3PBt8vP347+AMtztvV3Br2LIwX/ng8IErU7SKsad1Ji65LEh4kCFgDJFGggtgPfJuaNRk0HdOuL174l//7nLf5xOysgQjMmSDL89MvTldJZycFqPM8lAMYYQrHJl53U3HCQZUiJcepyZX/O9w7vSfd58AbfL4fCMwt2KhyYBNNB/68JLM5Dmn6wxcDiEI4mtGhW3QKUOWN5k3iXnkCBRhAz0F6LfB+VD+xcfs4z/4IWr00rFykKMkysMaI/PmXJysvWlkpvZGjUiaxyNxgcnmBFa3t2NWZNSAqhmz0+Mo3pxF7e9+vhC4XQvccO/1912dn/ZJjc5EOqELDQsuZzl7JDtJi32/v/TGLcWmtR/fWuA5rbeAHgWGMahqMSVOfVg4918Xg3PLVDo7O7B7h+f2K0jQTBiVFT81LUaez8cIuR06bExOD6CjFA1Ty0Q67bP/ie/4EH2JdgXqzQmXj5h77aWrTSaLymh3h1SYhlpFJMilpBfQ257cuHX8FygfeNEcqriqCdX09rxmDYmM2vWnximPCR/9dAjouhbJN9btRL9v2JDkdI1ozJjM+KkDk2KukPHJGIvdBUxuD2Co8AgOGQIjFfNxKJz2pi1cNqzzTXsbPgWKemHCsOTHx+T/hrF0XqXeSkM7DwfBnosFNElgOJTN1K+Hqq+dsmzdFvSx7c1ZNTV6UyLuTwGDPJEkCIziem1FMc0HrWRI5OQ4VYno0U9Q76twCs7OWuXTsrK0V2ZrhxUkKm9NS40tjJeIkixwdZsdrtbkvTM+7XagiksYUyYStQrXgT9qnxr62SrUb5obWwD6hsDcAEAXpfjp6wZ8nSSX3HRKZ2RJnGRDGXjoNaLTYhVEo9W++qlS700rVqzgPra+PnOr3toy2osI2EkRQ328EhQSYlelbnVenAo1MQNRRSuRsSStvEE8rz35/Zz86GBX6Xz8iJwY2Q1Zmfl5SeqpeVrNxBSVLNPhpXCjwwmgy5YRQqGeEqP0FJVXPbtNc+k7be7OszxbvUng9pfeO++GhQVpyc+XQwUKUQMLJVgPZypB4kR6nNL1+baSUbNXFqE+Gqgdv7vsmds/gorVgy1O9zmB/7ZibGJdcdUYKNITr85OXm5ze0APgCuFzclI8iz87qBqQVGR7yaRCtdzolBIcZuoAgNyY9WTRvSLvbtCb//u97j8F/wRtuNFehrtcnbdnVdPGXtJ/691eqvI4fWGokAhsNCvy6TEqwmLybU86eUv7wCtRETXpI/cP/Fvqf2Tfmw0WPzlkbECxMtx7OfUl5ZP0b10V5XF5kphe/C9obJED0yLI+atKkp9d8MfNcBPIlw3cI4cB0G4RU87C1CWCLto0oiB1jfurbskO3nl6UYDz0lRIBTiIttOzONh6Ula+09b9uW2EdfXIQ5D8nvwRVk/NjRbvP6SBCmWpZM0chMi7vQBSZoYsTC18yhAmeyJl4mRAyNcluoXqEUjVPKot64rrN46e/LFbc8aLYfSOeWhIMimXT1FYF8es7f8hb8vu2d07h/QAxVvtrsYPLR2RCyStf3iNaTJ5VwkmvsvxfQ1B0+0XdMXQYEKWsHJ41WNFOFnEwy4kqgBSVry0ZV7UEdXoE3SZrYFJc5avfEyEX/xgRODxQKeMZQ9ItBIwklhT1JI0ATyq0xBRZEsrdNRl2cnHtww6/qJoK2PGOgD9ASBuc43L00amsa8O9uKUeCO6mYrzeV4hZCkDp0aqEgby0pQmz8rKk4d8vbKh8CZVevrY0kbF9y5o6zRJESD6ecyjFYpI4tLKu5etONQPfogTS7Od/jprCOXCMHnx09W7TpccX2iJvjWeijxgKGZJbct+k2Sm5nAcg1lsHObypAYTqLtda7IiFvT+PyMR0Bbp17Qy4gmgdtNn+NP3PzG/DEFp4/XG8VeClXTh8Si0KplstCqdXhf5D/2acycX7bVgTOr1ncPeP1b59AEcQU6IcCDYAyJ7xzy6dr/gLaVkyqXD3VQ5y44GKmlrpSmuab+sn0PTVG7aW6D0MCAlGRykjQPDxuk1mCzP+DHa+WVIm7vqHMnBokDXo3R7uXxwPuVz96JdkpFhQC9SuRoEZhbtR9OuFjten9Og0zEe/K0zkDxWiv1gyo0yM2oFAmw1Fhl7fO/HozPf2fFC+DsVesD9q/JI3L6J6sWNbU4/O6TAOPrdP9kLR03//MRoINNenGKNt+feWR1ehyLWyswyDeLjl6bkxKH0V3tEQG50CnoF39q/KiD6E/F44v7sRi7QSMRoP3az5lBKHTbZHNQUj5+f8Mr01Hr/nC3GeoWuktgRDxuELfPmTR39rVXNJ2ua451wPgZFoqsbS3jZ3JSYsiTeutc6ROL017dvEcPzl61PnDs84Gr84+X1uhpf9vGIc9WWqKa+HLDoXzQwdhHEPOJNH8zzerx+PKp6Dc2HbDsLK1+V4qy0LsAvDdeZ7bGlD5+81vo77SXvhlPseTCZIWE9CeXkd6ht7kYl4O+yvrWzCPgTDfdHkd3CMyZPwsKCviWN2aeyo5Vv1de14wUnpBkLVq1GoUES5OJy19cu0ExatF/PwBnnPad2R33efMr9x46VW/AUP/Hcy4IJ4tGJCRP1xpembF6RzHo0Mw7Lw/w5WKB5pxToOyQYlhz+xXgfUZ9vGpecrzaRQfZI8Lp8VKZSerHP75hdAr8k5/wwtIFh+oN1w5I0ZKolVLn41HVD/RGMXpTy2Djm/dXgV4icrcI/MbkEfEv3DfCXm+wZJocbibEAm2O7Q5I1pLbyuvuEj/7RfbCdWWokxknX4H/Z6TqHpvyAgwD5rMBwjCQWCwh4JcOfnfFs+DsZtvsCFVevL9JhxLTt59uqOnwEbo/9v2+kqnxSkmX3eURhyqrN9L3XTnoKGjNohCMXvTL+jfXHMjIy4gnoXZwrtkFnwF62liD2ZbMLprj20izR2Py3SEw8+jV+YeLKxopnKuCCG3VxsrFuFohOTz7y92SKUvXo4YlPjkZaH8i9oe7xhWoUuIWmALIXbhi6JwEFb5ofRnqGH8Wa0boJ1X3d7rPrd1F7l2pRFTR+Z63fblpDU3gp5kgQVzUP6TJaFGWPH0rYtXoBvjTv+2uvvnjLYIUjdSMt/ZLPJsboQboNIOXVDXL2I8eck2YkEWC0HeFCxvdksFms53PC2HVcjVlcIUNTNUS20423KD959ICqNj4bJauHPME9FmT0y7L2X+6Tk/74xBIsUmPVROb/qgcDt2D/tg7EAq9BS7vudaPQkiCow2minMvCfAf1h4tTE/UoF1HumTVNq+X6hejevyDaSNTfa+7oriYkc5fopFLRQflQj7ub+MSNDlKqnXE2uvGO2EY0bfNbdTN1ogviPyiSgFfEuw45HBIUctxCQ/fNuuL3YIbvvxtNTizyrpaIdz+RB9Nv6ISDgTFI/y29GWlPB7Z3GL99zWfr0N7JPpNOB+emjAG9cY45wY8EtRbWqr83XzOtn01uuqmr2Fgv0sWihSoU40G5oHhQ5BWzXR4N17cM18UYHzyB8i1CLTbSudzW4ncTH8+dZTh2xsL00CYbR1DQcQXu0poE/JipSTFBNhxBQUH4KqFGjLzw6FTY1Je+qYQrlrf4AcL53D7E+leu/+/dTp9IsGV8p8LZM6oY6SVGS9+Oxuc6Qp/DgbA4Lq/gDpyXMVKpDV+TuEcKunvrrwzK1blRKYX6OphoWLZaLZoyh6/5U1wZvcYzuaNf+aLW8p1lvmpsQqePw0btaI43miipl2VW/HDjIm+LXmjRuSIL/TmjhMtv/y69/KBKbHtREYlHdC5DxKVUpCeoCZ4fGLVS8Y40d3fFW0Doa1aBE7Z2v/IDbeTtPcGL9Ss/ClIFAwBonvPXroTDQo3IfxdbFpenlQiFsb7+04mFIC1J6v0wD84Qi3bVzw6LUZBsEE8XA43RSUlqp74bEJhcoePOZv3sg9/erOmUndtdrzKr4aNdoUrrW6mplycfvT7u8aNBlH0X3dnpuA3rty+593N+/P6x8dQMDR5rNro/OFArf65J9fuvOm1Tfv6pb24/EYYyvJl+IW0xwL6ee26kZkXZSYub7Q6ucbinQ9CMi1ZpSBXHym/atnRo44uro31jyOyHQG2kUVlc3JC2mVuz/RlRfv1DvtqfpDO4Cg3u6zBwNx9TR6yc30uVQTOdz4QatgfbS7ul5cSjwIbrS7ODkAZKKW1zdRNQ9K3Hpt3+xQQJf91dzW3QBn1kVbUcTFN9oN/0CW1ejZAlzsWBroxHsusSHzl25tBkNKNZbePnX9VVuLrLe5ziZwqFXveeO4L0YKuVydnctEfzXGVVDdhwVKBhHwSeB3Um1nvfD8fnB0qbB8r/av37GYpehh0fpzTXwTJ6iSNlAfDmg/AKNinoK1uG0SIaG2r0xlsp39DAbc/keXN+4tP1hmwQC0MkdyNU0ub2ogbdFPHixLU19o9/tUEC8tYFwSP1XInf7WjeFy6WkEGY9VOD0WlJCufbHOAdER7sCTmn0svb7DYHsuIU/I6b3OANt1qMNo8crHwE7SdD+ima/N8qeLnNmis+ucdn9ptzlyA+S/Wgk4CKgc6SOat2erLfQo6s1O1ikF0AHMW6gwmECKgHlFkY8FWFjBBWfWpehMz88o8n1bdmTicB2vIOyvf+3TrHwMGJsbgrcVpWMfWR/x6cwuVpJY//9Pd4+8G3eg7fT4QmMvM2Hj/DVer5cJZFrfX7/5ESO6maOTktpK6mz7eXGoAwWU6dnVBpkIu4Mf4owhqBrO3qkkHQgNHqIeW7xo3ICmODba5CEocrDdZYsrmte/i1vl9uM/mrtpxCpv7L0KpkBxQinh4xw3F0DY+DcYWkKWR3wW6gfOBwMS8wuyYsYNTN9YYrF48ADvikQRhdrnXj/nkv/8Foe0/xF6mkQ5ocfrPv0IeT7VQUAFCBwUdGN41h8tuSlBIg+472Mqq1U9+cv3YpACHtO8ap/3nksuaHd6nMmJUZMfJg9yyOQnqoYWFhRcsi+bclG9PGlNVWqPzm5mBgOzHDLWkJW3BsmtBGPsP5cZoxtkCtBdEnXrKjJZKEB7w65f+tsrLMgeDNYxv9VUbmHvH5CBftT9W7QOnLQ9687s3lu4syR2YGtuWdMCxbMbq9ta01QFHhL4kMEfcxldm7CrXW0Wk/8wMbpOLAWmx5Ftbj4e9/9DghJhxgXb5FvAJUN4YNoE5YsxZs2lk/yQNTgVh1cgB0mC2qMuf/vtrwD+r9oH7bs7P205gDy7ClSrpkYxYJZ7TP4l4ZuUR3ybSEaGvCMxFiI7Pn/osSYHL6QAdWuCn3n5aBfnjnlPXzF+1A6XehJXQnKqS5AUqCaFhpCFNrQiHRftArdhV69pRWntdokoSVKt2QFadFCN9yo9W3RntLDvuqSWXPLBya/oDX2yKg94/CnQjK7PPVvC6W668LC1B+1KT3X+ECL6RN0Ep5unM1N9v+Wr9JhCa3PUBu25wqkohEqgCHaCWisHasrJGEBmwkR//stbi8PxKtlZidJHViJHljSbm75dn7wWhEYqbxEt2llR9uvNoU9tnEWd79gWBOQXl2tFD9lbVos2W/WdmJMglPJuLeiz91f+gzSnD3eSCHZKkGWAPUsEg48kibUbW6qt+afmkjHi1o8sUH9DKqmU8XD1t2rRIWG23Unl7m8CcP1q3cPr28hroqfITIULhv0S5lGxqsb+V/OKy90CEmzrmqlXjoTco4PcURbNlOlt3ShA5zvPJ1sO5/eLO1n79gcYw/qFDm4NG36KN3iYw/cs9102GNugImvUrdxmlSEAaDdavs1///knQFjIEESA/UTPOSQU+1c2wzqLKym538H7wp53QAtA/q5KKyK6Kfr2Qm9wRE6sGvYxeZ9HNNusUGHnxd29GCCkvkorXZb77450gch8sZ78kqqQDuyqy5vFxtHq7W8nA9Ri96P2VryhI8iTdVbsk+E0TKUgGvYxeJ/AVGUmJLm+nlQUpISRJXCaX7FY+/imqBOiOg529aUi/WDmfrwx0AMqk+aNGH61moJyv+JnVx/MHpmgDbqFrg9wkXy4YBHoZvU7gpFhVPwEPB+1btLMA9XwCYqmgVD3/s+EgRB9zVxgYLy9wdFFBiJaZmEfWguiBem/XLtfXO0vGIXcq6Kgtt7IRVquWg42StKWgl0t2e5vApGLeJ/2qTI4FOUkagk/iIC1OiWnEghPap5cOBFHarfOqjJTJRkdgBYsHQzbNNk8liC6wO7/dvLHZ4fo8Raug+8WqgEYiBJlxKhgZI/74/Pc/RqxYsQLNum4XuIX1UKD30b6X8NwHb/hw5eHqxe9uP4SC5FEhLkLlM7efcNNMdqCkSKWID5YfOvn0Y7/seR1EF75GZNjkQRmx43NSh5bVN+94b9dxJA7aNxYBvYi+7NHhs2391bxGDOSY3zwpx1XWZA5oc8qFfLDuRNWt93y37XvQMzinAQvo5ZXrQ1+2ADyr7VCUgF1KWHNdXrpLhwI0acD6k/VVoOfABvm713C+BPyjBTZewItrC/AHHFSk92il4lBjwRc0/mwExh9fu2cjQRAmlg1czI3YVkWl2Qz+H+DPRmCutcPKI2XzFSKh/5wu6OfGxQKQpNXawP8D/NkIjICdXr5lSXxiDMW0Vgh2ZNVMnExM7j/V+Mzi6O/Kdl7iz0hgZgEk8s3/2SVPi1ProIcMg4SmUBd2FKRvdrqXDvvgx1dB3yqYf6Gb8BWmg4oXbl9peWuWddXfrnwY7XnY9j0f/IU/BTrmePkcDX1p+/+Fv/AX/kIY+D935gjnRm3Q5wAAAABJRU5ErkJggg==",Gc="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAADAAAAAwCAYAAABXAvmHAAAF80lEQVRo3t2aT0wUVxzHv2/+7NZSWFd3SW1ql6BBuHChxZSmloQYgYsnD/bghcSLJ4LhoMcejMZIYoIntQkHL00kMR4aFTBAk5pNw6VpCQfJ1qiEP5ZlYXd258379sDshmUFlmWApS95h52dN/P5zvv93m/m93uCJNY2IYQAoAMIAmgC8AOAbwHUAwi5/+1mUwDmAEwBGAPwG4AogH8BOFwPTDLXXbgAgEYAzwCkANgAHPfC3KOu3HvaLsOQyxQAoOcxr4E3AYQB9AB4716AZdIdl6nHZTTzBLhPPgzgJwDpMgJf39MuYzg7EwAg3KnpKXP4tSJ6XGYBAIZrX+8PAHy2v3eZDbjTMVRmNl+MTzxz2dHpenp5wAlBYX5KrSJM4a+i0M2Nzk0BaDcAfJedin1vQoP22eeo7OiDUd0AtTyDxK+9kHN/A07G5c41A0CrADDqitD2mR7CX4nDPw7C/KoFQvcDVJALU1gc6IQT/wegWh/wxjQAdVlv3l9+AT1YC/OLryF0ExAC0HToh2tgftm8+nu9YqDecB1BFH8fURDJt8f58VsRAsL8BNC0NTgEqEBprbOenICQUazpCCGg6zp8Pl/umOM4sG0bSqmix5umWSBCSglbKheSOXjKDDLTL2HHxl2LKWh60c5rGAZOnTqFmzdvwjBWhy0uLuLKlSuYn5/fEj4YDKKrqwttbW15AtLpNJ4+fYqHD3+GWpmF9ecvEJoJUsGZ/QupiYdQ1iKwyUwXtbz5fD6eO3eOlmVRSkkpJWdmZhiJRDYdJ4RgIBDgtWvXuLS0lBsrpWQymeTY2BhDoRA1TVtdQnUfheGnMPyEbhJC24qtOAF+v5/t7e20bZvZNjs7y5qamg3HaJrGqqoq3r59m4lEgkopkqRSiul0ms+fP2dDQwNN09xJ7NgdAbquMxgM8s6dO0wmkwXw4+PjPHnyJA3D2Gnw815A9snfunWLmUymAP7Vq1cMBoPUdd2L6O2tACEEq6qq2NfXlwdPMmc2kUhk1ea9ef3wToAQgkePHmVfX1+e2ZCkZVkcHh5mXV2dV0/eWwFCCIZCIfb393NlZSUPPpVKcWhoiMeOHfPC5r0XoGkaA4EA7927lwevlKJlWXz8+DGPHz++G/A7EzA3N8cTJ07k4FOpVAH8kydPGIlEvDYbbwQsLCywqamJ/f39BQ6byWQ4OjrKcDjspcN6KyCdTnNiYqIAniSTySQ7Ojro8/kohChPAUopSikL4EnmXjV6e3t55MiR3ZyF0gVs1RzH4fLyMh89esT6+nr6fL7yFSClZCKRYCqVouM4ef9ZlsXJyUm2trayoqLCa5PamQClFG3b5tTUFM+fP8/u7m6+e/eu4DwpJT98+MAbN24wFArRMAyvhOxMgG3bjMViPH36NE3TpN/v55kzZxiNRmnbdp5/ZJfWkZERNjY2euXgpQuQUvL169esra3NrfNCCBqGwerqaj548IDpdLpARHY2urq6WFlZudMYUbqAeDzOzs7OgggrhKCu6wwEArx06RJjsdhHTSqRSDAajfLu3btsaGjYn0hcW1u76dfYoUOH2NLSwuHh4YIXvKz/xONxXrhwoSQBO8oFkdz0g54kUqkUotEoLl68iIGBASwtLeXGCCFgGAZ8Ph/8fn9JDHuSzLJtG3Nzc7h69SouX76MN2/eIJPJFJXN8FRA9oln+5riyNZ1I6WwvLyMwcFBtLW14f79+4jFYrm0zHbzS2vzi04xdS/HcfD27Vu8ePECur56ejweRyKR2PZsTE9Po7u7G9evX0dzczPOnj2L6enpkuppAsAMgOqtsnNr7TWb15FSwrZtOI5TQiZRQNM06LoOTdOglEImk9mWQQCYNQBMFpNeJAnbtmHbtid+QRKO45Qkfo2AKQ3A7xvl7cq85bLTLwHIAyhAujVkhN1yzUErMQ1lS0wHusinuwcst7fuwVaCnbaMWyseAWAd/EL3/2KrwQabPYbKaLPHs402e4gtttt841Ywv3eLgeE9eAF0AMy7AfZ3d5n/Y6PtNv8Bp+yd9NWMHOkAAAAASUVORK5CYII=",Qr={claude:(a,t)=>a("svg",{width:t,height:t,viewBox:"0 0 32 32",xmlns:"http://www.w3.org/2000/svg","aria-hidden":"true",focusable:"false",style:{display:"block",flexShrink:0}},a("image",{href:Wc,width:32,height:32})),openai:(a,t)=>a("svg",{width:t,height:t,fill:"currentColor",viewBox:"176 176 364 364",xmlns:"http://www.w3.org/2000/svg","aria-hidden":"true",focusable:"false",style:{display:"block",flexShrink:0}},a("path",{d:"M508.749 317.399C516.777 287.314 508.991 253.884 485.389 230.282C461.788 206.681 428.36 198.895 398.273 206.923C376.231 184.928 343.39 174.956 311.148 183.596C278.906 192.234 255.45 217.292 247.36 247.361C217.291 255.451 192.233 278.91 183.595 311.149C174.957 343.391 184.927 376.232 206.924 398.274C198.896 428.359 206.683 461.789 230.284 485.391C253.885 508.992 287.313 516.779 317.401 508.75C339.442 530.745 372.286 540.717 404.525 532.079C436.767 523.441 460.223 498.384 468.313 468.315C498.383 460.224 523.44 436.766 532.078 404.526C540.716 372.285 530.747 339.443 508.749 317.402V317.399ZM470.899 244.776C486.892 260.77 493.488 282.601 490.687 303.412L415.577 260.046C412.411 258.218 408.509 258.218 405.345 260.046L317.401 310.82V277.526C317.401 275.191 318.652 273.005 320.676 271.837L387.644 233.174C414.178 218.353 448.346 222.223 470.901 244.776H470.899ZM357.837 311.144L398.275 334.491V381.185L357.837 404.532L317.398 381.185V334.491L357.837 311.144ZM264.776 269.693C265.207 239.305 285.644 211.649 316.453 203.393C338.3 197.54 360.505 202.744 377.127 215.573L302.014 258.937C298.848 260.764 296.898 264.144 296.898 267.798V369.346L268.065 352.699C266.043 351.531 264.776 349.353 264.776 347.017V269.691V269.693ZM203.391 316.454C209.244 294.608 224.854 277.978 244.276 269.999V356.73C244.276 360.384 246.226 363.763 249.392 365.591L337.337 416.365L308.503 433.013C306.481 434.181 303.961 434.188 301.939 433.02L234.971 394.357C208.868 378.789 195.138 347.261 203.391 316.454ZM244.775 470.9C228.781 454.906 222.186 433.075 224.986 412.264L300.096 455.63C303.263 457.457 307.164 457.457 310.328 455.63L398.273 404.856V438.149C398.273 440.485 397.022 442.671 394.997 443.839L328.029 482.502C301.495 497.322 267.327 493.452 244.772 470.9H244.775ZM450.897 445.982C450.466 476.371 430.029 504.027 399.22 512.283C377.373 518.136 355.168 512.932 338.547 500.102L413.659 456.738C416.826 454.911 418.775 451.532 418.775 447.877V346.329L447.609 362.977C449.631 364.145 450.897 366.323 450.897 368.659V445.985V445.982ZM512.282 399.221C506.429 421.068 490.819 437.697 471.397 445.676V358.946C471.397 355.292 469.448 351.912 466.281 350.085L378.336 299.311L407.17 282.663C409.192 281.495 411.712 281.487 413.734 282.655L480.702 321.318C506.805 336.887 520.536 368.415 512.282 399.221Z"})),deepseek:(a,t)=>a("svg",{width:t,height:t,viewBox:"0 0 30 30",xmlns:"http://www.w3.org/2000/svg","aria-hidden":"true",focusable:"false",style:{display:"block",flexShrink:0}},a("path",{fill:`${Tt}4D6BFE`,d:"M27.501 8.46875C27.249 8.3457 27.1406 8.58008 26.9932 8.69922C26.9434 8.73828 26.9004 8.78906 26.8584 8.83398C26.4902 9.22852 26.0605 9.48633 25.5 9.45508C24.6787 9.41016 23.9785 9.66797 23.3594 10.2969C23.2275 9.52148 22.79 9.05859 22.125 8.76172C21.7764 8.60742 21.4238 8.45312 21.1807 8.11719C21.0098 7.87891 20.9639 7.61328 20.8779 7.35156C20.8242 7.19336 20.7695 7.03125 20.5879 7.00391C20.3906 6.97266 20.3135 7.13867 20.2363 7.27734C19.9258 7.84375 19.8066 8.46875 19.8174 9.10156C19.8447 10.5234 20.4453 11.6562 21.6367 12.4629C21.7725 12.5547 21.8076 12.6484 21.7646 12.7832C21.6836 13.0605 21.5869 13.3301 21.501 13.6074C21.4473 13.7852 21.3662 13.8242 21.1768 13.7461C20.5225 13.4727 19.957 13.0684 19.458 12.5781C18.6104 11.7578 17.8438 10.8516 16.8877 10.1426C16.6631 9.97656 16.4395 9.82227 16.207 9.67578C15.2314 8.72656 16.335 7.94727 16.5898 7.85547C16.8574 7.75977 16.6826 7.42773 15.8193 7.43164C14.957 7.43555 14.167 7.72461 13.1611 8.10938C13.0137 8.16797 12.8594 8.21094 12.7002 8.24414C11.7871 8.07227 10.8389 8.0332 9.84766 8.14453C7.98242 8.35352 6.49219 9.23633 5.39648 10.7441C4.08105 12.5547 3.77148 14.6133 4.15039 16.7617C4.54883 19.0234 5.70215 20.8984 7.47559 22.3633C9.31348 23.8809 11.4307 24.625 13.8457 24.4824C15.3125 24.3984 16.9463 24.2012 18.7881 22.6406C19.2529 22.8711 19.7402 22.9629 20.5498 23.0332C21.1729 23.0918 21.7725 23.002 22.2373 22.9062C22.9648 22.752 22.9141 22.0781 22.6514 21.9531C20.5186 20.959 20.9863 21.3633 20.5605 21.0371C21.6445 19.752 23.2783 18.418 23.917 14.0977C23.9668 13.7539 23.9238 13.5391 23.917 13.2598C23.9131 13.0918 23.9512 13.0254 24.1445 13.0059C24.6787 12.9453 25.1973 12.7988 25.6738 12.5352C27.0557 11.7793 27.6123 10.5391 27.7441 9.05078C27.7637 8.82422 27.7402 8.58789 27.501 8.46875ZM15.46 21.8613C13.3926 20.2344 12.3906 19.6992 11.9766 19.7227C11.5898 19.7441 11.6592 20.1875 11.7441 20.4766C11.833 20.7617 11.9492 20.959 12.1123 21.209C12.2246 21.375 12.3018 21.623 12 21.8066C11.334 22.2207 10.1768 21.668 10.1221 21.6406C8.77539 20.8477 7.64941 19.7988 6.85547 18.3652C6.08984 16.9844 5.64453 15.5039 5.57129 13.9238C5.55176 13.541 5.66406 13.4062 6.04297 13.3379C6.54199 13.2461 7.05762 13.2266 7.55664 13.2988C9.66602 13.6074 11.4619 14.5527 12.9668 16.0469C13.8262 16.9004 14.4766 17.918 15.1465 18.9121C15.8584 19.9688 16.625 20.9746 17.6006 21.7988C17.9443 22.0879 18.2197 22.3086 18.4824 22.4707C17.6895 22.5586 16.3652 22.5781 15.46 21.8613ZM16.4502 15.4805C16.4502 15.3105 16.5859 15.1758 16.7568 15.1758C16.7949 15.1758 16.8301 15.1836 16.8613 15.1953C16.9033 15.2109 16.9424 15.2344 16.9727 15.2695C17.0273 15.3223 17.0586 15.4004 17.0586 15.4805C17.0586 15.6504 16.9229 15.7852 16.7529 15.7852C16.582 15.7852 16.4502 15.6504 16.4502 15.4805ZM19.5273 17.0625C19.3301 17.1426 19.1328 17.2129 18.9434 17.2207C18.6494 17.2344 18.3281 17.1152 18.1533 16.9688C17.8828 16.7422 17.6895 16.6152 17.6074 16.2168C17.5732 16.0469 17.5928 15.7852 17.623 15.6348C17.6934 15.3105 17.6152 15.1035 17.3877 14.9141C17.2012 14.7598 16.9658 14.7188 16.7061 14.7188C16.6094 14.7188 16.5205 14.6758 16.4541 14.6406C16.3457 14.5859 16.2568 14.4512 16.3418 14.2852C16.3691 14.2324 16.501 14.1016 16.5322 14.0781C16.8838 13.877 17.29 13.9434 17.666 14.0938C18.0146 14.2363 18.2773 14.498 18.6562 14.8672C19.0439 15.3145 19.1133 15.4395 19.334 15.7734C19.5078 16.0371 19.667 16.3066 19.7754 16.6152C19.8408 16.8066 19.7559 16.9648 19.5273 17.0625Z"})),grok:(a,t)=>a("svg",{width:t,height:t,viewBox:"0 0 34 34",xmlns:"http://www.w3.org/2000/svg","aria-hidden":"true",focusable:"false",style:{display:"block",flexShrink:0}},a("path",{fill:"currentColor",d:"M13.2371 21.0407L24.3186 12.8506C24.8619 12.4491 25.6384 12.6057 25.8973 13.2294C27.2597 16.5185 26.651 20.4712 23.9403 23.1851C21.2297 25.8989 17.4581 26.4941 14.0108 25.1386L10.2449 26.8843C15.6463 30.5806 22.2053 29.6665 26.304 25.5601C29.5551 22.3051 30.562 17.8683 29.6205 13.8673L29.629 13.8758C28.2637 7.99809 29.9647 5.64871 33.449 0.844576C33.5314 0.730667 33.6139 0.616757 33.6964 0.5L29.1113 5.09055V5.07631L13.2343 21.0436"}),a("path",{fill:"currentColor",d:"M10.9503 23.0313C7.07343 19.3235 7.74185 13.5853 11.0498 10.2763C13.4959 7.82722 17.5036 6.82767 21.0021 8.2971L24.7595 6.55998C24.0826 6.07017 23.215 5.54334 22.2195 5.17313C17.7198 3.31926 12.3326 4.24192 8.67479 7.90126C5.15635 11.4239 4.0499 16.8403 5.94992 21.4622C7.36924 24.9165 5.04257 27.3598 2.69884 29.826C1.86829 30.7002 1.0349 31.5745 0.36364 32.5L10.9474 23.0341"})),glm:(a,t)=>a("svg",{width:t,height:t,viewBox:"0 0 30 30",xmlns:"http://www.w3.org/2000/svg","aria-hidden":"true",focusable:"false",style:{display:"block",flexShrink:0}},a("path",{fill:`${Tt}2D2D2D`,stroke:`${Tt}FFF`,strokeWidth:"0.6317",strokeMiterlimit:"10",d:"M24.51,28.51H5.49c-2.21,0-4-1.79-4-4V5.49c0-2.21,1.79-4,4-4h19.03c2.21,0,4,1.79,4,4v19.03   C28.51,26.72,26.72,28.51,24.51,28.51z"}),a("path",{fill:`${Tt}FFF`,d:"M15.47,7.1l-1.3,1.85c-0.2,0.29-0.54,0.47-0.9,0.47h-7.1V7.09C6.16,7.1,15.47,7.1,15.47,7.1z"}),a("polygon",{fill:`${Tt}FFF`,points:"24.3,7.1 13.14,22.91 5.7,22.91 16.86,7.1"}),a("path",{fill:`${Tt}FFF`,d:"M14.53,22.91l1.31-1.86c0.2-0.29,0.54-0.47,0.9-0.47h7.09v2.33H14.53z"})),kimi:(a,t)=>a("svg",{width:t,height:t,viewBox:"0 0 48 48",xmlns:"http://www.w3.org/2000/svg","aria-hidden":"true",focusable:"false",style:{display:"block",flexShrink:0}},a("image",{href:Gc,width:48,height:48})),goose:(a,t)=>a("svg",{width:t,height:t,fill:"currentColor",viewBox:"0 0 45 45",xmlns:"http://www.w3.org/2000/svg","aria-hidden":"true",focusable:"false",style:{display:"block",flexShrink:0}},a("path",{d:"M43.2098 39.2492L39.8118 36.4522C37.9646 34.9318 36.3923 33.1051 35.1631 31.0529C33.4647 28.2172 31.1178 25.8243 28.3164 24.071L26.9482 23.2744C26.4794 22.9485 26.1525 22.4405 26.106 21.8675C26.0762 21.4981 26.1647 21.1678 26.3712 20.8771C27.0837 19.873 30.9617 15.6995 31.6365 15.1411C32.5056 14.4228 33.4739 13.8253 34.3724 13.1412C34.5001 13.0438 34.6283 12.9469 34.7545 12.8481C34.7589 12.8437 34.7653 12.8403 34.7692 12.8363C35.0574 12.6088 35.3295 12.3671 35.5458 12.0803C36.5993 10.8604 36.5783 9.82938 36.5783 9.82938C36.5783 9.82938 36.5793 9.8284 36.5798 9.82791C36.4677 9.5534 36.0645 8.69902 35.2449 8.29825C35.9696 8.28406 36.7872 8.55564 37.1582 8.91873C37.6039 8.21947 37.8922 7.76585 38.3404 7.00347C38.4471 6.82241 38.5038 6.48771 38.2998 6.30029C38.2998 6.30029 38.2988 6.30029 38.2978 6.30029C38.2978 6.30029 38.2978 6.29931 38.2978 6.29833C38.2939 6.29442 38.289 6.29148 38.2851 6.28757C38.2812 6.28365 38.2787 6.27925 38.2743 6.27485C38.2743 6.27485 38.2734 6.27485 38.2724 6.27485C38.2724 6.27485 38.2724 6.27387 38.2724 6.27289C38.2641 6.26457 38.2548 6.25821 38.246 6.25038C38.2406 6.245 38.2362 6.23864 38.2313 6.23276C38.2254 6.22787 38.219 6.22347 38.2137 6.21808C38.2053 6.20977 38.2 6.19949 38.1911 6.19166C38.1911 6.19166 38.1897 6.19117 38.1892 6.19166C38.1892 6.19166 38.1892 6.19068 38.1892 6.1897C38.1853 6.18579 38.1804 6.18285 38.1765 6.17894C38.1726 6.17502 38.1696 6.17013 38.1657 6.16621C38.1657 6.16621 38.1642 6.16572 38.1637 6.16621C38.1637 6.16621 38.1637 6.16524 38.1637 6.16426C37.9763 5.9602 37.6416 6.01697 37.4606 6.12364C36.4692 6.70693 35.5047 7.33475 34.6351 7.88525C34.6351 7.88525 33.6046 7.86372 32.3842 8.91775C32.097 9.13452 31.8552 9.4066 31.6282 9.69433C31.6238 9.69873 31.6199 9.7046 31.6164 9.70901C31.5171 9.83476 31.4202 9.96297 31.3233 10.0912C30.6387 10.9901 30.0417 11.958 29.3234 12.8271C28.7656 13.5023 24.5915 17.3798 23.5874 18.0923C23.2967 18.2988 22.9669 18.3879 22.597 18.3575C22.0245 18.3115 21.5161 17.9842 21.1902 17.5154L20.3935 16.1472C18.6402 13.3448 16.2474 10.9989 13.4117 9.30041C11.3594 8.0712 9.5332 6.49847 8.01234 4.65172L5.2153 1.25377C5.0773 1.08642 4.81306 1.11382 4.71422 1.30662C4.39615 1.92612 3.78888 3.23411 3.32353 4.99327C3.31227 5.03487 3.32206 5.07891 3.34946 5.11218C3.92786 5.81095 5.26717 7.35089 6.8624 8.65351C6.97348 8.74403 6.88246 8.92313 6.74447 8.88496C5.36846 8.51013 4.03062 7.90825 3.02944 7.39542C2.94772 7.35383 2.84887 7.4057 2.83713 7.49672C2.68152 8.74354 2.64139 10.1127 2.80581 11.5562C2.8107 11.6032 2.84055 11.6438 2.8841 11.6629C4.02572 12.1596 5.85143 12.8804 7.76816 13.3389C7.90713 13.3722 7.90273 13.5723 7.76229 13.5992C6.26982 13.8801 4.70688 13.9427 3.43656 13.9261C3.3475 13.9251 3.28193 14.0093 3.30591 14.0949C3.56085 14.9958 3.90632 15.9118 4.3619 16.8342C4.55029 17.2487 4.75532 17.6553 4.97504 18.0532C5.01271 18.1212 5.08562 18.1618 5.16343 18.1584C6.21207 18.107 7.47946 17.9964 8.75369 17.7713C8.97095 17.7331 9.08741 18.0189 8.90391 18.1417C8.03877 18.7201 7.11588 19.2183 6.25758 19.6283C6.14259 19.6836 6.1054 19.8304 6.18125 19.9327C6.69114 20.6236 7.25191 21.2774 7.86114 21.8866C7.86114 21.8866 10.8608 24.9763 10.9425 25.2185C12.6928 23.4261 15.5701 21.4394 18.7474 19.7047C14.4921 23.1672 12.1198 25.7235 10.9258 27.1758L10.0935 28.3439C9.66091 28.9507 9.2856 29.5951 8.97193 30.2709C7.92231 32.5292 6.19201 37.0966 6.19201 37.0966C6.0594 37.4543 6.16755 37.8072 6.39753 38.0371C6.40292 38.0425 6.4083 38.0479 6.41417 38.0528C6.41955 38.0582 6.42445 38.0641 6.42983 38.0694C6.66031 38.2999 7.01263 38.4076 7.37033 38.275C7.37033 38.275 11.9368 36.5447 14.1961 35.495C14.8719 35.1814 15.5168 34.8056 16.1231 34.3735L17.4095 33.457C18.0907 32.9715 19.0234 33.0489 19.615 33.6405L22.5804 36.6058C23.1896 37.2151 23.8433 37.7758 24.5343 38.2857C24.637 38.3611 24.7833 38.3244 24.8386 38.2094C25.2492 37.3516 25.7473 36.4277 26.3252 35.5631C26.4481 35.3796 26.7343 35.4965 26.6957 35.7133C26.4701 36.988 26.3605 38.2554 26.3086 39.3035C26.3047 39.3809 26.3458 39.4543 26.4138 39.4919C26.8112 39.7121 27.2178 39.9172 27.6327 40.1051C28.5551 40.5606 29.4717 40.9066 30.3721 41.1611C30.4577 41.185 30.5419 41.1195 30.5409 41.0304C30.5237 39.7596 30.5864 38.1967 30.8677 36.7047C30.8942 36.5638 31.0943 36.5593 31.1281 36.6988C31.5861 38.616 32.3069 40.4417 32.8041 41.5829C32.8231 41.6264 32.8633 41.6558 32.9107 41.6612C34.3543 41.8256 35.7234 41.7855 36.9703 41.6298C37.0618 41.6186 37.1136 41.5197 37.0715 41.4375C36.5587 40.4364 35.9568 39.0975 35.582 37.7225C35.5443 37.584 35.7229 37.4935 35.8135 37.6046C37.1161 39.1998 38.656 40.5391 39.3548 41.1175C39.3881 41.1449 39.4326 41.1542 39.4737 41.1434C41.2333 40.6786 42.5413 40.0713 43.1604 39.7528C43.3532 39.6539 43.3806 39.3897 43.2132 39.2517L43.2098 39.2492Z"})),pi:(a,t)=>a("svg",{width:t,height:t,viewBox:"0 0 800 800",xmlns:"http://www.w3.org/2000/svg","aria-hidden":"true",focusable:"false",style:{display:"block",flexShrink:0}},a("rect",{width:800,height:800,rx:120,fill:`${Tt}09090b`}),a("path",{fill:`${Tt}fff`,fillRule:"evenodd",d:"M165.29 165.29 H517.36 V400 H400 V517.36 H282.65 V634.72 H165.29 Z M282.65 282.65 V400 H400 V282.65 Z"}),a("path",{fill:`${Tt}fff`,d:"M517.36 400 H634.72 V634.72 H517.36 Z"})),gemini:(a,t)=>a("svg",{width:t,height:t,fill:"currentColor",fillRule:"evenodd",viewBox:"0 0 24 24",xmlns:"http://www.w3.org/2000/svg","aria-hidden":"true",focusable:"false",style:{display:"block",flexShrink:0}},a("path",{d:"M20.616 10.835a14.147 14.147 0 01-4.45-3.001 14.111 14.111 0 01-3.678-6.452.503.503 0 00-.975 0 14.134 14.134 0 01-3.679 6.452 14.155 14.155 0 01-4.45 3.001c-.65.28-1.318.505-2.002.678a.502.502 0 000 .975c.684.172 1.35.397 2.002.677a14.147 14.147 0 014.45 3.001 14.112 14.112 0 013.679 6.453.502.502 0 00.975 0c.172-.685.397-1.351.677-2.003a14.145 14.145 0 013.001-4.45 14.113 14.113 0 016.453-3.678.503.503 0 000-.975 13.245 13.245 0 01-2.003-.678z"})),google:(a,t)=>a("svg",{width:t,height:t,viewBox:"0 0 24 24",xmlns:"http://www.w3.org/2000/svg","aria-hidden":"true",focusable:"false",style:{display:"block",flexShrink:0}},a("path",{fill:`${Tt}4285F4`,d:"M23 12.245c0-.905-.075-1.565-.236-2.25h-10.54v4.083h6.186c-.124 1.014-.797 2.542-2.294 3.569l-.021.136 3.332 2.53.23.022C21.779 18.417 23 15.593 23 12.245z"}),a("path",{fill:`${Tt}34A853`,d:"M12.225 23c3.03 0 5.574-.978 7.433-2.665l-3.542-2.688c-.948.648-2.22 1.1-3.891 1.1a6.745 6.745 0 01-6.386-4.572l-.132.011-3.465 2.628-.045.124C4.043 20.531 7.835 23 12.225 23z"}),a("path",{fill:`${Tt}FBBC05`,d:"M5.84 14.175A6.65 6.65 0 015.463 12c0-.758.138-1.491.361-2.175l-.006-.147-3.508-2.67-.115.054A10.831 10.831 0 001 12c0 1.772.436 3.447 1.197 4.938l3.642-2.763z"}),a("path",{fill:`${Tt}EB4335`,d:"M12.225 5.253c2.108 0 3.529.892 4.34 1.638l3.167-3.031C17.787 2.088 15.255 1 12.225 1 7.834 1 4.043 3.469 2.197 7.062l3.63 2.763a6.77 6.77 0 016.398-4.572z"})),nvidia:(a,t)=>a("svg",{width:t,height:t,fill:"currentColor",fillRule:"evenodd",viewBox:"0 0 24 24",xmlns:"http://www.w3.org/2000/svg","aria-hidden":"true",focusable:"false",style:{display:"block",flexShrink:0}},a("path",{d:"M10.212 8.976V7.62c.127-.01.256-.017.388-.021 3.596-.117 5.957 3.184 5.957 3.184s-2.548 3.647-5.282 3.647a3.227 3.227 0 01-1.063-.175v-4.109c1.4.174 1.681.812 2.523 2.258l1.873-1.627a4.905 4.905 0 00-3.67-1.846 6.594 6.594 0 00-.729.044m0-4.476v2.025c.13-.01.259-.019.388-.024 5.002-.174 8.261 4.226 8.261 4.226s-3.743 4.69-7.643 4.69c-.338 0-.675-.031-1.007-.092v1.25c.278.038.558.057.838.057 3.629 0 6.253-1.91 8.794-4.169.421.347 2.146 1.193 2.501 1.564-2.416 2.083-8.048 3.763-11.24 3.763-.308 0-.603-.02-.894-.048V19.5H24v-15H10.21zm0 9.756v1.068c-3.356-.616-4.287-4.21-4.287-4.21a7.173 7.173 0 014.287-2.138v1.172h-.005a3.182 3.182 0 00-2.502 1.178s.615 2.276 2.507 2.931m-5.961-3.3c1.436-1.935 3.604-3.148 5.961-3.336V6.523C5.81 6.887 2 10.723 2 10.723s2.158 6.427 8.21 7.015v-1.166C5.77 16 4.25 10.958 4.25 10.958h-.002z"})),mistral:(a,t)=>a("svg",{width:t,height:t,fill:"currentColor",fillRule:"evenodd",viewBox:"0 0 24 24",xmlns:"http://www.w3.org/2000/svg","aria-hidden":"true",focusable:"false",style:{display:"block",flexShrink:0}},a("path",{clipRule:"evenodd",d:"M3.428 3.4h3.429v3.428h3.429v3.429h-.002 3.431V6.828h3.427V3.4h3.43v13.714H24v3.429H13.714v-3.428h-3.428v-3.429h-3.43v3.428h3.43v3.429H0v-3.429h3.428V3.4zm10.286 13.715h3.428v-3.429h-3.427v3.429z"})),llama:(a,t)=>a("svg",{width:t,height:t,fill:"currentColor",fillRule:"evenodd",viewBox:"0 0 24 24",xmlns:"http://www.w3.org/2000/svg","aria-hidden":"true",focusable:"false",style:{display:"block",flexShrink:0}},a("path",{d:"M6.897 4c1.915 0 3.516.932 5.43 3.376l.282-.373c.19-.246.383-.484.58-.71l.313-.35C14.588 4.788 15.792 4 17.225 4c1.273 0 2.469.557 3.491 1.516l.218.213c1.73 1.765 2.917 4.71 3.053 8.026l.011.392.002.25c0 1.501-.28 2.759-.818 3.7l-.14.23-.108.153c-.301.42-.664.758-1.086 1.009l-.265.142-.087.04a3.493 3.493 0 01-.302.118 4.117 4.117 0 01-1.33.208c-.524 0-.996-.067-1.438-.215-.614-.204-1.163-.56-1.726-1.116l-.227-.235c-.753-.812-1.534-1.976-2.493-3.586l-1.43-2.41-.544-.895-1.766 3.13-.343.592C7.597 19.156 6.227 20 4.356 20c-1.21 0-2.205-.42-2.936-1.182l-.168-.184c-.484-.573-.837-1.311-1.043-2.189l-.067-.32a8.69 8.69 0 01-.136-1.288L0 14.468c.002-.745.06-1.49.174-2.23l.1-.573c.298-1.53.828-2.958 1.536-4.157l.209-.34c1.177-1.83 2.789-3.053 4.615-3.16L6.897 4zm-.033 2.615l-.201.01c-.83.083-1.606.673-2.252 1.577l-.138.199-.01.018c-.67 1.017-1.185 2.378-1.456 3.845l-.004.022a12.591 12.591 0 00-.207 2.254l.002.188c.004.18.017.36.04.54l.043.291c.092.503.257.908.486 1.208l.117.137c.303.323.698.492 1.17.492 1.1 0 1.796-.676 3.696-3.641l2.175-3.4.454-.701-.139-.198C9.11 7.3 8.084 6.616 6.864 6.616zm10.196-.552l-.176.007c-.635.048-1.223.359-1.82.933l-.196.198c-.439.462-.887 1.064-1.367 1.807l.266.398c.18.274.362.56.55.858l.293.475 1.396 2.335.695 1.114c.583.926 1.03 1.6 1.408 2.082l.213.262c.282.326.529.54.777.673l.102.05c.227.1.457.138.718.138.176.002.35-.023.518-.073.338-.104.61-.32.813-.637l.095-.163.077-.162c.194-.459.29-1.06.29-1.785l-.006-.449c-.08-2.871-.938-5.372-2.2-6.798l-.176-.189c-.67-.683-1.444-1.074-2.27-1.074z"})),qwen:(a,t)=>a("svg",{width:t,height:t,fill:"currentColor",fillRule:"evenodd",viewBox:"0 0 24 24",xmlns:"http://www.w3.org/2000/svg","aria-hidden":"true",focusable:"false",style:{display:"block",flexShrink:0}},a("path",{d:"M19.713 2.825h-5.907c0-.251-.066-.503-.196-.728L12.819.728A1.46 1.46 0 0 0 11.559 0h-1.58c-.52 0-1 .275-1.26.728l-2.42 4.19a1.45 1.45 0 0 0 0 1.453l.791 1.37c.26.448.74.727 1.26.727h11.36c.52 0 1-.275 1.26-.728l.79-1.37a1.45 1.45 0 0 0 0-1.451l-.79-1.37a1.46 1.46 0 0 0-1.26-.728zM.195 9.905l2.951 5.115a1.46 1.46 0 0 0-.531.531l-.791 1.37a1.45 1.45 0 0 0 0 1.452l.79 1.37c.26.448.74.727 1.26.727h4.84c.52 0 1-.275 1.26-.728l.79-1.37a1.45 1.45 0 0 0 0-1.451L5.086 7.083a1.46 1.46 0 0 0-1.26-.728h-1.58c-.52 0-1 .276-1.26.728l-.79 1.37a1.45 1.45 0 0 0 0 1.452m15.888 13.367 2.951-5.115c.217.125.469.196.728.196h1.582c.52 0 1-.275 1.26-.728l.79-1.37a1.45 1.45 0 0 0 0-1.451l-2.42-4.191a1.46 1.46 0 0 0-1.259-.728h-1.582c-.52 0-1 .276-1.259.728l-5.678 9.838a1.45 1.45 0 0 0 0 1.452l.79 1.37c.26.448.74.727 1.26.727h1.582c.52 0 1-.275 1.26-.728z"})),minimax:(a,t)=>a("svg",{width:t,height:t,fill:"currentColor",fillRule:"evenodd",viewBox:"0 0 24 24",xmlns:"http://www.w3.org/2000/svg","aria-hidden":"true",focusable:"false",style:{display:"block",flexShrink:0}},a("path",{d:"M16.278 2c1.156 0 2.093.927 2.093 2.07v12.501a.74.74 0 00.744.709.74.74 0 00.743-.709V9.099a2.06 2.06 0 012.071-2.049A2.06 2.06 0 0124 9.1v6.561a.649.649 0 01-.652.645.649.649 0 01-.653-.645V9.1a.762.762 0 00-.766-.758.762.762 0 00-.766.758v7.472a2.037 2.037 0 01-2.048 2.026 2.037 2.037 0 01-2.048-2.026v-12.5a.785.785 0 00-.788-.753.785.785 0 00-.789.752l-.001 15.904A2.037 2.037 0 0113.441 22a2.037 2.037 0 01-2.048-2.026V18.04c0-.356.292-.645.652-.645.36 0 .652.289.652.645v1.934c0 .263.142.506.372.638.23.131.514.131.744 0a.734.734 0 00.372-.638V4.07c0-1.143.937-2.07 2.093-2.07zm-5.674 0c1.156 0 2.093.927 2.093 2.07v11.523a.648.648 0 01-.652.645.648.648 0 01-.652-.645V4.07a.785.785 0 00-.789-.78.785.785 0 00-.789.78v14.013a2.06 2.06 0 01-2.07 2.048 2.06 2.06 0 01-2.071-2.048V9.1a.762.762 0 00-.766-.758.762.762 0 00-.766.758v3.8a2.06 2.06 0 01-2.071 2.049A2.06 2.06 0 010 12.9v-1.378c0-.357.292-.646.652-.646.36 0 .653.29.653.646V12.9c0 .418.343.757.766.757s.766-.339.766-.757V9.099a2.06 2.06 0 012.07-2.048 2.06 2.06 0 012.071 2.048v8.984c0 .419.343.758.767.758.423 0 .766-.339.766-.758V4.07c0-1.143.937-2.07 2.093-2.07z"})),antigravity:(a,t)=>a("svg",{width:t,height:t,fill:"currentColor",fillRule:"evenodd",viewBox:"0 0 24 24",xmlns:"http://www.w3.org/2000/svg","aria-hidden":"true",focusable:"false",style:{display:"block",flexShrink:0}},a("path",{d:"M21.751 22.607c1.34 1.005 3.35.335 1.508-1.508C17.73 15.74 18.904 1 12.037 1 5.17 1 6.342 15.74.815 21.1c-2.01 2.009.167 2.511 1.507 1.506 5.192-3.517 4.857-9.714 9.715-9.714 4.857 0 4.522 6.197 9.714 9.715z"}))};function Vc(a,t,e,o){const n=t!=="unknown"?Kc[t]:(o||"M").trim().charAt(0).toUpperCase()||"\u2022";return a("span",{className:"nm-brand-monogram","data-monogram":"true","aria-hidden":"true",style:{display:"inline-flex",alignItems:"center",justifyContent:"center",width:`${e}px`,height:`${e}px`,fontSize:`${Math.max(10,Math.round(e*.68))}px`,fontWeight:600,lineHeight:1,color:"var(--nm-muted, currentColor)",userSelect:"none"}},n)}const ks=new WeakMap;function ws(a,t,e){const o=Qr[t];if(typeof o!="function")return null;if(typeof a!="function")return o(a,e);let n=ks.get(a);n||(n=new Map,ks.set(a,n));const r=`${t}:${e}`;if(n.has(r))return n.get(r);const i=o(a,e);return n.set(r,i),i}function lt(a,t){const e=a.createElement,o=t.brand||Fa({model:t.model,platform:t.platform,groupId:t.groupId,groupLabel:t.groupLabel}),n=typeof t.size=="number"&&Number.isFinite(t.size)?t.size:16,r=Math.max(14,Math.min(48,Math.round(n))),i=t.title||Vt[o]||"Modelo",s=t.hostIcons||(t.hostUI?Ya(t.hostUI):null),u=s&&(o==="claude"?s.claude:o==="openai"?s.openai:o==="grok"?s.grok:o==="deepseek"?s.deepseek:o==="glm"?s.glm:o==="kimi"?s.kimi:o==="goose"?s.goose:o==="pi"?s.pi:null),l=Qr[o],c=typeof u=="function"?e(u,{size:r}):typeof l=="function"?ws(e,o,r):Vc(e,o,r,String(t.model||t.groupLabel||i));return e("span",{className:t.className?`nm-brand-logo ${t.className}`:"nm-brand-logo","data-brand":o,"data-host-icon":typeof u=="function"?"true":"false","data-official-artwork":typeof l=="function"?"true":"false",title:i,"aria-label":i,role:"img",style:{display:"inline-flex",alignItems:"center",justifyContent:"center",width:`${r}px`,height:`${r}px`,flexShrink:0,color:"currentColor",verticalAlign:"middle",lineHeight:1}},c)}const bn=`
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
`;function Hc(a,t,e=16){const o=a.createElement,n={viewBox:"0 0 24 24",width:e,height:e,fill:"none",stroke:"currentColor",strokeWidth:1.75,strokeLinecap:"round",strokeLinejoin:"round","aria-hidden":"true",focusable:"false",style:{display:"block",flexShrink:0}};switch(t){case"test":return o("svg",n,o("polyline",{points:"22 12 18 12 15 21 9 3 6 12 2 12"}));case"qualify":return o("svg",n,o("path",{d:"m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275L12 3Z"}));case"auto":return o("svg",n,o("circle",{cx:12,cy:12,r:3}),o("path",{d:"M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.6.78 1 1.51 1H21a2 2 0 1 1 0 4h-.09c-.73 0-1.25.4-1.51 1z"}));case"vip":return o("svg",n,o("path",{d:"M3 18h18l-1.5-9-4.5 4-3-6-3 6-4.5-4L3 18z"}));case"block":return o("svg",n,o("circle",{cx:12,cy:12,r:9}),o("line",{x1:5.6,y1:5.6,x2:18.4,y2:18.4}));case"pin":return o("svg",n,o("line",{x1:12,y1:17,x2:12,y2:22}),o("path",{d:"M5 17h14v-1.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V6h1a2 2 0 0 0 0-4H8a2 2 0 0 0 0 4h1v4.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24Z"}));case"apply":return o("svg",n,o("polyline",{points:"20 6 9 17 4 12"}));case"power":default:return o("svg",n,o("path",{d:"M18.36 6.64a9 9 0 1 1-12.73 0"}),o("line",{x1:12,y1:2,x2:12,y2:12}))}}function mt(a,t){var e,o;const n=a.createElement,r=t["aria-label"],i=t.title||r,s=Hc(a,t.kind,16),u=(e=t.hostUI)==null?void 0:e.IconButton,l=(o=t.hostUI)==null?void 0:o.Tooltip;let c;if(typeof u=="function"){const p=t.destructive?"destructive-quiet":t.active?"tint":"bare";c=n(u,{"aria-label":r,"aria-pressed":t.active!==void 0?t.active?"true":"false":void 0,icon:s,variant:p,size:"xs",shape:"control",disabled:!!(t.disabled||t.busy),title:i,onClick:t.onClick,...t.dataAttrs||{}})}else c=n("button",{type:"button",className:"nm-icon-action","aria-label":r,"aria-pressed":t.active!==void 0?t.active?"true":"false":void 0,"data-active":t.active?"true":"false","data-destructive":t.destructive?"true":void 0,"data-busy":t.busy?"true":void 0,"data-icon-action":t.kind,title:i,disabled:!!(t.disabled||t.busy),onClick:t.onClick,...t.dataAttrs||{}},s);return typeof l=="function"&&i?n(l,{content:i},c):c}function Yr(a,t,e){const o=a.createElement;return o("div",{className:"nm-icon-action-group",role:"group","aria-label":t},...e)}const _s={live:"ao vivo",stale:"desatualizado",error:"erro"};function Fo(a){if(a==null)return null;if(a instanceof Date){const t=a.getTime();return Number.isFinite(t)?t:null}if(typeof a=="number")return Number.isFinite(a)?a<1e12?a*1e3:a:null;if(typeof a=="string"&&a.trim()){const t=Date.parse(a);return Number.isFinite(t)?t:null}return null}function xn(a,t=Date.now()){const e=Fo(a);if(e===null)return"sem leitura";const o=Math.max(0,Math.floor((t-e)/1e3));if(o<5)return"agora";if(o<60)return`h\xE1 ${o}s`;const n=Math.floor(o/60);if(n<60)return`h\xE1 ${n}m`;const r=Math.floor(n/60);return r<24?`h\xE1 ${r}h`:`h\xE1 ${Math.floor(r/24)}d`}function ei(a,t){var e;const o=a.createElement,n=t.state??"live",r=Fo(t.updatedAt),i=(e=t.hostUI)==null?void 0:e.RelativeTime;let s;return typeof i=="function"&&r!==null?s=o(i,{timestamp:r}):s=t.label??xn(t.updatedAt,t.nowMs),o("span",{className:"nm-data-age","data-state":n,"data-source":t.source,title:`${t.source} \xB7 ${_s[n]}`},o("span",{className:"nm-data-age-dot","aria-hidden":"true"}),o("span",{className:"nm-data-age-state"},_s[n]),o("span",{"aria-hidden":"true"},"\xB7"),o("span",null,t.source),o("span",{"aria-hidden":"true"},"\xB7"),o("span",{className:"nm-num"},s))}const ti=Object.freeze({packageVersion:"0.0.0-preview.1-89e2d15",contextUiServiceDeclared:!1,existsInBuzzAuthorDesignSystem:["AlertDialog","Avatar","AvatarStack","Button","Checkbox","Dialog","EmptyState","Field","Header","IconButton","InlineChip","Input","Menu","ModalWindowDrag","NavigationItem","PanelHeader","PanelHeaderLabel","Popover","PreferenceRow","PreviewCard","RadioGroup","ScrollEdgeMaterial","Select","ShimmerText","TabDragFeedback","Tabs","Textarea","Toast","Tooltip","TypingDots","ThinkingBadge"],missingFromBuzzAuthorTypes:["ctx.ui (Cordis Context service)","Accordion","SearchField","Switch","SwitchPreferenceRow","SplitButton","Badge","CountBadge","ValueChip","KeyboardShortcut","SettingsGroup","SettingsGroupExpand","LoadingRegion","MessageListRow","IdentityRow","RelativeTime (React component; only relativeTimestamp helper exists)"]});function kn(a){var t;if(!a||typeof a!="object")return null;try{const e=typeof((t=a.reflect)==null?void 0:t.get)=="function"?a.reflect.get("ui"):null;if(e&&typeof e=="object")return e}catch{}return a.ui&&typeof a.ui=="object"?a.ui:null}function Jc(a){return a?Object.keys(a).filter(t=>typeof a[t]=="function"):[]}const Ss="nexusmind_routing_control_plane_cache_v1",Ns="nexusmind_routing_usage_cache_v1",Oa=80,Xc=[{id:"geral",label:"Geral"},{id:"tier1_fast",label:"Tier 1 r\xE1pido"},{id:"tier2_balanced",label:"Tier 2 c\xF3digo"},{id:"tier3_frontier",label:"Tier 3 frontier"},{id:"reasoning",label:"Racioc\xEDnio"},{id:"decision",label:"Decis\xE3o"}],Zc=[{id:"balanced",label:"Balanceado"},{id:"speed",label:"Velocidade"},{id:"quality",label:"M\xE1xima qualidade"},{id:"cost",label:"Menor custo"}],Qc=[25,50];function ot(a){const t=String(a||"").trim();if(!t)return"";const e=t.split("/").filter(n=>n.length>0);if(e.length<=1)return t;const o=[];for(const n of e){const r=o[o.length-1];r&&r.toLowerCase()===n.toLowerCase()||o.push(n)}return o.join("/")}function wn(a){const t=String(a||"").trim().replace(/^nexusmind_/i,"");if(!t)return"Provedor";const e=Fa({platform:t,groupId:a});return e!=="unknown"&&Vt[e]?Vt[e]:t.charAt(0).toUpperCase()+t.slice(1)}function Yc(){var a,t;try{const e=(t=(a=globalThis?.localStorage)==null?void 0:a.getItem)==null?void 0:t.call(a,Ss);if(!e)return null;const o=JSON.parse(e);if(o&&o.data&&Array.isArray(o.data.models))return{data:o.data,cachedAt:typeof o.cachedAt=="string"?o.cachedAt:new Date().toISOString()}}catch{}return null}function ep(a,t){var e,o;if(!(!a||!Array.isArray(a.models)))try{(o=(e=globalThis?.localStorage)==null?void 0:e.setItem)==null||o.call(e,Ss,JSON.stringify({data:a,cachedAt:t||a.updatedAt||new Date().toISOString()}))}catch{}}function tp(){var a,t;try{const e=(t=(a=globalThis?.localStorage)==null?void 0:a.getItem)==null?void 0:t.call(a,Ns);if(!e)return null;const o=JSON.parse(e);if(o&&typeof o.byModel=="object")return{sampleSize:Number(o.sampleSize||0),byModel:o.byModel,cachedAt:typeof o.cachedAt=="string"?o.cachedAt:new Date().toISOString()}}catch{}return null}function ap(a,t,e){var o,n;try{(n=(o=globalThis?.localStorage)==null?void 0:o.setItem)==null||n.call(o,Ns,JSON.stringify({sampleSize:a,byModel:t,cachedAt:e||new Date().toISOString()}))}catch{}}function Ht(a){return typeof a=="number"&&Number.isFinite(a)?Math.max(0,Math.round(a)):null}function op(a){if(!a||typeof a!="object")return"0 auto, 0 VIP, 0 bloq.";const t=Ht(a.autoEligibleCount),e=Ht(a.vipCount),o=Ht(a.blockedCount),n=[];return t!==null&&n.push(`${t} auto`),e!==null&&n.push(`${e} VIP`),o!==null&&n.push(`${o} bloq.`),n.length===0?"Sem classifica\xE7\xE3o ainda":n.join(", ")}function La(a){return a==null||!Number.isFinite(a)?"\u2014":a>=1e3?`${(a/1e3).toLocaleString("pt-BR",{minimumFractionDigits:1,maximumFractionDigits:1})} s`:`${Math.round(a)} ms`}function Oo(a){return a==null||!Number.isFinite(a)||a<0?"\u2014":a.toLocaleString("pt-BR",{minimumFractionDigits:1,maximumFractionDigits:1})}function ai(a,t){return`US$ ${a.toLocaleString("pt-BR",{minimumFractionDigits:t,maximumFractionDigits:t})}`}function Cs(a,t){return t!=null&&t.isFree?"Gr\xE1tis":Number.isFinite(a)&&a>0?a<.001?`${ai(a*1e3,2)}/1k`:ai(a,4):typeof t?.estimatedProbeUsd=="number"&&t.estimatedProbeUsd>0?`~${ai(t.estimatedProbeUsd,4)}`:"\u2014"}function Lo(a){return a.avgFirstTokenMs??a.avgDurationMs??a.pingLatencyMs??null}function np(a,t,e){const o=e==="asc"?1:-1;return[...a].sort((n,r)=>{let i=0;switch(t){case"model":i=ot(n.model).localeCompare(ot(r.model),"pt-BR");break;case"score":i=(n.score??-1)-(r.score??-1);break;case"latency":{const s=Lo(n),u=Lo(r);if(s===null&&u===null)i=0;else{if(s===null)return 1;if(u===null)return-1;i=s-u}break}case"calls":i=(n.calls??0)-(r.calls??0);break;case"cost":{const s=n.isFree?0:n.avgCostUsd??Number.POSITIVE_INFINITY,u=r.isFree?0:r.avgCostUsd??Number.POSITIVE_INFINITY;i=s-u;break}case"rank":default:i=(n.rank??0)-(r.rank??0);break}return i!==0?i*o:(n.rank??0)-(r.rank??0)})}function rp(a,t,e){const o=a.length,n=e===50?50:25,r=Math.max(1,Math.ceil(o/n)),i=Math.max(1,Math.min(r,Math.trunc(t)||1)),s=(i-1)*n,u=a.slice(s,s+n);return{items:u,page:i,totalPages:r,startIdx:o===0?0:s+1,endIdx:s+u.length,total:o}}const Ms=`
${bn}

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
`;function As(a,t,e,o){const n=a.createElement,r=Fo(e),i=t?.RelativeTime;return typeof i=="function"&&r!==null?n(i,{timestamp:r}):xn(e,o)}function Ts(a,t){const e=a.react,o=e.createElement,n=kn(a);return function({models:r,disabledModels:i,modelTests:s,onTestSingleModel:u,onNotify:l,vipPolicy:c,onSetModelAccessMode:p,onQuickProtectVips:m,qualityBench:d,onUpdateQualityBench:g,quarantines:y,initialControlPlane:v,catalogSnapshot:f,hostUI:x,nowMs:S}){var h,N;const b=x!==void 0?x:n,C=e.useMemo(()=>Ya(a),[]),k=S??Date.now(),A=e.useMemo(()=>{if(v)return{data:v,status:"live",fetchedAt:typeof v.updatedAt=="string"?v.updatedAt:new Date(k).toISOString()};const $=Yc();return $?{data:$.data,status:"stale",fetchedAt:$.cachedAt}:{data:null,status:"loading",fetchedAt:null}},[v]),z=e.useMemo(()=>tp(),[]),[_,F]=e.useState("geral"),[R,I]=e.useState("all"),[T,E]=e.useState(()=>Ea()),[w,B]=e.useState(()=>z?.byModel||{}),[L,X]=e.useState(()=>z?.sampleSize||0),[M,P]=e.useState(!1),[V,ae]=e.useState(!1),[D,K]=e.useState(null),[te,ge]=e.useState(""),[de,U]=e.useState(null),[ie,pe]=e.useState(!1),[q,oe]=e.useState(""),[H,ne]=e.useState("rank"),[me,ue]=e.useState("asc"),[he,Ie]=e.useState(25),[je,Oe]=e.useState(1),[G,be]=e.useState(null),[Ee,Ye]=e.useState(null),[Fe,O]=e.useState(()=>A.data),[ve,ye]=e.useState(()=>A.status),[ke,Ke]=e.useState(()=>A.fetchedAt),we=e.useCallback(async()=>{const $=a?.host;if(typeof $?.readFile=="function")for(const ee of["~/.buzz/.scratch/model-control-plane.json","/Users/heltonfraga/.buzz/.scratch/model-control-plane.json"])try{const Q=await $.readFile(ee);if(!Q)continue;const xe=typeof Q=="string"?Q:new TextDecoder("utf-8").decode(Q instanceof Uint8Array?Q:new Uint8Array(Q)),$e=JSON.parse(xe);if($e&&Array.isArray($e.models)){const Se=typeof $e.updatedAt=="string"?$e.updatedAt:new Date().toISOString();O($e),ye("live"),Ke(Se),ep($e,Se);return}}catch{}},[]);e.useEffect(()=>{v||we()},[we,v]);const Le=$=>{E(ee=>{const Q=$(ee);return Dc(Q),Q})},Qe=e.useMemo(()=>{var $,ee;try{const Q=((ee=($=a?.agents)==null?void 0:$.snapshot)==null?void 0:ee.call($))||{},xe=[],$e=new Set;for(const Se of[Q.running,Q.agents])if(Array.isArray(Se))for(const at of Se)!(at!=null&&at.key)||$e.has(at.key)||($e.add(at.key),xe.push(at));return xe.sort((Se,at)=>String(Se.name||Se.key).localeCompare(String(at.name||at.key)))}catch{return[]}},[r.length,de]);e.useEffect(()=>{!te&&Qe.length>0&&ge(Qe[0].key)},[Qe,te]);const Xe=e.useCallback(async()=>{const $=await va(a);($.sampleSize>0||Object.keys($.byModel).length>0)&&(B($.byModel),X($.sampleSize),ap($.sampleSize,$.byModel))},[]);e.useEffect(()=>{Xe()},[Xe]);const He=e.useMemo(()=>ha({catalogModels:r,groups:t,usageByModel:w,usageSampleSize:L,liveProbes:s,disabledModels:i,tier:_,policy:T,vipPolicy:c,qualityBench:d,quarantines:y,controlPlaneModels:Array.isArray(Fe?.models)?Fe.models:void 0,controlPlaneTierLadders:Fe!=null&&Fe.tierFallbackGroups&&typeof Fe.tierFallbackGroups=="object"?Fe.tierFallbackGroups:void 0,catalogSnapshot:f}),[r,w,L,s,i,_,T,c,d,y,Fe,f]);e.useEffect(()=>{He.models.length!==0&&Zr(a,He)},[He]);const Z=e.useMemo(()=>{const $=new Map;let ee=0;for(const Q of He.models){if(Q.isDisabled)continue;ee+=1;const xe=Q.group||"nexusmind_openai",$e=$.get(xe);if($e)$e.count+=1;else{const Se=t[xe],at=wn(Se?.groupName||xe),vt=Fa({platform:Q.platform||Se?.platformKey,groupId:xe,groupLabel:at});$.set(xe,{id:xe,label:at,brand:vt,count:1})}}return{totalActive:ee,providers:Array.from($.values()).sort((Q,xe)=>xe.count-Q.count||Q.label.localeCompare(xe.label))}},[He.models,t]),[j,ce]=e.useState({}),le=e.useRef(null);e.useEffect(()=>{le.current=null},[_,R,H,me,q,ie,T.forceFree]);const Me=e.useMemo(()=>{const $=q.trim().toLowerCase();return He.models.filter(ee=>{if(ee.isDisabled||R!=="all"&&ee.group!==R||T.forceFree&&!ee.isFree)return!1;const Q=it(ee.model),xe=!!j[Q];if(ie&&!ee.eligibleForAuto&&!xe)return!1;if($){const $e=ot(ee.model).toLowerCase();if(!ee.model.toLowerCase().includes($)&&!$e.includes($))return!1}return!0})},[He.models,R,T.forceFree,ie,q,j]),Ge=e.useMemo(()=>{const $=np(Me,H,me);if(H==="rank"&&Array.isArray(le.current)&&le.current.length>0){const ee=new Map;return le.current.forEach((Q,xe)=>ee.set(Q,xe)),[...$].sort((Q,xe)=>{const $e=Q.canonicalKey||it(Q.model),Se=xe.canonicalKey||it(xe.model),at=ee.has($e)?ee.get($e):Number.MAX_SAFE_INTEGER,vt=ee.has(Se)?ee.get(Se):Number.MAX_SAFE_INTEGER;return at!==vt?at-vt:(Q.rank??0)-(xe.rank??0)})}return $},[Me,H,me]),Pe=async $=>{H==="rank"&&!le.current&&(le.current=Ge.map(Q=>Q.canonicalKey||it(Q.model)));const ee=it($.model);ce(Q=>Q[ee]?Q:{...Q,[ee]:!0}),await u($.model)},Ne=e.useMemo(()=>rp(Ge,je,he),[Ge,je,he]);e.useEffect(()=>{je>Ne.totalPages&&Oe(Ne.totalPages)},[je,Ne.totalPages]);const dt=$=>{le.current=null,H===$?ue(ee=>ee==="asc"?"desc":"asc"):(ne($),ue($==="model"||$==="latency"||$==="cost"||$==="rank"?"asc":"desc")),Oe(1)},Ze=He.bestByTier[_]||null,Yt=T.tierPins[_]||null,Bt=$=>{Le(ee=>{const Q=$.toLowerCase(),xe=ee.autoAssignBlocked.some($e=>$e.toLowerCase()===Q)?ee.autoAssignBlocked.filter($e=>$e.toLowerCase()!==Q):[...ee.autoAssignBlocked,$];return{...ee,autoAssignBlocked:xe}})},ea=$=>{Le(ee=>{const Q={...ee.tierPins};return Q[_]===$?delete Q[_]:Q[_]=$,{...ee,tierPins:Q}})},Lt=async()=>{const $=Ne.items.slice(0,6);if($.length!==0){P(!0),l({type:"info",text:`Testando sa\xFAde HTTP 200 dos top ${$.length} modelos...`});try{await Promise.all($.map(ee=>u(ee.model))),await Xe(),l({type:"success",text:"Ranking e pol\xEDticas sincronizados com o OrgFy e agentes."})}finally{P(!1)}}},_a=async()=>{const $=Ne.items.slice(0,8);if($.length!==0){ae(!0),K(`Eval 0/${$.length}`),l({type:"info",text:`Rodando Eval de qualidade e tool-calling nos top ${$.length} modelos...`});try{const ee=$.map(Se=>({model:Se.model,group:t[Se.group]||At(Se.model,t)})),Q=await _o(a,ee,(Se,at)=>{K(`Eval ${Se}/${at}`)});g?.(Q),await dr(a,Q),await Xe();const xe=$.map(Se=>Q[Se.model]).filter(Boolean),$e=xe.filter(Se=>Se.online&&Se.toolCallOk).length;l({type:"success",text:`Eval conclu\xEDdo: ${$e}/${xe.length} aprovados em tool-calling. Ranking e OrgFy atualizados.`})}catch(ee){l({type:"error",text:`Erro no eval manual: ${ee?.message||ee}`})}finally{ae(!1),K(null)}}},ta=async($,ee)=>{const Q=a?.agents,xe=Qe.find($e=>$e.key===te);if(!xe||typeof Q?.save!="function"){l({type:"error",text:"Selecione um agente para aplicar o modelo."});return}U($);try{const $e={...xe.config&&typeof xe.config=="object"?xe.config:{},model:$,provider:ee};await Q.save(xe.key,{config:$e}),l({type:"success",text:`${xe.name||xe.key} atualizado para ${ot($)}.`})}catch($e){l({type:"error",text:`Falha ao aplicar: ${$e?.message||$e}`})}finally{U(null)}},ut=Fe?.summary||null,_t=Array.isArray(Fe?.models)?Fe.models:[],et=Array.isArray(Fe?.providerHealth)?Fe.providerHealth:[],sa=typeof((h=a?.decisions)==null?void 0:h.decide)=="function",zt=_t.filter($=>$.evalApproved),Da=zt.length>0?Math.round(zt.reduce(($,ee)=>$+Number(ee.latencyMs||0),0)/zt.length):null,Sa=e.useMemo(()=>{if(_t.length>0){const $=[],ee=new Set;for(const Q of _t){const xe=it(String(Q?.model||""));if(!(!xe||ee.has(xe))&&(ee.add(xe),$.push(Q),$.length>=8))break}return $.map(Q=>{var xe;return{model:String(Q.model||""),displayName:ot(String(Q.model||"")),provider:String(Q.provider||""),score:Math.max(0,Math.min(100,Number(Q.evalScore??0))),latencyMs:typeof Q.latencyMs=="number"?Q.latencyMs:null,online:Q.online!==!1,evalApproved:!!Q.evalApproved,policyState:String(Q.policyState||"auto"),prodSuccessPct:typeof((xe=Q.prod24h)==null?void 0:xe.successRate24hPct)=="number"?Q.prod24h.successRate24hPct:null}})}return He.models.filter($=>!$.isDisabled).slice(0,8).map($=>({model:$.model,displayName:ot($.model),provider:$.group,score:Math.max(0,Math.min(100,Number($.score??0))),latencyMs:Lo($),online:$.online!==!1,evalApproved:$.score>=Oa&&$.toolCallOk!==!1,policyState:$.accessMode,prodSuccessPct:null}))},[_t,He.models]),Na=e.useMemo(()=>{if(et.length>0)return et.map(ee=>{const Q=Ht(ee.total)??0,xe=Ht(ee.approved)??0,$e=Ht(ee.online)??0,Se=Q>0?Math.round(xe/Q*100):Math.max(0,Math.min(100,Number(ee.healthPct??0)));return{provider:String(ee.provider||""),displayName:wn(String(ee.provider||"")),approved:xe,total:Q,online:$e,healthPct:Se,avgLatencyMs:typeof ee.avgLatencyMs=="number"?ee.avgLatencyMs:null}});const $=new Map;for(const ee of He.models){if(ee.isDisabled)continue;const Q=ee.group||"nexusmind_openai",xe=$.get(Q)||{total:0,approved:0,online:0,latSum:0,latN:0};xe.total+=1,ee.score>=Oa&&ee.toolCallOk!==!1&&(xe.approved+=1),ee.online===!0&&(xe.online+=1);const $e=Lo(ee);typeof $e=="number"&&$e>0&&(xe.latSum+=$e,xe.latN+=1),$.set(Q,xe)}return Array.from($.entries()).map(([ee,Q])=>({provider:ee,displayName:wn(ee),approved:Q.approved,total:Q.total,online:Q.online,healthPct:Q.total>0?Math.round(Q.approved/Q.total*100):0,avgLatencyMs:Q.latN>0?Math.round(Q.latSum/Q.latN):null}))},[et,He.models]),J=ve==="live"?"Ao vivo":ve==="stale"?"Em cache":"Atualizando",Ae=ve==="live"?"ok":ve==="stale"?"warn":"neutral",Be=($,ee,Q,xe)=>{const $e=H===ee,Se=$e?me==="asc"?"ascending":"descending":"none",at=$e?me==="asc"?"\u2191":"\u2193":"";return o("th",{key:ee,"aria-sort":Se,"data-align":Q,"data-sort-col":ee},o("button",{type:"button",className:"rt-sort-btn","data-active":$e?"true":"false",onClick:()=>dt(ee),title:xe||`Ordenar por ${$}`},o("span",null,$),at?o("span",{"aria-hidden":"true"},at):null))},Ve=Sa.length>0||Na.length>0;return o("div",{"data-routing-ranking":"true"},o("style",{"data-routing-ranking-css":"true"},Ms),ut&&o("section",{className:"rt-kpi-wrap","data-nm-sota-dashboard":"true"},o("div",{className:"rt-kpi-head"},o("div",{style:{display:"flex",alignItems:"center",gap:"8px",flexWrap:"wrap"}},o("h4",{className:"rt-section-title"},"Resumo do roteamento"),o("span",{className:"rt-section-sub"},Fe!=null&&Fe.evalVersion?`Eval ${Fe.evalVersion}`:"Eval ativo")),o("span",{className:"rt-meta-age","data-snapshot-status":ve},o("span",{className:"rt-dot","data-tone":Ae,"aria-hidden":"true"}),o("span",null,J),ke?o("span",{"data-snapshot-age":"true"},As(e,b,ke,k)):null)),o("div",{className:"rt-kpi-strip"},[{label:"Aprovados no eval",val:`${Ht(ut.approvedCount)??0}/${Ht(ut.totalEvaluated)??0}`,sub:op(ut),tone:"ok"},{label:"Sucesso real em 24h",val:typeof ut.prodSuccessRate24hPct=="number"&&Number.isFinite(ut.prodSuccessRate24hPct)?`${ut.prodSuccessRate24hPct.toLocaleString("pt-BR",{minimumFractionDigits:1,maximumFractionDigits:1})}%`:"\u2014",sub:`${(Ht(ut.prodTurns24h)??0).toLocaleString("pt-BR")} turnos, ${Ht(ut.prodErrors24h)??0} erros`,tone:(ut.prodSuccessRate24hPct??100)>=95?"ok":"warn"},{label:"Lat\xEAncia m\xE9dia (aprovados)",val:La(Da),sub:"12 ferramentas, schema \u2265 80%",tone:"neutral"},{label:"Roteamento e decis\xE3o",val:sa?"Decision API":"Eval-First",sub:T.forceFree?"Modo :free ativo":`Auto #1: ${Ze?ot(Ze.model):(N=Fe?.bestByTier)!=null&&N.geral?ot(String(Fe.bestByTier.geral)):"\u2014"}`,tone:"neutral"}].map($=>o("div",{key:$.label,className:"rt-kpi-cell"},o("span",{className:"rt-kpi-label"},$.label),o("span",{className:"rt-kpi-val","data-tone":$.tone},$.val),o("span",{className:"rt-kpi-sub",title:$.sub},$.sub))))),Ve&&o("div",{className:"rt-charts-grid","data-routing-charts":"true"},o("section",{className:"rt-chart-card","data-routing-chart":"top-models",onMouseLeave:()=>be(null)},o("div",{className:"rt-chart-head"},o("div",{style:{display:"flex",flexDirection:"column",gap:"2px",minWidth:0}},o("h4",{className:"rt-section-title"},"Melhores modelos"),o("span",{className:"rt-section-sub"},"Nota de avalia\xE7\xE3o e lat\xEAncia (limiar de aprova\xE7\xE3o em 80)")),!ut&&o("span",{className:"rt-meta-age","data-snapshot-status":ve},o("span",{className:"rt-dot","data-tone":Ae,"aria-hidden":"true"}),o("span",null,J),ke?o("span",{"data-snapshot-age":"true"},As(e,b,ke,k)):null)),G&&o("div",{className:"rt-chart-tooltip",role:"status","data-chart-tooltip":"top-models"},o("span",{className:"rt-chart-tooltip-title"},G.displayName),o("span",{className:"rt-chart-tooltip-sub"},`Nota ${Oo(G.score)} / 100 (${G.score>=Oa?"acima do limiar 80":"abaixo do limiar 80"})`),o("span",{className:"rt-chart-tooltip-sub"},`Lat\xEAncia ${La(G.latencyMs)}${typeof G.prodSuccessPct=="number"?`, sucesso 24h ${Math.round(G.prodSuccessPct)}%`:""}`)),o("div",{className:"rt-bar-list",role:"list","aria-label":"Melhores modelos por nota"},Sa.map($=>{const ee=$.online?$.policyState==="blocked"?"warn":$.policyState==="vip"?"accent":$.score>=Oa?"ok":"warn":"danger",Q=G?.model===$.model;return o("div",{key:$.model,className:"rt-model-bar-row",role:"listitem",tabIndex:0,"data-hovered":Q?"true":"false","data-chart-model-row":$.model,onMouseEnter:()=>be($),onFocus:()=>be($),onBlur:()=>be(null)},o("div",{className:"rt-model-bar-id",title:$.model},lt(e,{model:$.model,groupId:$.provider,size:16,hostIcons:C}),o("span",{className:"rt-model-bar-name"},$.displayName)),o("div",{className:"rt-track-wrap",title:`Nota ${Oo($.score)} (limiar de aprova\xE7\xE3o: ${Oa})`},o("div",{className:"rt-track-approved-zone","aria-hidden":"true"}),o("div",{className:"rt-track-threshold","data-threshold-marker":String(Oa),"aria-hidden":"true"}),o("div",{className:"rt-track-fill","data-tone":ee,style:{width:`${Math.max(3,Math.min(100,$.score))}%`}})),o("span",{className:"rt-bar-score"},Oo($.score)),o("span",{className:"rt-bar-lat"},La($.latencyMs)))})),o("div",{className:"rt-threshold-legend"},o("span",null,`Faixa de aprova\xE7\xE3o marcada em ${Oa} pontos`),o("span",{className:"nm-num"},"Escala 0\u2013100"))),o("section",{className:"rt-chart-card","data-routing-chart":"provider-health",onMouseLeave:()=>Ye(null)},o("div",{className:"rt-chart-head"},o("div",{style:{display:"flex",flexDirection:"column",gap:"2px",minWidth:0}},o("h4",{className:"rt-section-title"},"Sa\xFAde por provedor"),o("span",{className:"rt-section-sub"},"Aprovados sobre total e estado online")),o("span",{className:"rt-section-sub nm-num"},`${Na.length} provedores`)),Ee&&o("div",{className:"rt-chart-tooltip",role:"status","data-chart-tooltip":"provider-health"},o("span",{className:"rt-chart-tooltip-title"},Ee.displayName),o("span",{className:"rt-chart-tooltip-sub"},`${Ee.approved}/${Ee.total} aprovados (${Ee.healthPct}%), ${Ee.online} online`),o("span",{className:"rt-chart-tooltip-sub"},`Lat\xEAncia m\xE9dia ${La(Ee.avgLatencyMs)}`)),o("div",{className:"rt-bar-list",role:"list","aria-label":"Sa\xFAde por provedor"},Na.map($=>{const ee=Math.max(0,Math.min(100,$.healthPct)),Q=$.online>0&&ee>=70?"ok":$.online>0||ee>=40?"warn":"danger",xe=ee>=70?"ok":ee>=40?"warn":"danger",$e=Ee?.provider===$.provider;return o("div",{key:$.provider,className:"rt-prov-row",role:"listitem",tabIndex:0,"data-hovered":$e?"true":"false","data-chart-provider-row":$.provider,onMouseEnter:()=>Ye($),onFocus:()=>Ye($),onBlur:()=>Ye(null)},o("div",{className:"rt-prov-head"},o("span",{className:"rt-prov-left"},lt(e,{platform:$.provider,groupId:$.provider,groupLabel:$.displayName,size:16,hostIcons:C}),o("span",{className:"rt-prov-name"},$.displayName),o("span",{className:"nm-led","data-tone":Q,"data-provider-led":$.provider,title:`${$.online} online`,"aria-label":`${$.online} online`})),o("span",{className:"rt-prov-metrics"},o("span",{className:"rt-prov-approved"},`${$.approved}/${$.total} aprov.`),o("span",null,La($.avgLatencyMs)))),o("div",{className:"rt-track-wrap",title:`${$.approved} de ${$.total} aprovados (${ee}%)`},o("div",{className:"rt-track-fill","data-tone":xe,style:{width:`${Math.max(ee>0?4:0,ee)}%`}})))})),o("div",{className:"rt-threshold-legend"},o("span",null,"Corte: tool-calling \u2265 80%, schema \u2265 80% e nota \u2265 80"),o("span",{className:"nm-mono"},Fe?.evalVersion||"sota-v2")))),o("section",{className:"rt-filter-bar","data-routing-filter-bar":"true"},o("div",{className:"rt-filter-row"},o("div",{className:"rt-provider-chips",role:"group","aria-label":"Filtrar por provedor"},o("button",{type:"button",className:"rt-chip","data-provider-chip":"all","data-active":R==="all"?"true":"false",onClick:()=>{I("all"),Oe(1)}},o("span",null,"Todos"),o("span",{className:"rt-chip-count"},String(Z.totalActive))),Z.providers.map($=>o("button",{key:$.id,type:"button",className:"rt-chip","data-provider-chip":$.id,"data-active":R===$.id?"true":"false",onClick:()=>{I($.id),Oe(1)}},lt(e,{brand:$.brand,groupId:$.id,groupLabel:$.label,size:14,hostIcons:C}),o("span",null,$.label),o("span",{className:"rt-chip-count"},String($.count))))),o("div",{style:{display:"flex",alignItems:"center",gap:"6px",flexWrap:"wrap"}},m&&o("button",{type:"button",className:"nm-btn","data-variant":"soft",onClick:m},"Proteger VIPs"),o("button",{type:"button",className:"nm-btn","data-variant":"soft","data-run-manual-eval":"true",onClick:_a,disabled:V||M||Ne.items.length===0,title:"Testa tool-calling, integridade e lat\xEAncia dos top 8 modelos e atualiza o Ranking e o OrgFy"},V?D||"Rodando eval...":"Rodar eval (top 8)"),o("button",{type:"button",className:"nm-btn","data-variant":"primary",onClick:Lt,disabled:M||V},M?"Testando...":"Testar top 6"))),o("div",{className:"rt-filter-controls"},o("label",{className:"rt-field"},o("span",{className:"rt-field-label"},"Tier"),o("select",{className:"nm-select","data-filter-tier":"true",value:_,onChange:$=>{F($.target.value),Oe(1)}},Xc.map($=>o("option",{key:$.id,value:$.id},$.label)))),o("label",{className:"rt-field"},o("span",{className:"rt-field-label"},"Crit\xE9rio"),o("select",{className:"nm-select","data-filter-strategy":"true",value:T.strategy,onChange:$=>{Le(ee=>({...ee,strategy:$.target.value})),Oe(1)}},Zc.map($=>o("option",{key:$.id,value:$.id},$.label)))),o("label",{className:"rt-field"},o("span",{className:"rt-field-label"},"Teto custo/req"),o("select",{className:"nm-select","data-filter-cost-cap":"true",value:T.maxCostPerReqUsd===null?"":String(T.maxCostPerReqUsd),onChange:$=>{const ee=$.target.value?Number($.target.value):null;Le(Q=>({...Q,maxCostPerReqUsd:ee})),Oe(1)}},o("option",{value:""},"Sem teto"),o("option",{value:"0.005"},"\u2264 US$ 0,005"),o("option",{value:"0.02"},"\u2264 US$ 0,020"),o("option",{value:"0.05"},"\u2264 US$ 0,050"))),o("label",{className:"rt-field"},o("span",{className:"rt-field-label"},"Buscar"),o("input",{type:"text",className:"nm-input","data-filter-search":"true",placeholder:"Filtrar modelo...",value:q,onChange:$=>{oe($.target.value),Oe(1)}}))),o("div",{className:"rt-toggles"},o("label",{className:"rt-toggle-pill","data-active":ie?"true":"false"},o("input",{type:"checkbox",className:"nm-check","data-filter-only-eligible":"true",checked:ie,onChange:$=>{pe(!!$.target.checked),Oe(1)}}),"S\xF3 eleg\xEDveis"),o("label",{className:"rt-toggle-pill","data-active":T.forceFree?"true":"false"},o("input",{type:"checkbox",className:"nm-check","data-filter-force-free":"true",checked:T.forceFree,onChange:$=>{Le(ee=>({...ee,forceFree:!!$.target.checked})),Oe(1)}}),"For\xE7ar modelos :free"))),o("div",{className:"rt-winner-bar","data-has-winner":Ze?"true":"false","data-routing-winner":"true"},o("div",{className:"rt-winner-left"},o("span",{className:"nm-pill","data-tone":"accent"},Ze!=null&&Ze.pinned?"Fixado":"Auto #1"),Ze&&lt(e,{model:Ze.model,platform:Ze.platform,groupId:Ze.group,size:16,hostIcons:C}),o("span",{className:"rt-winner-name",title:Ze?Ze.model:void 0},Ze?ot(Ze.model):"Nenhum eleg\xEDvel"),Ze&&o("span",{className:"nm-num",style:{fontSize:"11.5px",color:"var(--nm-muted)"}},`nota ${Oo(Ze.score)}, ${Ze.calls.toLocaleString("pt-BR")} reqs, ${Cs(Ze.avgCostUsd)}`)),Qe.length>0&&(()=>{var $,ee;const Q=Qe.find(Se=>Se.key===te)||Qe[0],xe=String((($=Q?.config)==null?void 0:$.model)||"").trim(),$e=String(((ee=Q?.config)==null?void 0:ee.provider)||"").trim();return o("div",{className:"rt-winner-apply"},o("div",{className:"rt-winner-agent-wrap"},o("span",{className:"rt-winner-agent-label"},"Agente:"),o("span",{className:"rt-winner-agent-brand","data-selected-agent-model-icon":"true",title:xe?`Modelo atual do agente: ${xe}`:"Modelo padr\xE3o do agente"},lt(e,{model:xe||void 0,groupId:$e||void 0,size:15,hostIcons:C})),o("select",{className:"nm-select","data-winner-agent-select":"true","aria-label":"Selecionar agente para aplicar modelo",value:te,onChange:Se=>ge(Se.target.value)},Qe.map(Se=>o("option",{key:Se.key,value:Se.key},Se.name||Se.key)))),Ze&&o("button",{type:"button",className:"nm-btn","data-variant":"soft",onClick:()=>ta(Ze.model,Ze.group),disabled:de!==null},"Aplicar #1"))})()),o("section",{className:"rt-table-card"},o("table",{className:"rt-table","data-testid":"routing-ranking-table"},o("colgroup",null,o("col",{className:"rt-col-rank"}),o("col",{className:"rt-col-model"}),o("col",{className:"rt-col-score"}),o("col",{className:"rt-col-lat"}),o("col",{className:"rt-col-calls"}),o("col",{className:"rt-col-cost"}),o("col",{className:"rt-col-mode"}),o("col",{className:"rt-col-actions"})),o("thead",null,o("tr",null,o("th",{key:"rank"},"#"),Be("Modelo","model"),Be("Nota","score","right"),Be("Lat\xEAncia p50","latency","right"),Be("Chamadas","calls","right","Chamadas nos \xFAltimos 30 dias (alinhado \xE0 Vis\xE3o geral)"),Be("Custo","cost","right"),o("th",{key:"mode"},"Modo"),o("th",{key:"actions","data-align":"right"},"A\xE7\xF5es"))),o("tbody",null,Ne.items.length===0?o("tr",{className:"rt-empty-row"},o("td",{colSpan:8,style:{padding:"24px 16px",textAlign:"center",color:"var(--nm-muted)"}},"Nenhum modelo corresponde aos crit\xE9rios atuais.")):Ne.items.map(($,ee)=>{var Q,xe;const $e=(Ne.page-1)*he+ee+1,Se=ot($.model),at=Yt===$.model,vt=$.quarantined?"danger":$.online===!0?"ok":$.online===!1?"danger":"idle",qn=$.quarantined?"Quarentena":$.online===!0?"Online":$.online===!1?"Erro":"Sem teste",Ua=wn($.group),Bn=Lo($),uo=it($.model),bt=s[$.model]||((Q=Object.entries(s||{}).find(([qi])=>it(qi)===uo))==null?void 0:Q[1])||null,Ra=Cs($.avgCostUsd,{isFree:$.isFree,estimatedProbeUsd:((xe=d?.[$.model])==null?void 0:xe.estimatedCostUsd)??null}),co=p?Yr(e,`Modo de acesso de ${Se}`,[mt(e,{kind:"auto","aria-label":`Auto para ${Se}`,title:"Auto: liberado para pool autom\xE1tico dos agentes",active:$.accessMode==="auto",hostUI:b,onClick:()=>p($.model,"auto"),dataAttrs:{"data-row-mode":"auto","data-model":$.model}}),mt(e,{kind:"vip","aria-label":`VIP para ${Se}`,title:"VIP: reservado para Iris e Conselho",active:$.accessMode==="vip",hostUI:b,onClick:()=>p($.model,"vip"),dataAttrs:{"data-row-mode":"vip","data-model":$.model}}),mt(e,{kind:"block","aria-label":`Bloquear ${Se}`,title:"Bloqueado para roteamento autom\xE1tico",active:$.accessMode==="blocked",destructive:!0,hostUI:b,onClick:()=>p($.model,"blocked"),dataAttrs:{"data-row-mode":"blocked","data-model":$.model}})]):mt(e,{kind:$.autoAssignBlocked?"block":"auto","aria-label":$.autoAssignBlocked?`Desbloquear ${Se}`:`Bloquear ${Se} para auto`,title:$.autoAssignBlocked?"Bloqueado para auto (clique para liberar)":"Liberado para auto (clique para bloquear)",active:!$.autoAssignBlocked,destructive:$.autoAssignBlocked,hostUI:b,onClick:()=>Bt($.model)});return o("tr",{key:$.model,"data-ranking-row":$.model,"data-blocked":$.autoAssignBlocked?"true":"false"},o("td",{className:"rt-cell-muted nm-num"},String($e)),o("td",{"data-col":"model"},o("div",{className:"rt-model-cell"},o("span",{className:"rt-model-icon"},lt(e,{model:$.model,platform:$.platform,groupId:$.group,size:16,hostIcons:C})),o("div",{className:"rt-model-layers"},o("div",{className:"rt-model-top"},o("span",{className:"rt-model-name",title:$.model,"data-model-display":"true"},Se),at&&o("span",{className:"rt-mini-tag","data-tone":"accent"},"Fixado"),$.isFree&&o("span",{className:"rt-mini-tag"},"Gr\xE1tis")),o("div",{className:"rt-model-sub","data-model-sub":"true"},o("span",null,Ua),$.toolCallOk!==null&&o("span",{className:"rt-tc-badge","data-ok":$.toolCallOk?"true":"false",title:$.toolCallOk?"Tool-calling validado":"Falha no tool-calling"},$.toolCallOk?"TC":"TC!"),o("span",{className:"rt-status-inline","data-tone":vt==="idle"?void 0:vt,title:$.inLadder?`Ativo na escada${$.ladderTiers.length?` (${$.ladderTiers.join(", ")})`:""}`:$.ladderExclusionReason||qn},o("span",{className:"nm-led","data-tone":vt==="idle"?void 0:vt}),qn),bt?.status==="testing"&&o("span",{className:"rt-test-badge","data-tone":"info","data-row-test-status":"testing"},"Testando..."),bt?.status==="ok"&&o("span",{className:"rt-test-badge","data-tone":"ok","data-row-test-status":"ok"},typeof bt.latency=="number"?`Teste OK (${La(bt.latency)})`:"Teste OK"),bt?.status==="error"&&o("span",{className:"rt-test-badge","data-tone":"danger","data-row-test-status":"error",title:bt.errorMsg||"Falha no teste de sa\xFAde"},"Falha no teste"))))),o("td",{className:"rt-cell-num rt-cell-score","data-col":"score","data-label":"Nota"},Oo($.score)),o("td",{className:"rt-cell-num rt-cell-muted","data-col":"latency","data-label":"Lat\xEAncia p50"},La(Bn)),o("td",{className:"rt-cell-num rt-cell-muted","data-col":"calls","data-label":"Chamadas"},$.calls>0?$.calls.toLocaleString("pt-BR"):"\u2014"),o("td",{className:"rt-cell-num rt-cell-muted","data-col":"cost","data-label":"Custo"},Ra),o("td",{"data-col":"mode"},co),o("td",{"data-col":"actions"},o("div",{className:"rt-cell-actions"},mt(e,{kind:"pin","aria-label":at?`Desafixar ${Se}`:`Fixar ${Se} neste tier`,title:at?"Desafixar deste tier":`Fixar como padr\xE3o para ${_}`,active:at,hostUI:b,onClick:()=>ea($.model),dataAttrs:{"data-row-action":"pin","data-model":$.model}}),mt(e,{kind:"test","aria-label":`Testar ${Se}`,title:"Testar lat\xEAncia e resposta HTTP 200",busy:bt?.status==="testing",hostUI:b,onClick:()=>void Pe($),dataAttrs:{"data-row-action":"test","data-model":$.model}}),mt(e,{kind:"apply","aria-label":`Aplicar ${Se} no agente`,title:Qe.length===0?"Nenhum agente selecionado":$.accessMode==="blocked"?"Modelo bloqueado":"Aplicar este modelo no agente selecionado",disabled:Qe.length===0||$.accessMode==="blocked"||de===$.model,busy:de===$.model,hostUI:b,onClick:()=>void ta($.model,$.group),dataAttrs:{"data-row-action":"apply","data-model":$.model}}))))}))),o("div",{className:"rt-pagination","data-routing-pagination":"true"},o("span",null,Ne.total===0?"0 modelos":`Mostrando ${Ne.startIdx}\u2013${Ne.endIdx} de ${Ne.total.toLocaleString("pt-BR")} modelos`),o("div",{className:"rt-page-controls"},o("div",{className:"nm-segmented",role:"group","aria-label":"Itens por p\xE1gina"},Qc.map($=>o("button",{key:$,type:"button",className:"nm-seg-btn","data-page-size":String($),"data-active":he===$?"true":"false",onClick:()=>{Ie($),Oe(1)}},`${$}/p\xE1g`))),o("button",{type:"button",className:"nm-btn","data-page-nav":"prev",disabled:Ne.page<=1,onClick:()=>Oe($=>Math.max(1,$-1))},"Anterior"),o("span",{className:"nm-num"},`${Ne.page}/${Ne.totalPages}`),o("button",{type:"button",className:"nm-btn","data-page-nav":"next",disabled:Ne.page>=Ne.totalPages,onClick:()=>Oe($=>Math.min(Ne.totalPages,$+1))},"Pr\xF3xima")))))}}function ip(a,t){var e,o;if(!t)return null;try{const n=a?.agents,r=Array.isArray((o=(e=n?.snapshot)==null?void 0:e.call(n))==null?void 0:o.agents)?n.snapshot().agents:[],i=String(t.pubkey||"").trim().toLowerCase(),s=String(t.agentKey||"").trim(),u=String(t.name||"").trim().toLowerCase(),l=(s?r.find(d=>String(d?.key||"")===s):null)||(i?r.find(d=>String(d?.pubkey||"").toLowerCase()===i):null)||(u?r.find(d=>String(d?.name||"").toLowerCase()===u):null)||null;if(!l)return null;const c=(typeof n?.types=="function"?n.types():[]).find(d=>String(d?.key||"")===String(l.type||"")),p=Array.isArray(c?.tabs)?c.tabs:[],m=p.find(d=>d?.role==="activity"&&typeof d?.component=="function")||p.find(d=>typeof d?.component=="function"&&/activity|transcript/i.test(String(d?.id||d?.title||"")))||null;return m!=null&&m.component?{rawAgent:l,ActivityTabComponent:m.component}:null}catch{return null}}function lp(a){const t=a.react,e=t.createElement,o=typeof t?.Component=="function"?class extends t.Component{constructor(n){super(n),this.state={error:null}}static getDerivedStateFromError(n){return{error:n instanceof Error?n.message:String(n||"Erro ao renderizar Transcript")}}componentDidUpdate(n){n.resetKey!==this.props.resetKey&&this.state.error&&this.setState({error:null})}render(){return this.state.error?e("div",{style:{padding:"16px",display:"flex",flexDirection:"column",gap:"8px",fontSize:"12px"}},e("div",{style:{fontWeight:600,color:"var(--nm-danger)"}},"N\xE3o foi poss\xEDvel renderizar o Transcript nativo aqui."),e("div",{className:"nm-mono",style:{fontSize:"11px",color:"var(--nm-muted)"}},this.state.error)):this.props.children}}:({children:n})=>n??null;return function({target:n,onClose:r}){var i,s;t.useEffect(()=>{if(!n)return;const x=S=>{S.key==="Escape"&&r()};return window.addEventListener("keydown",x),()=>window.removeEventListener("keydown",x)},[n,r]);const u=t.useMemo(()=>ip(a,n),[n?.agentKey,n?.pubkey,n?.name,n?.opening]),l=t.useCallback(()=>{},[]),c=t.useCallback(async()=>{},[]),p=t.useMemo(()=>{if(n!=null&&n.channelId)return{channelId:n.channelId,...n.rootId?{rootId:n.rootId}:{}}},[n?.channelId,n?.rootId]),m=t.useMemo(()=>{if(n!=null&&n.channelId)return{opening:n.opening,done:l}},[n?.channelId,n?.opening,l]);if(!n)return null;const d=u?.rawAgent||null,g=u?.ActivityTabComponent||null,y=d?.name||n.name||n.agentKey||"Agente",v=(i=d?.config)!=null&&i.model?`${((s=d?.config)==null?void 0:s.provider)||"goose"} / ${d.config.model}`:"",f=`${d?.key||n.agentKey||""}:${n.channelId||""}:${n.opening}`;return e("div",{"data-nm-activity-drawer":"true",onClick:x=>{x.target===x.currentTarget&&r()},style:{position:"fixed",inset:0,zIndex:60,background:"rgba(0, 0, 0, 0.45)",display:"flex",justifyContent:"flex-end"}},e("aside",{role:"complementary","aria-label":`Atividade de ${y}`,style:{width:"min(560px, 95vw)",height:"100%",background:"var(--nm-card)",borderLeft:"1px solid var(--nm-border)",display:"flex",flexDirection:"column",overflow:"hidden"}},e("style",null,`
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
          `),e("div",{style:{display:"flex",alignItems:"center",gap:"10px",padding:"12px 16px",borderBottom:"1px solid var(--nm-border)",flexShrink:0}},d!=null&&d.picture?e("img",{src:d.picture,alt:y,style:{width:"28px",height:"28px",objectFit:"contain",display:"block",flexShrink:0}}):e("span",{style:{width:"28px",textAlign:"center",fontSize:"12px",fontWeight:600,color:"var(--text-secondary, var(--nm-fg-secondary))",flexShrink:0}},y.slice(0,2).toUpperCase()),e("div",{style:{flex:1,minWidth:0}},e("div",{title:`Atividade de ${y}`,style:{fontWeight:600,fontSize:"13px",color:"var(--nm-fg)",overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}},`Atividade de ${y}`),v&&e("div",{title:v,style:{fontSize:"11px",color:"var(--nm-muted)",overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}},v)),e("button",{type:"button",className:"nm-btn",onClick:r,"aria-label":"Fechar atividade",style:{padding:"4px 9px",fontSize:"12px"}},"\xD7")),e("div",{"data-nm-activity-body":"true",style:{position:"relative",flex:1,minHeight:0,overflowY:"auto",padding:"14px 16px",display:"flex",flexDirection:"column"}},g&&d?e(o,{resetKey:f},e(g,{key:`${d.key}:${n.channelId||""}:${n.rootId||""}`,agent:d,conversation:p,initialTranscript:m,close:r,save:c})):e("div",{className:"nm-surface",style:{padding:"14px",fontSize:"12px",color:"var(--nm-muted)"}},`Aba nativa de atividade indispon\xEDvel para ${y} neste dispositivo.`))))}}const sp=`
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
`;function oi(a){const t=String(a||"").toLowerCase();return t.includes(":free")||t.includes("-free")||t.endsWith("free")}function _n(a){return String(a||"").trim().toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[^a-z0-9]+/g,"-").replace(/^-+|-+$/g,"")}function zs(a){const t=new Date(a);return`${t.getUTCFullYear()}-${String(t.getUTCMonth()+1).padStart(2,"0")}-${String(t.getUTCDate()).padStart(2,"0")}`}function dp(a,t){const e=/^(\d{4})-(\d{2})-(\d{2})$/.exec(a);if(!e)return a;const o=Date.UTC(Number(e[1]),Number(e[2])-1,Number(e[3]));return zs(o+t*864e5)}const up=5*60*1e3;function cp(a,t,e,o,n,r,i){var s,u;if(!a)return null;const l=[];for(let c=1;c<=n;c++){const p=`${No}usage_list_p${c}_${o}_${t}_${e}___`;let m=null;try{m=a.getItem(p)}catch{return null}if(!m)return c===1?null:l;try{const d=JSON.parse(m),g=Date.parse(d?.fetched_at||"");if(!Number.isFinite(g)||Math.abs(r-g)>i)return null;const y=Array.isArray((s=d?.data)==null?void 0:s.items)?d.data.items:[];l.push(...y);const v=typeof((u=d?.data)==null?void 0:u.pages)=="number"?d.data.pages:null;if(y.length<o||v!==null&&c>=v)break}catch{return null}}return l}async function $s(a,t){var e;const o=String(t.token||"").trim();if(!o||o==="connected")return{};if(!$t(o,t.preferMcp))return{};try{const n=t.nowMs??Date.now(),r=zs(n),i=dp(r,-29),s=t.maxPages??5,u=100,l=t.storage!==void 0?t.storage:typeof localStorage<"u"&&localStorage?localStorage:null,c=cp(l,i,r,u,s,n,t.cacheTtlMs??up);if(c!==null)return c.length>0?Es(c):{};const p=await It(a,{getToken:()=>o,storage:l,now:()=>n,userAgent:"BuzzDesktop/3.0"}).fetchPaginatedUsageLogs({start_date:i,end_date:r,maxPages:s,pageSize:u}),m=Array.isArray((e=p.data)==null?void 0:e.items)?p.data.items:[];return m.length>0?Es(m):{}}catch{return{}}}function pp(a){const t=String(a||"").trim();if(!t)return"AG";const e=t.split(/\s+/).filter(Boolean);return e.length>=2?`${e[0].charAt(0)}${e[1].charAt(0)}`.toUpperCase():t.slice(0,2).toUpperCase()}function Is(a){return typeof a!="number"||!Number.isFinite(a)||a<=0?"\u2014":`US$ ${a.toLocaleString("pt-BR",{minimumFractionDigits:2,maximumFractionDigits:2})}`}function mp(a){return typeof a!="number"||!Number.isFinite(a)||a<=0?"\u2014":Math.trunc(a).toLocaleString("pt-BR")}function gp(a,t=Date.now()){if(!a)return"\u2014";const e=Date.parse(a);if(!Number.isFinite(e))return"\u2014";const o=Math.max(0,Math.floor((t-e)/1e3));if(o<60)return"agora";const n=Math.floor(o/60);if(n<60)return`h\xE1 ${n} min`;const r=Math.floor(n/60);if(r<24)return`h\xE1 ${r} h`;const i=Math.floor(r/24);return i===1?"h\xE1 1 dia":`h\xE1 ${i} dias`}function ni(a){const t=String(a||"").trim();return t?t.replace(/\s*\([^)]*\)\s*$/g,"").trim()||t:"padr\xE3o"}function ri(a,t){return String(a||"").trim().toLowerCase().startsWith("tier/")?"unknown":Fa({model:a,groupId:t})}function ii(a,t,e){const o=String(t||"").trim().toLowerCase(),n=String(e||"").trim().toLowerCase();return o.startsWith("tier/")||n==="nexusmind_router"?"Roteador":Vt[a]||"Outros"}function Es(a){const t={};for(const e of a||[]){if(!e||typeof e!="object")continue;const o=rr(e.session_id);if(!o||o===pa)continue;const n=_n(o);if(!n)continue;t[n]||(t[n]={cost30dUsd:0,requests30d:0,lastUsedAt:null});const r=t[n];r.requests30d+=1;const i=e.actual_cost??e.total_cost,s=typeof i=="number"&&Number.isFinite(i)&&i>0?i:0;if(r.cost30dUsd+=s,typeof e.created_at=="string"&&e.created_at.trim()){const u=Date.parse(e.created_at),l=r.lastUsedAt?Date.parse(r.lastUsedAt):NaN;Number.isFinite(u)&&(!Number.isFinite(l)||u>l)&&(r.lastUsedAt=e.created_at)}}return t}function fp(a,t){if(!t||typeof t!="object")return{cost30dUsd:0,requests30d:0,lastUsedAt:null};const e=new Set,o=_n(a.key),n=_n(a.name);a.key&&e.add(a.key),o&&e.add(o),n&&e.add(n);for(const r of[o,n])r&&(r.startsWith("orgfy-")&&e.add(r.slice(6)),r.startsWith("agent-")&&e.add(r.slice(6)));for(const r of e){const i=t[r];if(i)return i}for(const[r,i]of Object.entries(t)){const s=_n(r);if(s&&e.has(s))return i}return{cost30dUsd:0,requests30d:0,lastUsedAt:null}}function Po(a){var t,e;try{const o=((e=(t=a?.agents)==null?void 0:t.snapshot)==null?void 0:e.call(t))||{},n=new Set(Array.isArray(o.running)?o.running.map(s=>String(s?.key||"")):[]),r=new Set,i=[];for(const s of[o.agents,o.running])if(Array.isArray(s))for(const u of s){const l=String(u?.key||"").trim();if(!l||r.has(l))continue;r.add(l);const c=u!=null&&u.config&&typeof u.config=="object"?u.config:{},p=String(u?.name||c?.name||l).trim()||l,m=typeof u?.picture=="string"&&u.picture.trim()?u.picture.trim():void 0;i.push({key:l,pubkey:typeof u?.pubkey=="string"?u.pubkey:void 0,name:p,picture:m,running:n.has(l)||u?.status==="running",provider:String(c?.provider||"padr\xE3o"),model:String(c?.model||"padr\xE3o"),harness:String(c?.harness||"goose"),config:c})}return i.sort((s,u)=>s.running!==u.running?s.running?-1:1:s.name.localeCompare(u.name,"pt-BR"))}catch{return[]}}function Sn(a){return Po(a).length}function vp(a,t){const e=a.createElement;return e("div",{className:"nm-card nm-agents-filterbar","data-agents-filterbar":"true"},e("div",{className:"nm-agents-filter-row"},e("input",{type:"search",className:"nm-input nm-agents-search",placeholder:t.searchPlaceholder,"aria-label":t.searchPlaceholder,"data-agent-search":"true",value:t.search,onChange:o=>t.onSearchChange(o.target.value)}),e("div",{className:"nm-segmented",role:"group","aria-label":"Filtrar por estado"},[{id:"all",label:`Todos (${t.totalCount})`},{id:"online",label:`Online (${t.onlineCount})`},{id:"inactive",label:`Inativo (${t.inactiveCount})`}].map(o=>e("button",{key:o.id,type:"button",className:"nm-seg-btn","data-active":t.statusFilter===o.id?"true":"false","data-agent-filter-status":o.id,"aria-pressed":t.statusFilter===o.id?"true":"false",onClick:()=>t.onStatusFilterChange(o.id)},o.label))),e("select",{className:"nm-select nm-agents-sort","aria-label":"Ordenar agentes","data-agent-sort":"true",value:t.sortBy,onChange:o=>t.onSortChange(o.target.value)},e("option",{value:"spend"},"Ordenar: gasto 30 d"),e("option",{value:"name"},"Ordenar: nome"),e("option",{value:"last_used"},"Ordenar: \xFAltimo uso"))),e("div",{className:"nm-agents-chips",role:"group","aria-label":"Filtros por uso e provedor"},t.chips.map(o=>e("button",{key:o.id,type:"button",className:"nm-filter-chip","data-active":o.active?"true":"false","aria-pressed":o.active?"true":"false",onClick:o.onClick,...o.dataAttrs||{}},o.icon||null,e("span",null,o.label),typeof o.count=="number"&&e("span",{className:"nm-filter-chip-count"},`${o.count}`))),t.hasActiveFilters&&e("button",{type:"button",className:"nm-btn","data-variant":"ghost","data-agent-clear-filters":"true",onClick:t.onClearFilters,style:{padding:"4px 8px",fontSize:"11.5px"}},"Limpar filtros")))}function Fs(a,t){const e=a.react,o=e.createElement,n=lp(a);return function({models:r,disabledModels:i,modelTests:s,onNotify:u,vipPolicy:l,onToggleVipAgent:c,onFailoverAgent:p,agentUsageBySlug:m,renderModelMark:d,hostUI:g,nowMs:y}){const[v,f]=e.useState(()=>Po(a)),[x,S]=e.useState(""),[h,N]=e.useState("all"),[b,C]=e.useState(!1),[k,A]=e.useState("all"),[z,_]=e.useState(!1),[F,R]=e.useState("spend"),[I,T]=e.useState(null),[E,w]=e.useState({}),[B,L]=e.useState(null),[X,M]=e.useState(null),[P,V]=e.useState(!1),ae=e.useCallback(()=>{f(Po(a))},[]);e.useEffect(()=>{ae();const Z=a?.agents;if(typeof Z?.subscribe=="function")try{const j=Z.subscribe(()=>{ae()});return()=>{typeof j=="function"&&j()}}catch{}},[ae]),e.useEffect(()=>{let Z=!0;return va(a).then(j=>{if(!Z)return;const ce=Ea(),le=ha({catalogModels:r,groups:t,usageByModel:j.byModel,usageSampleSize:j.sampleSize,liveProbes:s,disabledModels:i,tier:"tier2_balanced",policy:ce}),Me=le.bestByTier.tier2_balanced||le.bestByTier.geral;Me!=null&&Me.model&&Me!=null&&Me.group&&L({model:Me.model,group:Me.group})}).catch(()=>{}),()=>{Z=!1}},[r,i,s]);const D=e.useMemo(()=>{const Z=Ya(a);return Z.foundNames.length>0||!g?Z:Ya(g)},[g]),K=e.useMemo(()=>{if(!g||typeof g!="object")return null;const Z=(le,Me)=>{try{return le[Me]}catch{return}},j=Z(g,"IconButton"),ce=Z(g,"Tooltip");return typeof j!="function"&&typeof ce!="function"?null:{IconButton:typeof j=="function"?j:void 0,Tooltip:typeof ce=="function"?ce:void 0}},[g]),te=m??{},ge=e.useMemo(()=>{const Z=new Set(i||[]),j=(r||[]).filter(ce=>ce?.id&&!Z.has(ce.id)).map(ce=>({id:String(ce.id),group:String(ce.primaryGroup||Array.isArray(ce.groups)&&ce.groups[0]||"")}));return j.length>0?j:Object.values(t||{}).map(ce=>({id:ce.defaultModel,group:ce.id}))},[r,i]),de=e.useMemo(()=>v.map(Z=>{const j=fp(Z,te),ce=j.cost30dUsd>0||j.requests30d>0||!!j.lastUsedAt,le=ri(Z.model,Z.provider),Me=Z.model.toLowerCase().startsWith("tier/")||Z.provider.toLowerCase()==="nexusmind_router"?"router":le,Ge=ii(le,Z.model,Z.provider),Pe=j.lastUsedAt?Date.parse(j.lastUsedAt):NaN;return{agent:Z,usage:j,hasUsage:ce,brand:le,providerBucket:Me,providerLabel:Ge,lastUsedMs:Number.isFinite(Pe)?Pe:0}}),[v,te]),U=e.useMemo(()=>{const Z=new Map;for(const j of de){const ce=Z.get(j.providerBucket);ce?ce.count+=1:Z.set(j.providerBucket,{key:j.providerBucket,brand:j.brand,label:j.providerLabel,count:1,sampleModel:j.agent.model})}return Array.from(Z.values()).sort((j,ce)=>ce.count!==j.count?ce.count-j.count:j.label.localeCompare(ce.label,"pt-BR"))},[de]),ie=e.useMemo(()=>{const Z=x.trim().toLowerCase();return de.filter(j=>{const{agent:ce,hasUsage:le,providerBucket:Me,providerLabel:Ge}=j;return!(h==="online"&&!ce.running||h==="inactive"&&ce.running||b&&!le||k!=="all"&&Me!==k||z&&!oi(ce.model)||Z&&!ce.name.toLowerCase().includes(Z)&&!ce.model.toLowerCase().includes(Z)&&!ce.provider.toLowerCase().includes(Z)&&!Ge.toLowerCase().includes(Z))}).sort((j,ce)=>F==="name"?j.agent.name.localeCompare(ce.agent.name,"pt-BR"):F==="last_used"?ce.lastUsedMs!==j.lastUsedMs?ce.lastUsedMs-j.lastUsedMs:ce.usage.cost30dUsd!==j.usage.cost30dUsd?ce.usage.cost30dUsd-j.usage.cost30dUsd:j.agent.name.localeCompare(ce.agent.name,"pt-BR"):ce.usage.cost30dUsd!==j.usage.cost30dUsd?ce.usage.cost30dUsd-j.usage.cost30dUsd:ce.usage.requests30d!==j.usage.requests30d?ce.usage.requests30d-j.usage.requests30d:j.agent.running!==ce.agent.running?j.agent.running?-1:1:j.agent.name.localeCompare(ce.agent.name,"pt-BR"))},[de,x,h,b,k,z,F]),pe=x.trim().length>0||h!=="all"||b||k!=="all"||z,q=e.useMemo(()=>ie.filter(Z=>Z.hasUsage),[ie]),oe=e.useMemo(()=>ie.filter(Z=>!Z.hasUsage),[ie]),H=!pe&&F==="spend"&&q.length>0&&oe.length>0,ne=H?q:ie,me=H?oe:[],ue=P,he=e.useMemo(()=>v.filter(Z=>oi(Z.model)).length,[v]),Ie=e.useMemo(()=>v.filter(Z=>Z.running).length,[v]),je=Math.max(0,v.length-Ie),Oe=e.useMemo(()=>de.filter(Z=>Z.hasUsage).length,[de]),G=e.useMemo(()=>de.reduce((Z,j)=>Z+j.usage.cost30dUsd,0),[de]),be=[{id:"tier/vip-iris",group:"nexusmind_router",label:"tier/vip-iris"},{id:"tier/diretoria",group:"nexusmind_router",label:"tier/diretoria"},{id:"tier/frontier",group:"nexusmind_router",label:"tier/frontier"},{id:"tier/reasoning",group:"nexusmind_router",label:"tier/reasoning"},{id:"tier/code",group:"nexusmind_router",label:"tier/code"},{id:"tier/fast",group:"nexusmind_router",label:"tier/fast"}],Ee=Z=>{const j=String(Z||"").toLowerCase();return/\biris\b/.test(j)?"tier/vip-iris":/(\bbento\b(?!\s*arquit)|conselho|board|\bcoo\b|\bceo\b|\bcfo\b|\bcto\b|\bcro\b|\bcpo\b|\bcgo\b|lara)/.test(j)&&!/arquit/.test(j)?"tier/diretoria":/(arquit|teo|vera|hugo|revis|\bqa\b|segur|secur)/.test(j)?"tier/reasoning":/(\bpo\b|or[aá]culo|scout|cron|pesquisa|\bsol\b)/.test(j)?"tier/fast":"tier/code"},Ye=(Z,j,ce)=>{if(String(Z||"").toLowerCase().startsWith("tier/"))return"nexusmind_router";const le=ge.find(Me=>Me.id===Z);if(le!=null&&le.group)return le.group;if(j&&Z===j&&ce)return ce},Fe=Z=>{const j=Object.values(t||{}),ce=j.find(le=>le?.platformKey===Z&&le?.defaultKey)||j.find(le=>le?.platformKey===Z);return ce?.id||null},O=Z=>{const j=String(Z||"").toLowerCase();if(j.startsWith("tier/"))return"nexusmind_router";const ce=ge.find(le=>le.id===Z);return ce!=null&&ce.group?ce.group:j.includes("grok")?Fe("grok")||"nexusmind_openai":j.includes("gemini")?Fe("gemini")||Fe("antigravity")||"nexusmind_openai":j.includes("thinking")||j.includes("antigravity")?Fe("antigravity")||"nexusmind_openai":j.includes("claude")?Fe("anthropic")||"nexusmind_openai":Fe("openai")||Object.keys(t||{})[0]||"nexusmind_openai"},[ve,ye]=e.useState(!1),ke=async()=>{const Z=a?.agents;if(typeof Z?.save!="function"){u({type:"error",text:"API ctx.agents.save() indispon\xEDvel neste runtime."});return}ye(!0);let j=0;try{const ce=Po(a);for(const le of ce){const Me=Ee(le.name);if(le.provider.toLowerCase()==="nexusmind_router"&&le.model.toLowerCase()===Me)continue;const Ge={...le.config&&typeof le.config=="object"?le.config:{},provider:"nexusmind_router",model:Me};try{await Z.save(le.key,{config:Ge}),j+=1}catch{}}ae(),u({type:"success",text:j>0?`${j} agente(s) migrado(s) para nexusmind_router / tier/* com sucesso.`:"Todos os agentes j\xE1 est\xE3o padronizados no Roteador Local (tier/*)."})}finally{ye(!1)}},Ke=async(Z,j,ce)=>{var le,Me;const Ge=a?.agents;if(typeof Ge?.save!="function"){u({type:"error",text:"API ctx.agents.save() indispon\xEDvel neste runtime."});return}const Pe=ce||O(j);T(Z.key);try{const Ne=Po(a).find(Ze=>Ze.key===Z.key)||Z,dt={...Ne.config&&typeof Ne.config=="object"?Ne.config:{},provider:Pe,model:j};await Ge.save(Z.key,{config:dt}),ae(),u({type:"success",text:`${Z.name} atualizado para ${j} (${Pe.replace("nexusmind_","")}).`});try{(Me=(le=a?.notifications)==null?void 0:le.notify)==null||Me.call(le,{title:"NexusMind Gateway",body:`${Z.name} \u2192 ${j}`})}catch{}}catch(Ne){u({type:"error",text:`Falha ao atualizar ${Z.name}: ${Ne?.message||Ne}`})}finally{T(null)}},we=()=>{var Z,j;try{(j=(Z=a?.navigation)==null?void 0:Z.open)==null||j.call(Z,{version:1,kind:"page",pluginId:"digital.cortexx.orgfy",pageId:"orgfy"})}catch{}},Le=(Z,j,ce=16)=>{if(ce===16&&typeof d=="function")return d(Z,j);const le=ri(Z,j),Me=ii(le,Z,j),Ge=String(Z||"").toLowerCase().startsWith("tier/")||String(j||"").toLowerCase()==="nexusmind_router";return lt(e,{brand:le,model:Ge?Me:Z,groupId:j,groupLabel:Me,size:ce,hostIcons:D,title:Me})},Qe=Z=>{const{agent:j,usage:ce}=Z,le=I===j.key,Me=oi(j.model),Ge=E[j.key]??j.model,Pe=Ye(Ge,j.model,j.provider),Ne=!!(Ge&&Ge!==j.model),dt=!!(l&&ca(j.name,l)),Ze=!!(B&&!dt&&j.model!==B.model),Yt=Le(j.model,j.provider,16),Bt=ri(Ge,Pe),ea=ii(Bt,Ge,Pe),Lt=String(Ge||"").toLowerCase().startsWith("tier/")||String(Pe||"").toLowerCase()==="nexusmind_router",_a=lt(e,{brand:Bt,model:Lt?ea:Ge,groupId:Pe,groupLabel:ea,size:16,hostIcons:D,title:ea}),ta=Is(ce.cost30dUsd),ut=mp(ce.requests30d),_t=gp(ce.lastUsedAt,y);return o("div",{key:j.key,className:"nm-agent-row",role:"listitem","data-agent-row":j.key},o("div",{className:"nm-agent-main"},j.picture?o("img",{src:j.picture,alt:j.name,"data-agent-avatar":"image",style:{width:"30px",height:"30px",objectFit:"contain",display:"block",flexShrink:0,marginTop:"2px"}}):o("span",{"data-agent-avatar":"initials","aria-hidden":"true",style:{width:"30px",height:"30px",display:"inline-flex",alignItems:"center",justifyContent:"center",fontSize:"12px",fontWeight:600,color:"var(--text-secondary, var(--nm-fg-secondary))",flexShrink:0,marginTop:"2px"}},pp(j.name)),o("div",{className:"nm-agent-layers"},o("div",{className:"nm-agent-top"},o("span",{className:"nm-agent-name",title:j.name},j.name),dt&&o("span",{className:"nm-pill","data-tone":"warn",style:{fontSize:"10px",padding:"1px 6px",flexShrink:0}},"VIP"),o("span",{className:"nm-agent-status"},o("span",{"data-agent-led":j.running?"online":"inactive",style:{width:"6px",height:"6px",borderRadius:"50%",backgroundColor:j.running?"var(--nm-ok)":"var(--nm-muted)",flexShrink:0}}),j.running?"Online":"Inativo")),o("div",{className:"nm-agent-bottom"},o("span",{className:"nm-agent-model"},Yt?o("span",{"data-agent-model-mark":"true",style:{display:"inline-flex",alignItems:"center",flexShrink:0}},Yt):null,o("span",{className:"nm-agent-model-name","data-agent-model-name":j.key,title:j.model},j.model),Me&&o("span",{className:"nm-pill","data-tone":"warn",style:{fontSize:"10px",padding:"1px 6px",flexShrink:0}},"Gr\xE1tis")),o("span",{className:"nm-agent-metrics"},o("span",{className:"nm-num","data-agent-spend":j.key,title:ce.requests30d>0?`${ta} em 30 d (${ut} req)`:"Gasto nos \xFAltimos 30 dias",style:{fontWeight:ce.cost30dUsd>0?600:400,color:ce.cost30dUsd>0?"var(--text-primary, var(--nm-fg))":"var(--text-tertiary, var(--nm-muted))"}},ta),o("span",{className:"nm-num","data-agent-last-used":j.key,title:ce.lastUsedAt?`\xDAltimo uso: ${ce.lastUsedAt}`:"Sem uso recente",style:{color:"var(--text-secondary, var(--nm-muted))"}},_t))))),o("div",{className:"nm-agent-picker-wrap"},o("div",{className:"nm-agent-model-picker","data-agent-picker-wrap":j.key,"data-agent-picker-brand":Bt},o("span",{"data-agent-picker-mark":j.key,style:{display:"inline-flex",alignItems:"center",flexShrink:0}},_a),o("select",{"data-agent-model-select":j.key,"aria-label":`Modelo de ${j.name}`,title:Ge,value:Ge,onChange:et=>w(sa=>({...sa,[j.key]:et.target.value}))},!be.some(et=>et.id===j.model)&&!ge.some(et=>et.id===j.model)&&o("option",{key:"__current",value:j.model},ni(j.model)),o("optgroup",{key:"__tiers",label:"Roteador local"},be.map(et=>o("option",{key:et.id,value:et.id},ni(et.label)))),o("optgroup",{key:"__models",label:"Modelos diretos"},ge.slice(0,80).map(et=>o("option",{key:et.id,value:et.id},ni(et.id)))))),Ne&&o("button",{type:"button",className:"nm-btn","data-variant":"primary","data-agent-save":j.key,onClick:()=>Ke(j,Ge),disabled:le,style:{padding:"5px 10px",fontSize:"11.5px",flexShrink:0}},le?"Salvando...":"Salvar")),o("div",{className:"nm-agent-actions-wrap"},o("div",{className:"nm-icon-action-bar","data-agent-actions":j.key},mt(e,{kind:"test","aria-label":`Atividade de ${j.name}`,title:`Atividade \u2014 ver hist\xF3rico de ${j.name}`,hostUI:K,onClick:()=>{M({agentKey:j.key,pubkey:j.pubkey,name:j.name,opening:Date.now()})},dataAttrs:{"data-agent-action":"activity","data-agent-key":j.key}}),c&&l&&mt(e,{kind:"vip","aria-label":dt?`Remover prote\xE7\xE3o VIP de ${j.name}`:`Proteger ${j.name} como VIP`,title:dt?"VIP ativo \u2014 protegido contra troca autom\xE1tica":"Proteger como agente VIP",active:dt,hostUI:K,onClick:()=>c(j.name),dataAttrs:{"data-agent-action":"vip","data-agent-key":j.key}}),p&&mt(e,{kind:"power","aria-label":`Failover de ${j.name}`,title:`Failover \u2014 trocar modelo de ${j.name} respeitando isolamento VIP`,disabled:le,busy:le,hostUI:K,onClick:async()=>{T(j.key);try{await p(j.key),ae()}finally{T(null)}},dataAttrs:{"data-agent-action":"failover","data-agent-key":j.key}}),Ze&&mt(e,{kind:"qualify","aria-label":`Usar modelo #1 em ${j.name}`,title:`Usar #1 (${B.model})`,disabled:le,busy:le,hostUI:K,onClick:()=>Ke(j,B.model,B.group),dataAttrs:{"data-agent-action":"use-top1","data-agent-key":j.key}}))))},Xe=[{id:"used-30d",label:"Com uso em 30 d",count:Oe,active:b,onClick:()=>C(Z=>!Z),dataAttrs:{"data-agent-filter-used30d":"true"}},...he>0?[{id:"only-free",label:"S\xF3 :free",count:he,active:z,onClick:()=>_(Z=>!Z),dataAttrs:{"data-agent-filter-free":"true"}}]:[],...U.map(Z=>({id:`prov:${Z.key}`,label:Z.label,count:Z.count,icon:lt(e,{brand:Z.brand,model:Z.key==="router"?Z.label:Z.sampleModel,groupLabel:Z.label,size:14,hostIcons:D,title:Z.label}),active:k===Z.key,onClick:()=>A(j=>j===Z.key?"all":Z.key),dataAttrs:{"data-agent-provider-chip":Z.key}}))],He=()=>{S(""),N("all"),C(!1),A("all"),_(!1)};return o("div",{"data-agents-tab":"true"},o("style",{"data-nm-agents-icon-actions":"true"},bn),o("style",{"data-nm-agents-v5":"true"},sp),o("div",{className:"nm-card nm-agents-summary"},o("div",{className:"nm-agents-summary-stats"},o("span",{className:"nm-num"},"Agentes: ",o("strong",{style:{color:"var(--text-primary, var(--nm-fg))"}},`${v.length}`)),o("span",{className:"nm-pill","data-tone":"ok"},`${Ie} online`),G>0?o("span",{className:"nm-num"},"Gasto 30 d: ",o("strong",{style:{color:"var(--text-primary, var(--nm-fg))"}},Is(G))):v.length>0&&o("span",{"data-agents-empty-usage":"true",style:{color:"var(--text-secondary, var(--nm-muted))"}},"Sem uso nos \xFAltimos 30 dias"),he>0&&o("span",{className:"nm-pill","data-tone":"warn"},`${he} usando :free`),B&&o("span",{className:"nm-pill nm-agents-top1-pill","data-tone":"accent",title:`Modelo #1 no ranking: ${B.model}`},`#1 ${B.model}`)),o("div",{className:"nm-agents-summary-actions"},o("button",{type:"button",className:"nm-btn","data-variant":"primary",disabled:ve,onClick:ke,title:"Padroniza todos os agentes no Roteador Local (nexusmind_router / tier/*)",style:{padding:"5px 10px",fontSize:"12px"}},ve?"Aplicando tiers...":"Aplicar tiers em todos"),o("button",{type:"button",className:"nm-btn",onClick:ae,style:{padding:"5px 10px",fontSize:"12px"}},"Atualizar"),o("button",{type:"button",className:"nm-btn","data-variant":"soft",onClick:we,title:"Abrir OrgFy Factory via navega\xE7\xE3o nativa do Buzz",style:{padding:"5px 10px",fontSize:"12px"}},"OrgFy Factory \u2197"))),vp(e,{search:x,onSearchChange:S,searchPlaceholder:"Buscar agente ou modelo",statusFilter:h,onStatusFilterChange:N,totalCount:v.length,onlineCount:Ie,inactiveCount:je,sortBy:F,onSortChange:R,chips:Xe,hasActiveFilters:pe,onClearFilters:He}),o("div",{className:"nm-card","data-agents-card":"true"},o("div",{className:"nm-agents-list",role:"list","aria-label":"Lista de agentes"},ne.length===0?o("div",{style:{padding:"24px 16px",textAlign:"center",fontSize:"12.5px",color:"var(--nm-muted)"}},v.length===0?"Nenhum agente retornado por ctx.agents.snapshot().":"Nenhum agente corresponde ao filtro atual."):ne.map(Qe)),me.length>0&&o("div",{"data-agents-unused-group":"true",style:{borderTop:"1px solid var(--border-primary, var(--nm-border))"}},o("button",{type:"button","data-agents-unused-toggle":"true","aria-expanded":ue?"true":"false",onClick:()=>V(Z=>!Z),style:{width:"100%",display:"flex",alignItems:"center",justifyContent:"space-between",padding:"11px 14px",border:"none",backgroundColor:"transparent",color:"var(--text-secondary, var(--nm-fg-secondary))",fontSize:"12.5px",fontWeight:500,cursor:"pointer",textAlign:"left"}},o("span",{className:"nm-num"},`Sem uso nos \xFAltimos 30 dias (${me.length})`),o("span",{style:{color:"var(--affordance-accent-prominent, var(--nm-primary-text))",fontWeight:600}},ue?"Ocultar":"Mostrar")),ue&&o("div",{className:"nm-agents-list",role:"list","data-agents-unused-list":"true",style:{borderTop:"1px solid var(--border-primary, var(--nm-border))"}},me.map(Qe)))),o(n,{target:X,onClose:()=>M(null)}))}}function li(a){const t=a.errorCause||a.reason||"",e=wo(t,a.httpStatus),o=a.errorCause?a.errorCause:sr(a.errorKind,a.reason,e);return a.errorKind!=="unknown"&&a.errorKind!=="ok"?{badge:e?`HTTP ${e} \xB7 ${a.errorKind}`:a.errorKind,detail:o}:e?{badge:`HTTP ${e}`,detail:o}:/manual/i.test(t)?{badge:"manual",detail:o}:{badge:"erro",detail:o}}const Os={enabled:!0,wakeOnFailover:!0,notifyOnFailover:!0,benchIntervalMin:30,pollIntervalSec:12},Ls={ok:0,weekly_limit:60*60*1e3,not_found:120*60*1e3,auth_error:120*60*1e3,malformed_tool:30*60*1e3,stream_cut:10*60*1e3,rate_limit:10*60*1e3,server_error:10*60*1e3,timeout:5*60*1e3,unknown:10*60*1e3},Ps="nexusmind_quarantine_v1",Ds="nexusmind_failover_log_v1",Us="nexusmind_autopilot_cfg_v1",hp="/Users/heltonfraga/.buzz/.scratch/nexusmind-failover-log.json";function Nn(){var a,t;try{const e=(t=(a=globalThis?.localStorage)==null?void 0:a.getItem)==null?void 0:t.call(a,Us);if(!e)return{...Os};const o=JSON.parse(e);return{enabled:o?.enabled!==!1,wakeOnFailover:o?.wakeOnFailover!==!1,notifyOnFailover:o?.notifyOnFailover!==!1,benchIntervalMin:Math.max(5,Math.min(240,Number(o?.benchIntervalMin||30))),pollIntervalSec:Math.max(5,Math.min(120,Number(o?.pollIntervalSec||12)))}}catch{return{...Os}}}function yp(a){var t,e;try{(e=(t=globalThis?.localStorage)==null?void 0:t.setItem)==null||e.call(t,Us,JSON.stringify(a))}catch{}}function Jt(a=Date.now()){var t,e;try{const o=(e=(t=globalThis?.localStorage)==null?void 0:t.getItem)==null?void 0:e.call(t,Ps);if(!o)return{};const n=JSON.parse(o);if(!n||typeof n!="object")return{};const r={};for(const[i,s]of Object.entries(n)){const u=Date.parse(s?.expiresAt||"");Number.isFinite(u)&&u>a&&(r[i]=s)}return r}catch{return{}}}function si(a){var t,e;try{(e=(t=globalThis?.localStorage)==null?void 0:t.setItem)==null||e.call(t,Ps,JSON.stringify(a))}catch{}}function Rs(a,t,e,o,n,r=Date.now()){const i=Ca(e,o),s=Ls[i]||Ls.unknown,u=Jt(r),l=u[a],c={model:a,group:t,reason:String(e||i).slice(0,180),errorKind:i,quarantinedAt:new Date(r).toISOString(),expiresAt:new Date(r+s).toISOString(),hitCount:(l?.hitCount||0)+1,lastAgent:n||l?.lastAgent};return u[a]=c,si(u),c}function di(a){if(!a)return si({}),{};const t=Jt();return delete t[a],si(t),t}function Do(){var a,t;try{const e=(t=(a=globalThis?.localStorage)==null?void 0:a.getItem)==null?void 0:t.call(a,Ds);if(!e)return[];const o=JSON.parse(e);return Array.isArray(o)?o:[]}catch{return[]}}async function qs(a,t){var e,o;const n=Do(),r=[t,...n].slice(0,60);try{(o=(e=globalThis?.localStorage)==null?void 0:e.setItem)==null||o.call(e,Ds,JSON.stringify(r))}catch{}const i=a?.host;if(typeof i?.writeFile=="function")try{await i.writeFile(hp,JSON.stringify({updatedAt:new Date().toISOString(),events:r},null,2))}catch{}return r}function Bs(a){var t,e,o,n,r;const i=a.vipPolicy||ua(),s=a.qualityBench||ja(),u=a.quarantines||Jt(),l=a.disabledModels||[],c=ca(a.agentName,i),p=String(a.currentModel||"").trim().toLowerCase(),m=h=>!!u[h],d=h=>{const N=s[h];return!!(N&&!N.online)};if(c){const h=Array.from(new Set([...i.vipFallbackChain||[],...i.vipModels||[]])).filter(k=>{if(!k||gt(k)||k.toLowerCase()===p)return!1;const A=At(k,a.groups);return!(qa(k,A?.id,i,l)==="blocked"||m(k)||d(k))}),N=k=>k.sort((A,z)=>{const _=s[A],F=s[z],R=(_!=null&&_.toolCallOk?50:0)+(_?.qualityScore??0);return(F!=null&&F.toolCallOk?50:0)+(F?.qualityScore??0)-R}),b=h.filter(k=>!Kt(k));if(b.length>0){N(b);const k=b[0],A=At(k,a.groups);return{ok:!0,isVip:!0,model:k,group:A?.id||"nexusmind_anthropic",score:((t=s[k])==null?void 0:t.qualityScore)??95,reason:`Failover VIP pago para ${a.agentName}: ${k} (${A?.id||"vip"}).`}}const C=(((e=a.rankingSnapshot)==null?void 0:e.models)||[]).filter(k=>{var A;const z=String(k?.model||"").trim();if(!z||z.toLowerCase()===p||gt(z)||Kt(z)||k.isDisabled||k.online===!1||m(z)||d(z))return!1;const _=k.group||((A=At(z,a.groups))==null?void 0:A.id);if(qa(z,_,i,l)==="blocked")return!1;const F=s[z];return!!(k.evalApproved===!0||k.toolCallOk===!0||F&&F.online&&F.toolCallOk===!0)}).sort((k,A)=>(A.score||0)-(k.score||0));if(C.length>0){const k=C[0];return{ok:!0,isVip:!0,model:k.model,group:k.group||((o=At(k.model,a.groups))==null?void 0:o.id)||"nexusmind_openai",score:k.score??90,reason:`Failover VIP (pago alternativo) para ${a.agentName}: ${k.model}.`}}if(h.length>0){N(h);const k=h[0],A=At(k,a.groups);return{ok:!0,isVip:!0,model:k,group:A?.id||"nexusmind_openai",score:((n=s[k])==null?void 0:n.qualityScore)??70,reason:`Failover VIP de conting\xEAncia (0 pagos dispon\xEDveis) para ${a.agentName}: ${k}.`}}return{ok:!1,isVip:!0,model:null,group:null,score:null,reason:`Nenhum modelo VIP pago saud\xE1vel dispon\xEDvel para ${a.agentName} (prote\xE7\xE3o anti-downgrade ativa).`}}const g=[],y=new Set,v=(h,N,b,C)=>{var k;const A=String(h||"").trim();if(!A||y.has(A.toLowerCase())||A.toLowerCase()===p||gt(A))return;y.add(A.toLowerCase());const z=N||((k=At(A,a.groups))==null?void 0:k.id)||"nexusmind_openai";if(qa(A,z,i,l)!=="auto"||m(A)||d(A))return;const _=s[A],F=!!(C===!0||_&&_.online&&_.toolCallOk===!0);if(_&&_.toolCallOk===!1)return;const R=F?40:0,I=_?_.qualityScore*.65+b*.35:b;g.push({model:A,group:z,score:Number((I+R).toFixed(1)),toolCallOk:_?_.toolCallOk:F?!0:null,evalApproved:F})};for(const h of((r=a.rankingSnapshot)==null?void 0:r.models)||[])h.isDisabled||h.online===!1||v(h.model,h.group,h.score,!!(h.evalApproved??h.toolCallOk));const f=g.some(h=>h.evalApproved);if(!f)for(const h of Object.values(a.groups))h!=null&&h.defaultModel&&v(h.defaultModel,h.id,65,!1);const x=f?g.filter(h=>h.evalApproved):g;x.sort((h,N)=>h.evalApproved!==N.evalApproved?h.evalApproved?-1:1:h.toolCallOk===!0!=(N.toolCallOk===!0)?h.toolCallOk===!0?-1:1:N.score-h.score);const S=x[0];return S?{ok:!0,isVip:!1,model:S.model,group:S.group,score:S.score,reason:`Failover Eval-First para ${a.agentName}: ${S.model} (${S.group}, score ${S.score}${S.evalApproved?" \xB7 Eval \u2713":""}).`}:{ok:!1,isVip:!1,model:null,group:null,score:null,reason:`Nenhum modelo 'auto' aprovado no Eval e fora de quarentena dispon\xEDvel para ${a.agentName}.`}}async function bp(a,t,e,o,n){if(!o.ok||!o.model)return o;const r=a?.decisions;if(typeof r?.decide!="function")return o;const i=(n?.models||[]).filter(s=>!s.isDisabled&&s.online!==!1&&(s.evalApproved===!0||s.toolCallOk===!0)).filter(s=>e?s.accessMode!=="blocked":s.accessMode==="auto"||!s.autoAssignBlocked).slice(0,3);if(i.length<2)return o;try{const s=await r.decide({question:`Entre estes modelos j\xE1 aprovados no Eval, qual escolher para o failover do agente ${t} (${e?"VIP/Estrat\xE9gico":"Execu\xE7\xE3o"})?`,options:i.map(c=>`${c.model} (${c.group}, evalScore=${c.score}, lat=${c.pingLatencyMs??"?"}ms)`)}),u=String(s?.choice||s?.decision||s?.option||"").toLowerCase(),l=i.find(c=>u.includes(String(c.model||"").toLowerCase()));if(l&&l.model!==o.model)return{...o,model:l.model,group:l.group,score:l.score,reason:`${o.reason} [Decision API \u2192 ${l.model}]`}}catch{}return o}async function Uo(a,t,e){var o,n,r,i,s;const u=a?.agents,l=((o=u?.snapshot)==null?void 0:o.call(u))||{},c=[...l.running||[],...l.agents||[]],p=String(e.agentKeyOrName||"").trim().toLowerCase(),m=c.find(_=>String(_?.key||"").toLowerCase()===p||String(_?.name||"").toLowerCase()===p||String(_?.name||"").toLowerCase().includes(p)),d=m?.name||e.agentKeyOrName,g=m?.key||e.agentKeyOrName,y=((n=m?.config)==null?void 0:n.model)||null,v=((r=m?.config)==null?void 0:r.provider)||((i=At(y||"",t))==null?void 0:i.id)||"nexusmind_openai",f=e.vipPolicy||ua(),x=ca(d,f),S=wo(e.errorText,e.httpStatus),h=e.errorText?Ca(e.errorText,S):"unknown",N=sr(h,e.errorText||"Failover acionado manualmente",S);if(String(v).toLowerCase()==="nexusmind_router"||String(y||"").toLowerCase().startsWith("tier/")){const _={id:`fo_${Date.now()}_${Math.random().toString(36).slice(2,7)}`,timestamp:new Date().toISOString(),agentKey:g,agentName:d,isVip:x,fromModel:y,toModel:y,toGroup:"nexusmind_router",reason:e.errorText||"Roteador local ativo",httpStatus:S,errorKind:h,errorCause:N,trigger:e.trigger,applied:!1,wokeAgent:!1,note:`${d} j\xE1 est\xE1 protegido pelo Roteador Local (nexusmind_router/${y}); failover tratado in-flight.`};return await qs(a,_),_}y&&e.errorText&&Rs(y,v,e.errorText,e.httpStatus,d);let b=Bs({agentName:d,currentModel:y,rankingSnapshot:e.rankingSnapshot,vipPolicy:f,qualityBench:e.qualityBench,disabledModels:e.disabledModels,groups:t});b=await bp(a,d,x,b,e.rankingSnapshot);let C=!1,k=!1,A=b.reason;if(b.ok&&b.model&&m&&typeof u?.save=="function")try{const _={...m.config&&typeof m.config=="object"?m.config:{},model:b.model,provider:b.group||"nexusmind_openai"};if(await u.save(m.key,{config:_}),C=!0,e.wakeAfter&&typeof u?.wake=="function")try{await u.wake(m.key),k=!0}catch{}if(e.notify&&typeof((s=a?.notifications)==null?void 0:s.send)=="function")try{a.notifications.send({title:x?`Failover VIP \xB7 ${d}`:`Failover Autom\xE1tico \xB7 ${d}`,body:`${y||"anterior"} \u2192 ${b.model} (${h})`})}catch{}}catch(_){A=`Falha ao salvar agente: ${_?.message||_}`}else m||(A=`Agente '${e.agentKeyOrName}' n\xE3o encontrado no Buzz.`);const z={id:`fo_${Date.now()}_${Math.random().toString(36).slice(2,7)}`,timestamp:new Date().toISOString(),agentKey:g,agentName:d,isVip:x,fromModel:y,toModel:b.model,toGroup:b.group,reason:e.errorText||"Failover acionado manualmente",httpStatus:S,errorKind:h,errorCause:N,trigger:e.trigger,applied:C,wokeAgent:k,note:A};await qs(a,z);try{const _=globalThis;typeof _?.dispatchEvent=="function"&&typeof _?.CustomEvent=="function"&&_.dispatchEvent(new _.CustomEvent("nexusmind.failover.completed",{detail:z}))}catch{}return z}function js(a){var t,e,o,n,r;const i=[],s=(e=(t=a?.relay)==null?void 0:t.snapshot)==null?void 0:e.call(t),u=(o=s?.session)==null?void 0:o.agentActivity;if(!u||typeof u!="object")return i;const l=((r=(n=a?.agents)==null?void 0:n.snapshot)==null?void 0:r.call(n))||{},c=[...l.running||[],...l.agents||[]],p=new Map;for(const d of c)d!=null&&d.pubkey&&p.set(String(d.pubkey).toLowerCase(),d),d!=null&&d.key&&p.set(String(d.key).toLowerCase(),d);const m=u instanceof Map?Array.from(u.entries()):Object.entries(u);for(const[d,g]of m){const y=Array.isArray(g)?g:g&&typeof g=="object"?[g]:[];for(const v of y){const f=String(v?.error||v?.statusText||v?.message||"");if(!(v?.status==="error"||/ran into this error|weekly limit|malformed_function_call|stream ended|resource not found \(404\)|http 429|50[234]/i.test(f))||!f)continue;const x=Ca(f);if(x==="ok"||x==="unknown")continue;const S=String(v?.agentPubkey||v?.pubkey||d||"").toLowerCase(),h=p.get(S),N=h?.key||d,b=h?.name||v?.agentName||d,C=String(v?.turnId||v?.id||v?.updatedAt||""),k=`${N}:${x}:${C||f.slice(0,48)}`;i.push({agentKey:N,agentName:b,errorText:f.slice(0,220),errorKind:x,signature:k})}}return i}function Ks(a={}){const t=String(a.monitorHealth||"").trim().toLowerCase(),e=a.routerHealth,o=a.profileStatus,n=a.dashboardStatus,r=Number(a.modelsCount||0);return t==="critical"||t==="down"||t==="outage"?{state:"down",label:"Fora do ar",tone:"danger",title:"Monitor de canais em estado cr\xEDtico"}:e&&e.ok===!1&&o!=="live"&&n!=="live"?{state:"down",label:"Fora do ar",tone:"danger",title:"Roteador local indispon\xEDvel"}:o==="error"&&n==="error"||a.hasError&&o!=="live"&&n!=="live"&&r===0?{state:"down",label:"Fora do ar",tone:"danger",title:"Gateway sem resposta"}:t==="warning"||t==="degraded"||e&&typeof e.openCircuits=="number"&&e.openCircuits>0||o==="stale"||n==="stale"||o==="error"||n==="error"||a.hasError?{state:"degraded",label:"Inst\xE1vel",tone:"warn",title:"Alguns canais ou dados est\xE3o degradados"}:t==="healthy"||t==="ok"||e?.ok===!0||o==="live"||n==="live"||r>0?{state:"ok",label:"Gateway no ar",tone:"ok",title:"Gateway operacional"}:{state:"checking",label:"Verificando",tone:"neutral",title:"Consultando estado do gateway"}}function Ws(a,t){const e=a.createElement;return e("span",{className:"nm-health-pill","data-health":t.state,"data-tone":t.tone,title:t.title||t.label},e("i",{className:"nm-led","data-tone":t.tone,"aria-hidden":"true"}),e("span",null,t.label))}function Gs(a,t){var e,o;const n=a.createElement,r=(e=t.hostUI)==null?void 0:e.PanelHeader,i=(o=t.hostUI)==null?void 0:o.Tabs,s=t.tabVariant??"segmented",u=typeof i=="function"&&t.tabsStyle!=="v3",l=t.tabs.map(g=>({value:g.id,label:g.count!==void 0&&g.count!==null&&g.count!==""?`${g.label} (${g.count})`:g.label,disabled:g.disabled})),c=u?n(i,{value:t.activeTab,items:l,label:t.navLabel??t.title,onValueChange:t.onTabChange,variant:s}):n("nav",{className:"nm-tabs",role:"tablist","aria-label":t.navLabel??t.title,"data-variant":s},t.tabs.map(g=>{const y=t.activeTab===g.id,v=g.count!==void 0&&g.count!==null&&g.count!=="";return n("button",{key:g.id,type:"button",role:"tab","aria-selected":y?"true":"false",className:"nm-tab","data-active":y?"true":"false",disabled:!!g.disabled,onClick:()=>t.onTabChange(g.id)},g.label,v?n("span",{className:"nm-tab-count nm-num"},String(g.count)):null)})),p=n("span",{className:"nm-brand"},t.icon?n("span",{className:"nm-brand-mark","aria-hidden":"true"},t.icon):null,n("span",{className:"nm-shell-title"},t.title),t.statusBadge??null),m=typeof r=="function"?n(r,{title:p,actions:t.actions,variant:t.headerVariant??"default"}):n("header",{className:"nm-shell-header nm-top","data-shell-mode":"fallback"},n("div",{className:"nm-brand"},t.icon?n("span",{className:"nm-brand-mark","aria-hidden":"true"},t.icon):null,n("h1",{className:"nm-shell-title"},t.title),t.statusBadge??null),t.actions?n("div",{className:"nm-shell-actions"},t.actions):null),d=u?n("div",{className:"nm-shell-nav-wrap"},c):c;return n("div",{className:"nm-shell","data-host-ui-header":typeof r=="function"?"true":"false","data-host-ui-tabs":u?"true":"false"},m,d,t.banner??null,n("div",{className:"nm-shell-body"},t.children))}const xp="https://nexusmind.digital",Cn=`${xp}/redeem`,Vs="overview";function ui(a){const t=Number.isFinite(a)?a:0;return new Intl.NumberFormat("pt-BR",{style:"currency",currency:"USD",minimumFractionDigits:2,maximumFractionDigits:2}).format(t).replace(/\u00a0/g," ")}function Hs(a={}){const t=Number(a.activeModelsCount||0),e=Number(a.agentsCount||0);return[{id:"overview",label:"Vis\xE3o geral"},{id:"usage",label:"Uso"},{id:"models",label:"Modelos",count:t>0?t:void 0},{id:"routing",label:"Roteamento"},{id:"quality",label:"Qualidade"},{id:"agents",label:"Agentes",count:e>0?e:void 0},...a.devShowcaseEnabled?[{id:"showcase",label:"Vitrine (dev)"}]:[]]}function Js(a,t){const e=a.createElement;return e("div",{className:"nm-status-border","data-status":t.status,"data-pulse":t.pulse?"true":"false",role:t.ariaLabel?"region":void 0,"aria-label":t.ariaLabel,style:t.padding?{padding:t.padding}:void 0},t.children)}function eo(a,t){const e=a.createElement,o=t.kind??"custom",n=t.tone??"neutral";return e("span",{className:"nm-metric-chip","data-kind":o,"data-tone":n,title:t.title??`${t.label}: ${t.value}`},e("span",{className:"nm-metric-chip-label"},t.label),e("span",{className:"nm-metric-chip-val"},t.value))}function ci(a="accent"){switch(a){case"ok":return"var(--nm-ok)";case"warn":return"var(--nm-warn)";case"danger":return"var(--nm-danger)";case"info":return"var(--nm-info)";default:return"var(--nm-primary)"}}function Xs(a,t){const e=a.createElement,o=Math.max(40,t.width??112),n=Math.max(16,t.height??28),r=2,i=(t.values||[]).filter(f=>typeof f=="number"&&Number.isFinite(f)),s=ci(t.tone);if(i.length===0)return e("svg",{className:"nm-sparkline",viewBox:`0 0 ${o} ${n}`,width:o,height:n,role:"img","aria-label":t.ariaLabel??"Sem dados"},e("line",{x1:r,y1:n/2,x2:o-r,y2:n/2,stroke:"var(--nm-border-strong)",strokeWidth:1.25,strokeDasharray:"3 3"}));const u=Math.min(...i),l=Math.max(...i)-u||1,c=o-r*2,p=n-r*2,m=i.map((f,x)=>{const S=i.length===1?o/2:r+x/(i.length-1)*c,h=r+(1-(f-u)/l)*p;return[Number(S.toFixed(2)),Number(h.toFixed(2))]}),d=m.map(([f,x],S)=>`${S===0?"M":"L"}${f} ${x}`).join(" "),g=m[m.length-1],y=m[0],v=m.length>1?`${d} L${g[0]} ${n-r} L${y[0]} ${n-r} Z`:"";return e("svg",{className:"nm-sparkline",viewBox:`0 0 ${o} ${n}`,width:o,height:n,role:"img","aria-label":t.ariaLabel??"Tend\xEAncia"},v&&e("path",{d:v,fill:s,fillOpacity:.14}),m.length>1&&e("path",{d,fill:"none",stroke:s,strokeWidth:1.75,strokeLinecap:"round",strokeLinejoin:"round"}),e("circle",{cx:g[0],cy:g[1],r:2.3,fill:s}))}let kp=0;function Zs(a,t){const e=a.createElement,o=Math.max(120,t.width??360),n=Math.max(64,t.height??110),r=6,i=8,s=(t.points||[]).filter(b=>b&&typeof b.value=="number"&&Number.isFinite(b.value)),u=ci(t.tone),l=t.formatValue??(b=>String(b));if(s.length===0)return e("div",{className:"nm-area-chart","data-empty":"true"},e("div",{className:"nm-kpi-sub"},"Sem pontos para exibir."));const c=s.map(b=>b.value),p=Math.min(...c),m=Math.max(...c),d=m-p||1,g=o-r*2,y=n-i*2,v=s.map((b,C)=>{const k=s.length===1?o/2:r+C/(s.length-1)*g,A=i+(1-(b.value-p)/d)*y;return[Number(k.toFixed(2)),Number(A.toFixed(2)),b]}),f=v.map(([b,C],k)=>`${k===0?"M":"L"}${b} ${C}`).join(" "),x=v[0],S=v[v.length-1],h=v.length>1?`${f} L${S[0]} ${n-i} L${x[0]} ${n-i} Z`:"",N=`nm-area-grad-${++kp}`;return e("div",{className:"nm-area-chart"},e("svg",{className:"nm-area-chart-svg",viewBox:`0 0 ${o} ${n}`,role:"img","aria-label":t.ariaLabel??"Gr\xE1fico de \xE1rea"},e("defs",null,e("linearGradient",{id:N,x1:"0",y1:"0",x2:"0",y2:"1"},e("stop",{offset:"0%",style:{stopColor:u,stopOpacity:.24}}),e("stop",{offset:"100%",style:{stopColor:u,stopOpacity:0}}))),[0,.5,1].map((b,C)=>e("line",{key:C,x1:r,y1:Number((i+b*y).toFixed(2)),x2:o-r,y2:Number((i+b*y).toFixed(2)),stroke:"var(--nm-border)",style:{strokeWidth:1}})),h&&e("path",{d:h,fill:`url(#${N})`}),v.length>1&&e("path",{d:f,fill:"none",stroke:u,style:{strokeWidth:2,strokeLinecap:"round",strokeLinejoin:"round"}}),v.map(([b,C,k],A)=>e("circle",{key:`${k.label}-${A}`,cx:b,cy:C,r:A===v.length-1?3.5:2,fill:A===v.length-1?"var(--nm-card-bg, var(--bg-panel, Canvas))":u,stroke:A===v.length-1?u:void 0,style:A===v.length-1?{strokeWidth:2}:void 0}))),e("div",{className:"nm-area-chart-axis"},e("span",null,s[0].label),e("span",null,`m\xEDn ${l(p)} \xB7 m\xE1x ${l(m)}`),e("span",null,s[s.length-1].label)))}function Mn(a,t){const e=a.createElement,o=t.items||[];if(o.length===0)return e("div",{className:"nm-bar-list","data-empty":"true"},e("div",{className:"nm-kpi-sub"},"Sem itens para listar."));const n=Math.max(t.maxValue??0,...o.map(r=>Number.isFinite(r.value)?r.value:0),1);return e("div",{className:"nm-bar-list",role:"list","aria-label":t.ariaLabel??"Lista de barras"},o.map((r,i)=>{const s=Math.max(0,Math.min(100,Math.max(0,r.value)/n*100)),u=ci(r.tone);return e("div",{key:r.id??`${r.label}-${i}`,className:"nm-bar-list-item",role:"listitem"},e("div",{className:"nm-bar-list-head"},e("span",{className:"nm-bar-list-label",style:r.leading?{display:"inline-flex",alignItems:"center",gap:"6px",minWidth:0}:void 0},r.leading||null,e("span",{style:{overflow:"hidden",textOverflow:"ellipsis"}},r.label)),e("span",{className:"nm-bar-list-val",style:r.secondaryLabel?{display:"inline-flex",alignItems:"baseline",gap:"8px",flexWrap:"wrap",justifyContent:"flex-end"}:void 0},e("span",null,r.valueLabel??String(r.value)),r.secondaryLabel?e("span",{className:"nm-bar-list-secondary","data-bar-secondary":"true",style:{fontSize:"11px",fontWeight:400,color:"var(--nm-muted)"}},r.secondaryLabel):null)),e("svg",{viewBox:"0 0 100 6",width:"100%",height:6,preserveAspectRatio:"none","aria-hidden":"true"},e("rect",{x:0,y:0,width:100,height:6,rx:3,fill:"var(--nm-surface)"}),e("rect",{x:0,y:0,width:Number(s.toFixed(2)),height:6,rx:3,fill:u})))}))}let pi=0;function to(a){pi+=1;const t=String(a||"").replace(/[^a-zA-Z0-9_-]/g,"");return t?`nm-trend-grad-${t}-${pi}`:`nm-trend-grad-${pi}`}function wp(a){return a==="ok"?"var(--nm-ok)":a==="warn"?"var(--nm-warn)":a==="danger"?"var(--nm-danger)":a==="info"?"var(--nm-info)":"var(--ov-accent, var(--affordance-accent-prominent, var(--nm-primary, AccentColor)))"}function mi(a){const t=a.createElement;return function(e){var o,n;const r=typeof a.useId=="function"?a.useId():"",i=typeof a.useMemo=="function"?a.useMemo(()=>to(r),[]):to(r),[s,u]=a.useState(null),l=(e.points||[]).filter(q=>q&&typeof q.value=="number"&&Number.isFinite(q.value));if(l.length===0)return t("div",{className:"ov-chart-empty",...e.wrapperAttr||{}},e.emptyLabel||"Sem s\xE9rie temporal dispon\xEDvel para o per\xEDodo.");const c=Math.max(160,e.width??680),p=Math.max(80,e.height??160),m=6,d=6,g=18,y=18,v=c-m-d,f=p-g-y,x=e.accentColor||wp(e.tone),S=e.panelBgColor||"var(--ov-bg-panel, var(--nm-card-bg, var(--bg-panel, Canvas)))",h=e.gridColor||"var(--ov-border, var(--nm-border, var(--border-primary)))",N=e.mutedColor||"var(--ov-fg-ter, var(--nm-muted, var(--text-tertiary)))",b=e.borderStrongColor||"var(--ov-border-strong, var(--nm-border-strong, var(--border-prominent)))",C=e.surfaceInsetColor||"var(--ov-surface-inset, var(--nm-surface-inset, var(--surface-inset, Canvas)))",k=l.map(q=>q.value),A=typeof e.avgValue=="number"&&Number.isFinite(e.avgValue)&&e.avgValue>0?e.avgValue:null,z=Math.max(...k,A??0,.01),_=l.map((q,oe)=>{const H=l.length===1?m+v/2:m+oe/(l.length-1)*v,ne=g+f-q.value/z*f;return{x:H,y:ne,pt:q}}),F=_[_.length-1],R=!!(F!=null&&F.pt.isPartialToday&&_.length>=2),I=R?_.slice(0,-1):_,T=R?_[_.length-2]:null,E=R?F:null,w=I.map((q,oe)=>`${oe===0?"M":"L"}${q.x.toFixed(1)},${q.y.toFixed(1)}`).join(" "),B=I.length>0?I:_,L=(g+f).toFixed(1),X=B.length>=2?`${B.map((q,oe)=>`${oe===0?"M":"L"}${q.x.toFixed(1)},${q.y.toFixed(1)}`).join(" ")} L${B[B.length-1].x.toFixed(1)},${L} L${B[0].x.toFixed(1)},${L} Z`:"",M=A!==null?g+f-A/z*f:null,P=s!==null&&s>=0&&s<_.length?s:null,V=P!==null?_[P]:null,ae=_.length-1,D=P!==null?P:ae,K=_[D],te="var(--ov-fg, var(--nm-fg, var(--text-primary)))",ge=q=>oe=>{const H=oe?.key;H==="ArrowLeft"?(typeof oe?.preventDefault=="function"&&oe.preventDefault(),u(Math.max(0,q-1))):H==="ArrowRight"?(typeof oe?.preventDefault=="function"&&oe.preventDefault(),u(Math.min(_.length-1,q+1))):H==="Home"?(typeof oe?.preventDefault=="function"&&oe.preventDefault(),u(0)):H==="End"?(typeof oe?.preventDefault=="function"&&oe.preventDefault(),u(_.length-1)):H==="Escape"&&(typeof oe?.preventDefault=="function"&&oe.preventDefault(),u(null))},de=((o=l[0])==null?void 0:o.label)||"",U=l.length>=3&&((n=l[Math.floor(l.length/2)])==null?void 0:n.label)||"",ie=F!=null&&F.pt.isPartialToday?"hoje, parcial":F?.pt.label||"",pe=l.length>1?v/(l.length-1):v;return t("div",{className:"ov-chart-wrap","data-active-index":P!==null?String(P):"",style:{position:"relative",display:"flex",flexDirection:"column",gap:e.fixedReadout?"10px":"0px",width:"100%",minWidth:0},onMouseLeave:()=>u(null),...e.wrapperAttr||{}},e.fixedReadout&&K&&t("div",{className:"nm-trend-sync-readout","data-sync-readout":"true","data-readout-mode":P!==null?"hover":"default","data-readout-index":String(D),role:"status","aria-live":"polite",style:{display:"flex",flexWrap:"wrap",alignItems:"center",justifyContent:"space-between",gap:"10px",minHeight:"38px",boxSizing:"border-box",padding:"8px 12px",borderRadius:"10px",background:C,border:`1px solid ${b}`,fontSize:"12px",lineHeight:"1.25",fontVariantNumeric:"tabular-nums"}},t("span",{"data-sync-readout-date":"true",style:{fontWeight:600,color:te,minWidth:"136px",whiteSpace:"nowrap",fontVariantNumeric:"tabular-nums"}},K.pt.tooltipTitle||(K.pt.isPartialToday?`${K.pt.label} (hoje, parcial)`:K.pt.label)),t("div",{style:{display:"flex",flexWrap:"wrap",alignItems:"center",gap:"14px"}},t("span",{"data-sync-metric":e.readoutMetricId||"value",style:{display:"inline-flex",alignItems:"center",gap:"6px",color:te,whiteSpace:"nowrap"}},t("span",{"aria-hidden":"true",style:{width:"8px",height:"8px",borderRadius:"999px",background:x,display:"inline-block",flexShrink:0}}),e.readoutMetricLabel?t("span",{style:{color:N}},e.readoutMetricLabel):null,t("strong",{"data-sync-metric-value":e.readoutMetricId||"value",style:{display:"inline-block",minWidth:"60px",textAlign:"right",fontWeight:600,fontVariantNumeric:"tabular-nums"}},K.pt.tooltipValue||String(K.pt.value))))),!e.fixedReadout&&V&&t("div",{className:"ov-chart-tooltip","data-chart-tooltip":"true",style:{position:"absolute",top:"6px",right:"8px",background:C,border:`1px solid ${b}`,borderRadius:"10px",padding:"6px 10px",fontSize:"12px",pointerEvents:"none",zIndex:2,fontVariantNumeric:"tabular-nums"}},t("div",{style:{fontWeight:600}},V.pt.tooltipTitle||(V.pt.isPartialToday?`${V.pt.label} (hoje, parcial)`:V.pt.label)),V.pt.tooltipValue&&t("div",null,V.pt.tooltipValue),V.pt.tooltipSub&&t("div",{style:{color:N,fontSize:"11px"}},V.pt.tooltipSub)),t("svg",{className:"ov-chart-svg",style:{width:"100%",height:"auto",display:"block",overflow:"visible"},viewBox:`0 0 ${c} ${p}`,role:"img","aria-label":e.ariaLabel||"Gr\xE1fico de tend\xEAncia"},t("defs",null,t("linearGradient",{id:i,x1:"0",y1:"0",x2:"0",y2:"1"},t("stop",{offset:"0%",stopOpacity:.22,style:{stopColor:x,stopOpacity:.22}}),t("stop",{offset:"100%",stopOpacity:0,style:{stopColor:x,stopOpacity:0}}))),t("line",{x1:m,y1:g+f,x2:c-d,y2:g+f,stroke:h,style:{strokeWidth:1}}),X&&t("path",{d:X,fill:`url(#${i})`}),M!==null&&t("g",{"data-avg-line":"true"},t("line",{x1:m,y1:M.toFixed(1),x2:c-d,y2:M.toFixed(1),stroke:N,style:{strokeWidth:1,strokeDasharray:"4 4",opacity:.75}}),e.avgLabel&&t("text",{x:(c-d-6).toFixed(1),y:Math.max(12,M-5).toFixed(1),textAnchor:"end",style:{textAnchor:"end",fontSize:"10.5px",fill:N}},e.avgLabel)),w&&t("path",{d:w,fill:"none",stroke:x,style:{strokeWidth:2,strokeLinecap:"round",strokeLinejoin:"round"}}),T&&E&&t("g",{"data-partial-today-segment":"true"},t("line",{x1:T.x.toFixed(1),y1:T.y.toFixed(1),x2:E.x.toFixed(1),y2:E.y.toFixed(1),stroke:x,style:{strokeWidth:2,strokeDasharray:"4 4",strokeLinecap:"round"}}),t("circle",{cx:E.x.toFixed(1),cy:E.y.toFixed(1),r:"4",fill:S,stroke:x,style:{strokeWidth:2}})),!R&&F&&t("circle",{cx:F.x.toFixed(1),cy:F.y.toFixed(1),r:"4",fill:S,stroke:x,style:{strokeWidth:2}}),V&&t("g",null,t("line",{x1:V.x.toFixed(1),y1:g,x2:V.x.toFixed(1),y2:g+f,stroke:b,style:{strokeWidth:1,strokeDasharray:"2 2"}}),t("circle",{cx:V.x.toFixed(1),cy:V.y.toFixed(1),r:"4.5",fill:x,stroke:S,style:{strokeWidth:2}})),_.map((q,oe)=>t("rect",{key:q.pt.id||`${q.pt.label}-${oe}`,"data-area-hit-index":String(oe),x:Math.max(0,q.x-pe/2).toFixed(1),y:0,width:Math.max(10,pe).toFixed(1),height:p,fill:"transparent",style:{cursor:"crosshair"},onMouseEnter:()=>u(oe),onFocus:()=>u(oe),onKeyDown:ge(oe),tabIndex:0,"aria-label":q.pt.tooltipValue?`${q.pt.tooltipTitle||q.pt.label}: ${q.pt.tooltipValue}`:q.pt.label}))),t("div",{className:"ov-chart-axis",style:{display:"flex",alignItems:"center",justifyContent:"space-between",fontSize:"11px",color:N,marginTop:"4px",fontVariantNumeric:"tabular-nums"}},t("span",null,de),U?t("span",null,U):null,t("span",{style:F!=null&&F.pt.isPartialToday?{color:"var(--ov-fg-sec, var(--nm-fg, inherit))",fontWeight:500}:void 0},ie)))}}function Qs(a){if(a.accentColor)return a.accentColor;switch(a.tone){case"ok":return"var(--nm-ok)";case"warn":return"var(--nm-warn)";case"danger":return"var(--nm-danger)";case"info":return"var(--nm-info)";default:return"var(--ov-accent, var(--affordance-accent-prominent, var(--nm-primary, AccentColor)))"}}function _p(a){return a==="ok"?"var(--nm-ok)":a==="warn"?"var(--nm-warn)":"var(--ov-fg-ter, var(--nm-muted, var(--text-tertiary)))"}function Ys(a){const t=a.createElement;return function(e){var o,n;const r=typeof a.useId=="function"?a.useId():"",i=(e.series||[]).filter(Boolean),s=(e.points||[]).filter(Boolean),u=typeof a.useMemo=="function"?a.useMemo(()=>{const M={};for(const P of i)M[P.id]=to(`${r}-${P.id}`);return M},[i.map(M=>M.id).join("|")]):(()=>{const M={};for(const P of i)M[P.id]=to(`${r}-${P.id}`);return M})(),[l,c]=a.useState(null),p=e.activeIndex!==void 0?e.activeIndex:l,m=M=>{e.onActiveIndexChange&&e.onActiveIndexChange(M),e.activeIndex===void 0&&c(M)};if(i.length===0||s.length===0)return t("div",{className:"ov-chart-empty","data-trend-multiples":"true","data-series-count":String(i.length),...e.wrapperAttr||{}},e.emptyLabel||"Sem s\xE9rie temporal dispon\xEDvel para o per\xEDodo.");const d=Math.max(160,e.width??680),g=Math.max(56,e.rowHeight??74),y=6,v=6,f=10,x=10,S=d-y-v,h=g-f-x,N="var(--ov-bg-panel, var(--nm-card-bg, var(--bg-panel, Canvas)))",b="var(--ov-border, var(--nm-border, var(--border-primary)))",C="var(--ov-fg-ter, var(--nm-muted, var(--text-tertiary)))",k="var(--ov-fg, var(--nm-fg, var(--text-primary)))",A="var(--ov-border-strong, var(--nm-border-strong, var(--border-prominent)))",z="var(--ov-surface-inset, var(--nm-surface-inset, var(--surface-inset, Canvas)))",_=p!==null&&p>=0&&p<s.length?p:null,F=s.length-1,R=_!==null?_:F,I=s[R],T=M=>P=>{const V=P?.key;V==="ArrowLeft"?(typeof P?.preventDefault=="function"&&P.preventDefault(),m(Math.max(0,M-1))):V==="ArrowRight"?(typeof P?.preventDefault=="function"&&P.preventDefault(),m(Math.min(s.length-1,M+1))):V==="Home"?(typeof P?.preventDefault=="function"&&P.preventDefault(),m(0)):V==="End"?(typeof P?.preventDefault=="function"&&P.preventDefault(),m(s.length-1)):V==="Escape"&&(typeof P?.preventDefault=="function"&&P.preventDefault(),m(null))},E=((o=s[0])==null?void 0:o.label)||"",w=s.length>=3&&((n=s[Math.floor(s.length/2)])==null?void 0:n.label)||"",B=s[s.length-1],L=B!=null&&B.isPartialToday?"hoje, parcial":B?.label||"",X=s.length>1?S/(s.length-1):S;return t("div",{className:"nm-trend-multiples","data-trend-multiples":"true","data-series-count":String(i.length),"data-active-index":_!==null?String(_):"",role:"group","aria-label":e.ariaLabel||"Tend\xEAncia em pequenos m\xFAltiplos sincronizados",style:{display:"flex",flexDirection:"column",gap:"10px",width:"100%",minWidth:0},onMouseLeave:()=>m(null),...e.wrapperAttr||{}},t("div",{className:"nm-trend-sync-readout","data-sync-readout":"true","data-readout-mode":_!==null?"hover":"default","data-readout-index":String(R),role:"status","aria-live":"polite",style:{display:"flex",flexWrap:"wrap",alignItems:"center",justifyContent:"space-between",gap:"10px",minHeight:"38px",boxSizing:"border-box",padding:"8px 12px",borderRadius:"10px",background:z,border:`1px solid ${A}`,fontSize:"12px",lineHeight:"1.25",fontVariantNumeric:"tabular-nums"}},t("span",{"data-sync-readout-date":"true",style:{fontWeight:600,color:k,minWidth:"136px",whiteSpace:"nowrap",fontVariantNumeric:"tabular-nums"}},I.tooltipTitle||(I.isPartialToday?`${I.label} (hoje, parcial)`:I.label)),t("div",{style:{display:"flex",flexWrap:"wrap",alignItems:"center",gap:"14px"}},i.map(M=>{var P,V;const ae=Number(((P=I.values)==null?void 0:P[M.id])??0),D=((V=I.formattedValues)==null?void 0:V[M.id])??M.formatValue(Number.isFinite(ae)?ae:0),K=Qs(M);return t("span",{key:M.id,"data-sync-metric":M.id,style:{display:"inline-flex",alignItems:"center",gap:"6px",color:k,whiteSpace:"nowrap"}},t("span",{"aria-hidden":"true",style:{width:"8px",height:"8px",borderRadius:"999px",background:K,display:"inline-block",flexShrink:0}}),t("span",{style:{color:C}},M.label),t("strong",{"data-sync-metric-value":M.id,style:{display:"inline-block",minWidth:"60px",textAlign:"right",fontWeight:600,fontVariantNumeric:"tabular-nums"}},D))}))),i.map((M,P)=>{const V=Qs(M),ae=u[M.id]||to(M.id),D=s.map(ue=>{var he;const Ie=Number(((he=ue.values)==null?void 0:he[M.id])??0);return Number.isFinite(Ie)?Math.max(0,Ie):0}),K=Math.max(...D,.01),te=s.map((ue,he)=>{const Ie=s.length===1?y+S/2:y+he/(s.length-1)*S,je=f+h-D[he]/K*h;return{x:Ie,y:je,value:D[he],pt:ue}}),ge=te[te.length-1],de=!!(ge!=null&&ge.pt.isPartialToday&&te.length>=2),U=de?te.slice(0,-1):te,ie=de?te[te.length-2]:null,pe=de?ge:null,q=U.map((ue,he)=>`${he===0?"M":"L"}${ue.x.toFixed(1)},${ue.y.toFixed(1)}`).join(" "),oe=U.length>0?U:te,H=(f+h).toFixed(1),ne=oe.length>=2?`${oe.map((ue,he)=>`${he===0?"M":"L"}${ue.x.toFixed(1)},${ue.y.toFixed(1)}`).join(" ")} L${oe[oe.length-1].x.toFixed(1)},${H} L${oe[0].x.toFixed(1)},${H} Z`:"",me=p!==null&&te[p]?te[p]:null;return t("div",{key:M.id,className:"nm-trend-multiple-row","data-multiple-series":M.id,style:{display:"flex",flexDirection:"column",gap:"4px",paddingTop:P>0?"8px":"0px",borderTop:P>0?`1px solid ${b}`:"none",minWidth:0}},t("div",{className:"nm-trend-multiple-head",style:{display:"flex",alignItems:"baseline",justifyContent:"space-between",flexWrap:"wrap",gap:"8px",fontVariantNumeric:"tabular-nums"}},t("div",{style:{display:"inline-flex",alignItems:"center",gap:"7px"}},t("span",{"aria-hidden":"true",style:{width:"8px",height:"8px",borderRadius:"999px",background:V,display:"inline-block"}}),t("span",{style:{fontSize:"12.5px",fontWeight:600,color:k}},M.label)),t("div",{style:{display:"inline-flex",alignItems:"baseline",gap:"10px"}},t("span",{"data-multiple-total":M.id,style:{fontSize:"14px",fontWeight:600,color:k}},M.totalLabel),M.deltaLabel&&t("span",{"data-multiple-delta":M.id,style:{fontSize:"11.5px",fontWeight:500,color:_p(M.deltaTone)}},M.deltaLabel))),t("svg",{className:"nm-trend-multiple-svg",style:{width:"100%",height:"auto",display:"block",overflow:"visible"},viewBox:`0 0 ${d} ${g}`,role:"img","aria-label":`${M.label}: ${M.totalLabel}`},t("defs",null,t("linearGradient",{id:ae,x1:"0",y1:"0",x2:"0",y2:"1"},t("stop",{offset:"0%",stopOpacity:.22,style:{stopColor:V,stopOpacity:.22}}),t("stop",{offset:"100%",stopOpacity:0,style:{stopColor:V,stopOpacity:0}}))),t("line",{x1:y,y1:f+h,x2:d-v,y2:f+h,stroke:b,style:{strokeWidth:1}}),ne&&t("path",{d:ne,fill:`url(#${ae})`}),q&&t("path",{d:q,fill:"none",stroke:V,style:{strokeWidth:2,strokeLinecap:"round",strokeLinejoin:"round"}}),ie&&pe&&t("g",{"data-partial-today-segment":"true"},t("line",{x1:ie.x.toFixed(1),y1:ie.y.toFixed(1),x2:pe.x.toFixed(1),y2:pe.y.toFixed(1),stroke:V,style:{strokeWidth:2,strokeDasharray:"4 4",strokeLinecap:"round"}}),t("circle",{cx:pe.x.toFixed(1),cy:pe.y.toFixed(1),r:"3.5",fill:N,stroke:V,style:{strokeWidth:2}})),!de&&ge&&t("circle",{cx:ge.x.toFixed(1),cy:ge.y.toFixed(1),r:"3.5",fill:N,stroke:V,style:{strokeWidth:2}}),me&&t("g",{"data-sync-cursor":"true"},t("line",{x1:me.x.toFixed(1),y1:f,x2:me.x.toFixed(1),y2:f+h,stroke:A,style:{strokeWidth:1,strokeDasharray:"2 2"}}),t("circle",{cx:me.x.toFixed(1),cy:me.y.toFixed(1),r:"4",fill:V,stroke:N,style:{strokeWidth:2}})),te.map((ue,he)=>{var Ie;return t("rect",{key:`${M.id}-${ue.pt.id}-${he}`,"data-multiple-hit-index":String(he),x:Math.max(0,ue.x-X/2).toFixed(1),y:0,width:Math.max(10,X).toFixed(1),height:g,fill:"transparent",style:{cursor:"crosshair"},onMouseEnter:()=>m(he),onFocus:()=>m(he),onKeyDown:T(he),tabIndex:P===0?0:-1,"aria-label":`${M.label} em ${ue.pt.tooltipTitle||ue.pt.label}: ${((Ie=ue.pt.formattedValues)==null?void 0:Ie[M.id])??M.formatValue(ue.value)}`})})))}),t("div",{className:"ov-chart-axis","data-shared-time-axis":"true",style:{display:"flex",alignItems:"center",justifyContent:"space-between",fontSize:"11px",color:C,marginTop:"2px",fontVariantNumeric:"tabular-nums"}},t("span",null,E),w?t("span",null,w):null,t("span",{style:B!=null&&B.isPartialToday?{color:"var(--ov-fg-sec, var(--nm-fg, inherit))",fontWeight:500}:void 0},L)))}}function An(a,t){const e=a.createElement,o=t.status?"ui-card nm-kpi-tile nm-status-border":"ui-card nm-kpi-tile";return e("div",{className:o,"data-status":t.status},e("div",{className:"nm-kpi-head"},e("span",{className:"nm-kpi-label"},t.label),t.delta&&e("span",{className:"nm-kpi-delta","data-tone":t.deltaTone??"neutral"},t.delta)),e("div",{className:"nm-kpi-val-row"},e("div",{className:"nm-kpi-val"},t.value),t.sparkline?Xs(a,t.sparkline):null),t.subtitle?e("div",{className:"nm-kpi-sub"},t.subtitle):null,t.dataAge?ei(a,{...t.dataAge,hostUI:t.hostUI}):null)}function Et(a,t){var e;const o=a.createElement,n=(e=t.hostUI)==null?void 0:e.EmptyState;if(typeof n=="function")return o(n,{icon:t.icon,title:t.title,description:t.description,action:t.action,level:t.level??3});const r=t.level===4?"h4":"h3";return o("div",{className:"nm-empty-state",role:"status"},t.icon?o("div",{className:"nm-empty-icon","aria-hidden":"true"},t.icon):null,o(r,{className:"nm-empty-title"},t.title),t.description?o("p",{className:"nm-empty-desc"},t.description):null,t.action?o("div",null,t.action):null)}function ya(a,t={}){const e=a.createElement,o=Math.max(1,Math.floor(t.count??1)),n=t.width??"100%",r=t.height??14,i=t.radius??8,s=u=>e("span",{key:u,className:"nm-skeleton","aria-hidden":"true",style:{width:typeof n=="number"?`${n}px`:n,height:typeof r=="number"?`${r}px`:r,borderRadius:typeof i=="number"?`${i}px`:i}});return o===1?e("span",{className:"nm-skeleton",role:"status","aria-label":t.ariaLabel??"Carregando",style:{width:typeof n=="number"?`${n}px`:n,height:typeof r=="number"?`${r}px`:r,borderRadius:typeof i=="number"?`${i}px`:i}}):e("div",{role:"status","aria-label":t.ariaLabel??"Carregando",style:{display:"flex",flexDirection:"column",gap:`${t.gap??8}px`,width:"100%"}},Array.from({length:o},(u,l)=>s(l)))}const Sp="nexusmind_dev_showcase";function ed(a){var t,e,o,n;const r=a??(typeof window<"u"?window:null);if(!r)return!1;try{const i=String(((t=r.location)==null?void 0:t.search)||""),s=String(((e=r.location)==null?void 0:e.hash)||"");if(/(?:^|[?&])dev(?:=1|=true|&|$)/i.test(i)||/(?:[?&]|#.*(?:[?&]|\/))dev(?:=1|=true|&|$)/i.test(s))return!0}catch{}try{if(((n=(o=r.localStorage)==null?void 0:o.getItem)==null?void 0:n.call(o,Sp))==="1")return!0}catch{}return!1}const Np=Object.freeze([180,210,195,160,172,154,148]),Cp=Object.freeze([{label:"Ex. T-5",value:42},{label:"Ex. T-4",value:58},{label:"Ex. T-3",value:51},{label:"Ex. T-2",value:74},{label:"Ex. T-1",value:68},{label:"Ex. T0",value:82}]),Mp=Object.freeze([{id:"ex-1",label:"Modelo Exemplo A (ilustrativo)",value:86,valueLabel:"86% (exemplo)",tone:"ok"},{id:"ex-2",label:"Modelo Exemplo B (ilustrativo)",value:64,valueLabel:"64% (exemplo)",tone:"accent"},{id:"ex-3",label:"Modelo Exemplo C (ilustrativo)",value:38,valueLabel:"38% (exemplo)",tone:"warn"}]);function td(a){const t=a.createElement;return function(e){const[o,n]=a.useState("live"),[r,i]=a.useState("ok"),[s,u]=a.useState(!1),l=e.nowMs??Date.now(),c=o==="live"?12e3:o==="stale"?9*6e4:45*6e4,p=l-c,m=Jc(e.hostUI??null);return t("div",{className:"nm-shell-body","data-dev-showcase":"true"},t("div",{className:"nm-showcase-banner",role:"note"},t("div",null,t("strong",null,"Vitrine Dev (Design System Nativo Buzz 1.0.14) \u2014 "),t("span",null,"Todos os valores abaixo s\xE3o dados de exemplo ilustrativos para valida\xE7\xE3o visual; nenhuma m\xE9trica real de conta ou gateway \xE9 exibida aqui.")),t("div",{style:{display:"flex",gap:"6px",flexWrap:"wrap",alignItems:"center"}},["live","stale","error"].map(d=>t("button",{key:d,type:"button",className:"nm-btn","data-variant":o===d?"primary":void 0,onClick:()=>n(d)},`DataAge: ${d}`)),t("button",{type:"button",className:"nm-btn","data-variant":s?"soft":void 0,onClick:()=>u(d=>!d)},s?"Mostrar conte\xFAdo":"Simular Skeleton"))),s?t("div",{className:"nm-kpi-grid"},[0,1,2].map(d=>t("div",{key:d,className:"ui-card-pad"},ya(a,{count:3,height:14,gap:10})))):t("div",{className:"nm-kpi-grid"},An(a,{label:"EXEMPLO \xB7 LAT\xCANCIA P50",value:"148 ms",delta:"-12% (ex.)",deltaTone:"ok",subtitle:"Dado ilustrativo de demonstra\xE7\xE3o",sparkline:{values:Np,tone:"ok",ariaLabel:"Sparkline de exemplo"},dataAge:{source:"exemplo",updatedAt:p,state:o,nowMs:l},status:"ok",hostUI:e.hostUI}),An(a,{label:"EXEMPLO \xB7 TAXA DE SUCESSO",value:"98.4%",delta:"est\xE1vel (ex.)",deltaTone:"info",subtitle:"Dado ilustrativo de demonstra\xE7\xE3o",sparkline:{values:[96,97,98,97.5,98.4],tone:"info",ariaLabel:"Sparkline de exemplo"},dataAge:{source:"exemplo",updatedAt:p,state:o,nowMs:l},status:"degraded",hostUI:e.hostUI}),An(a,{label:"EXEMPLO \xB7 CUSTO ESTIMADO",value:"$0.0042",delta:"amostra",deltaTone:"warn",subtitle:"Dado ilustrativo de demonstra\xE7\xE3o",sparkline:{values:[50,48,45,44,42],tone:"accent",ariaLabel:"Sparkline de exemplo"},dataAge:{source:"exemplo",updatedAt:p,state:o,nowMs:l},status:"failover",hostUI:e.hostUI})),t("div",{className:"nm-showcase-grid"},Js(a,{status:r,pulse:r==="failover",padding:"14px 16px",ariaLabel:"Exemplo StatusBorder",children:t("div",{style:{display:"flex",flexDirection:"column",gap:"10px"}},t("div",{style:{display:"flex",alignItems:"center",justifyContent:"space-between",gap:"8px",flexWrap:"wrap"}},t("span",{className:"nm-kpi-label"},`EXEMPLO \xB7 STATUSBORDER (${r})`),t("div",{style:{display:"flex",gap:"4px",flexWrap:"wrap"}},["ok","degraded","failover","idle"].map(d=>t("button",{key:d,type:"button",className:"nm-seg-btn","data-active":r===d?"true":"false",onClick:()=>i(d)},d)))),t("div",{style:{display:"flex",gap:"6px",flexWrap:"wrap"}},eo(a,{kind:"latency",label:"Lat\xEAncia (ex.)",value:"148ms",tone:"ok"}),eo(a,{kind:"success",label:"Sucesso (ex.)",value:"98.4%",tone:"info"}),eo(a,{kind:"cost",label:"Custo (ex.)",value:"$0.004",tone:"warn"}),eo(a,{kind:"custom",label:"Fallback (ex.)",value:"1 hop",tone:"danger"})),ei(a,{source:"vitrine-exemplo",updatedAt:p,state:o,nowMs:l,hostUI:e.hostUI}))}),t("div",{className:"ui-card-pad",style:{display:"flex",flexDirection:"column",gap:"10px"}},t("span",{className:"nm-kpi-label"},"EXEMPLO \xB7 AREACHART (SVG PURO)"),Zs(a,{points:Cp,tone:"accent",formatValue:d=>`${d} (ex.)`,ariaLabel:"Gr\xE1fico de \xE1rea de exemplo"})),t("div",{className:"ui-card-pad",style:{display:"flex",flexDirection:"column",gap:"10px"}},t("span",{className:"nm-kpi-label"},"EXEMPLO \xB7 BARLIST (SVG PURO)"),Mn(a,{items:Mp,maxValue:100,ariaLabel:"Lista de barras de exemplo"}))),t("div",{className:"nm-showcase-grid"},Et(a,{title:"Exemplo de EmptyState",description:"Quando ctx.ui.EmptyState existir no host, delega automaticamente; sen\xE3o usa este fallback nativo.",action:t("button",{type:"button",className:"nm-btn","data-variant":"soft",onClick:()=>i("ok")},"A\xE7\xE3o de exemplo"),hostUI:e.hostUI}),t("div",{className:"ui-card-pad",style:{display:"flex",flexDirection:"column",gap:"8px",fontSize:"12px"}},t("span",{className:"nm-kpi-label"},"AUDITORIA RUNTIME \xB7 CTX.UI"),t("div",{className:"nm-kpi-sub"},`Pacote @buzz/author: ${ti.packageVersion} \xB7 ctx.ui em runtime: ${m.length>0?m.join(", "):"ausente (usando fallback nativo)"}`),t("div",{className:"nm-kpi-sub"},`Design System no pacote (${ti.existsInBuzzAuthorDesignSystem.length}): PanelHeader, Tabs, EmptyState, Button, InlineChip, Tooltip...`))))}}const ad=150,gi=25,od=Object.freeze([25,50,100]);function nd(a,t,e){const o=Number.isFinite(a)?Math.max(0,Math.floor(a)):0,n=Number.isFinite(e)&&e>0?Math.floor(e):gi,r=Math.max(1,Math.ceil(o/n)),i=Number.isFinite(t)?Math.floor(t):1,s=Math.min(r,Math.max(1,i)),u=o===0?0:(s-1)*n,l=o===0?0:Math.min(o,u+n),c=o===0?0:u+1,p=l,m=o===0?"Mostrando 0 de 0":`Mostrando ${c}\u2013${p} de ${o}`;return{page:s,pageSize:n,totalItems:o,totalPages:r,startIndex:u,endIndex:l,startDisplay:c,endDisplay:p,summaryText:m}}function rd(a,t){if(t<=7){const r=[];for(let i=1;i<=t;i++)r.push(i);return r}const e=[1],o=Math.max(2,a-1),n=Math.min(t-1,a+1);o>2&&e.push("ellipsis");for(let r=o;r<=n;r++)e.push(r);return n<t-1&&e.push("ellipsis"),e.push(t),e}function id(a,t,e,o){try{const n=o??(typeof localStorage<"u"?localStorage:null);if(!n)return{...t};const r=n.getItem(a);if(!r)return{...t};const i=JSON.parse(r);return!i||typeof i!="object"?{...t}:e(i,t)}catch{return{...t}}}function ld(a,t,e){try{const o=e??(typeof localStorage<"u"?localStorage:null);if(!o)return;o.setItem(a,JSON.stringify(t))}catch{}}const sd=`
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
`;function dd(a,t){const e=a.createElement,o=new Set(t.selectedProviders||[]),n=t.itemNoun||"modelos",r=`${t.matchedCount} de ${t.totalCount} ${n}`,i=Array.isArray(t.facets)&&t.facets.length>0,s=Array.isArray(t.providerChips)&&t.providerChips.length>0,u=Array.isArray(t.groupTabs)&&t.groupTabs.length>0;return e("div",{className:"nm-filterbar","data-filterbar":t.dataFilterBarId||"true"},e("div",{className:"nm-filterbar-row","data-filterbar-row":"true"},e("input",{type:"search",className:"nm-filterbar-search",placeholder:t.searchPlaceholder||"Buscar modelo ou ID","aria-label":t.searchAriaLabel||"Buscar modelo","data-filter-search":"true",value:t.searchValue,onChange:l=>{var c;return t.onSearchChange(String(((c=l?.target)==null?void 0:c.value)??""))}}),(i||u)&&t.onToggleFiltersOpen&&e("button",{type:"button",className:"nm-filterbar-btn","aria-expanded":t.filtersOpen?"true":"false","data-filter-toggle-panel":"true",onClick:t.onToggleFiltersOpen},e("span",null,"Filtros"),typeof t.activeFacetCount=="number"&&t.activeFacetCount>0?e("span",{className:"nm-filterbar-badge","data-active-facets":String(t.activeFacetCount)},String(t.activeFacetCount)):null,e("span",{"aria-hidden":"true"},t.filtersOpen?"\u25B4":"\u25BE")),Array.isArray(t.sortOptions)&&t.sortOptions.length>0&&t.onSortChange&&e("label",{className:"nm-filterbar-select-wrap","data-filter-sort-wrap":"true"},e("span",{className:"nm-filterbar-select-label"},"Ordenar"),e("select",{className:"nm-filterbar-select","aria-label":"Ordenar por","data-filter-sort":"true",value:t.sortValue||t.sortOptions[0].value,onChange:l=>{var c,p;return(p=t.onSortChange)==null?void 0:p.call(t,String(((c=l?.target)==null?void 0:c.value)??""))}},t.sortOptions.map(l=>e("option",{key:l.value,value:l.value,disabled:!!l.disabled},l.label)))),e("span",{className:"nm-filterbar-summary","data-filter-summary":"true","aria-live":"polite"},r),t.hasActiveFilters&&e("button",{type:"button",className:"nm-filterbar-clear","data-filter-clear":"true",onClick:t.onClearFilters},"Limpar filtros"),t.trailingActions||null),s&&e("div",{className:"nm-filterbar-strip",role:"group","aria-label":"Provedor","data-filter-providers":"true"},e("span",{className:"nm-filterbar-strip-label","data-filter-providers-label":"true"},"Provedor"),t.providerChips.map(l=>{const c=o.has(l.value);return e("button",{key:l.value,type:"button",className:"nm-filterbar-chip","aria-pressed":c?"true":"false","data-provider-chip":l.value,disabled:!!l.disabled,title:l.title||l.label,onClick:()=>{var p;l.disabled||(p=t.onToggleProvider)==null||p.call(t,l.value)}},l.brand?lt(a,{brand:l.brand,hostIcons:t.hostIcons,size:14}):null,e("span",null,l.label),e("span",{className:"nm-filterbar-chip-count"},String(l.count)))})),(u||i)&&e("div",{className:"nm-filterbar-facets",hidden:!t.filtersOpen,"data-filter-facets-panel":t.filtersOpen?"open":"closed"},u&&e("div",{className:"nm-filterbar-facets-row","data-filter-group-row":"true"},e("span",{className:"nm-filterbar-strip-label","data-filter-group-label":"true"},"Grupo da conta"),e("div",{className:"nm-models-seg-scroll"},e("div",{className:"nm-models-seg",role:"group","aria-label":"Grupo da conta","data-models-group-tabs":"true"},t.groupTabs.map(l=>{const c=t.selectedGroup===l.value;return e("button",{key:l.value,type:"button",className:"nm-models-seg-btn","aria-pressed":c?"true":"false","data-group-tab":l.value,disabled:!!l.disabled,title:l.title||l.label,onClick:()=>{var p;l.disabled||(p=t.onSelectGroup)==null||p.call(t,l.value)}},l.brand?lt(a,{brand:l.brand,hostIcons:t.hostIcons,size:15}):null,e("span",null,l.label),e("span",{className:"nm-models-seg-count"},String(l.count)))})))),i&&t.filtersOpen&&e("div",{className:"nm-filterbar-facets-group","data-filter-selects":"true"},t.facets.map(l=>{const c=l.value!==l.defaultValue;return e("label",{key:l.id,className:"nm-filterbar-select-wrap","data-filter-facet":l.id,"data-active":c?"true":"false"},e("span",{className:"nm-filterbar-select-label"},l.label),e("select",{className:"nm-filterbar-select","aria-label":l.ariaLabel||l.label,"data-filter-select":l.id,value:l.value,onChange:p=>{var m;return l.onChange(String(((m=p?.target)==null?void 0:m.value)??""))}},l.options.map(p=>e("option",{key:p.value,value:p.value,disabled:!!p.disabled},typeof p.count=="number"?`${p.label} (${p.count})`:p.label))))}))))}function ud(a,t){const e=a.createElement,{pagination:o}=t;if(o.totalItems===0)return null;const n=rd(o.page,o.totalPages),r=t.pageSizeOptions||od;return e("div",{className:"nm-pagination","data-pagination-bar":"true",role:"navigation","aria-label":"Pagina\xE7\xE3o da lista"},e("span",{"data-pagination-summary":"true"},o.summaryText),e("div",{className:"nm-pagination-controls"},e("label",{className:"nm-filterbar-select-wrap","data-pagination-size-wrap":"true"},e("span",{className:"nm-filterbar-select-label"},"Por p\xE1gina"),e("select",{className:"nm-filterbar-select","aria-label":"Itens por p\xE1gina","data-pagination-size":"true",value:String(o.pageSize),onChange:i=>{var s;const u=Number((s=i?.target)==null?void 0:s.value);(u===25||u===50||u===100)&&t.onPageSizeChange(u)}},r.map(i=>e("option",{key:String(i),value:String(i)},String(i))))),e("button",{type:"button",className:"nm-pagination-btn","data-pagination-prev":"true",disabled:o.page<=1,"aria-label":"P\xE1gina anterior",onClick:()=>t.onPageChange(Math.max(1,o.page-1))},"Anterior"),n.map((i,s)=>i==="ellipsis"?e("span",{key:`el-${s}`,className:"nm-pagination-ellipsis","aria-hidden":"true"},"\u2026"):e("button",{key:`p-${i}`,type:"button",className:"nm-pagination-btn","data-pagination-page":String(i),"aria-current":i===o.page?"page":void 0,onClick:()=>t.onPageChange(i)},String(i))),e("button",{type:"button",className:"nm-pagination-btn","data-pagination-next":"true",disabled:o.page>=o.totalPages,"aria-label":"Pr\xF3xima p\xE1gina",onClick:()=>t.onPageChange(Math.min(o.totalPages,o.page+1))},"Pr\xF3xima")))}const Ap=`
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
`;function Tp(a){const t=Date.parse(a)-Date.now();if(!Number.isFinite(t)||t<=0)return"expirando";const e=Math.ceil(t/6e4);return e>=60?`${Math.floor(e/60)}h ${e%60}m`:`${e}m`}function cd(a){try{return new Date(a).toLocaleTimeString("pt-BR",{hour:"2-digit",minute:"2-digit",second:"2-digit"})}catch{return a}}function fi(a){const t=String(a||"").trim();if(!t)return!1;const e=t.toLowerCase();return e!=="padr\xE3o"&&e!=="padrao"&&e!=="default"&&e!=="none"&&e!=="null"}function ba(a){return String(a||"").trim().toLowerCase()}function Tn(a){const t=new Set,e=[];for(const o of a){if(!fi(o))continue;const n=o.trim(),r=n.toLowerCase();t.has(r)||(t.add(r),e.push(n))}return e}function pd(a,t){const e=a.react,o=e.createElement;return function({models:n,disabledModels:r,vipPolicy:i,onUpdateVipPolicy:s,autopilotCfg:u,onUpdateAutopilotCfg:l,quarantines:c,onRefreshQuarantines:p,qualityBench:m,onUpdateQualityBench:d,failoverLog:g,onRefreshFailoverLog:y,rankingSnapshot:v,onNotify:f,hostUI:x}){const[S,h]=e.useState(!1),[N,b]=e.useState(null),[C,k]=e.useState(""),[A,z]=e.useState(null),[_,F]=e.useState("all"),[R,I]=e.useState(null),[T,E]=e.useState(null),[w,B]=e.useState(()=>(i.vipFallbackChain||[]).join(", ")),[L,X]=e.useState(()=>(i.vipFallbackChain||[]).join(", ")),[M,P]=e.useState(null),V=e.useCallback(async()=>{const O=await ol(a);if(!O)return;E(O);const ve=O["tier/vip-iris"].map(ke=>ke.model),ye=O["tier/diretoria"].map(ke=>ke.model);ve.length>0&&B(ve.join(", ")),ye.length>0&&X(ye.join(", "))},[]);e.useEffect(()=>{V()},[V]);const ae=e.useMemo(()=>{var O,ve;try{const ye=((ve=(O=a?.agents)==null?void 0:O.snapshot)==null?void 0:ve.call(O))||{},ke=new Set,Ke=[];for(const we of[ye.running,ye.agents])if(Array.isArray(we))for(const Le of we)!(Le!=null&&Le.key)||ke.has(Le.key)||(ke.add(Le.key),Ke.push(Le));return Ke.sort((we,Le)=>String(we.name||we.key).localeCompare(String(Le.name||Le.key)))}catch{return[]}},[g.length,R]),D=ae.filter(O=>ca(O.name||O.key,i)),K=ae.filter(O=>!ca(O.name||O.key,i)),te=e.useMemo(()=>{var O,ve;const ye=new Map;for(const ke of n||[]){const Ke=String(ke?.id||"").trim(),we=ke?.primaryGroup||(Array.isArray(ke?.groups)?ke.groups[0]:void 0);Ke&&we&&t[we]&&ye.set(Ke.toLowerCase(),we)}for(const ke of ae){const Ke=String(((O=ke?.config)==null?void 0:O.model)||"").trim(),we=String(((ve=ke?.config)==null?void 0:ve.provider)||"").trim();fi(Ke)&&we&&t[we]&&!ye.has(Ke.toLowerCase())&&ye.set(Ke.toLowerCase(),we)}return ye},[n,ae]),ge=O=>{if(ln(O))return{id:"nexusmind_router",platformKey:"router",groupName:"Roteador Local",displayName:"NexusMind Local Router (4199)",defaultKey:"local-router",defaultModel:O,defaultCtx:131072,defaultOut:8192};const ve=te.get(O.toLowerCase());return ve&&t[ve]?t[ve]:(O.includes("/")||O.toLowerCase().includes(":free"))&&t.nexusmind_openai?t.nexusmind_openai:At(O,t)},de=e.useMemo(()=>Tn(D.map(O=>{var ve;return String(((ve=O?.config)==null?void 0:ve.model)||"")})),[D]),U=e.useMemo(()=>Tn(ae.map(O=>{var ve;return String(((ve=O?.config)==null?void 0:ve.model)||"")})),[ae]),ie=e.useMemo(()=>{const O=(T?.["tier/vip-iris"]||[]).map(ke=>ke.model),ve=(T?.["tier/diretoria"]||[]).map(ke=>ke.model),ye=[...O,...ve];return Tn([...de,...ye.length>0?ye:i.vipFallbackChain||[],...i.vipModels||[]])},[de,T,i.vipModels,i.vipFallbackChain]),pe=e.useMemo(()=>new Set(ie.map(ba)),[ie]),q=e.useMemo(()=>new Set(U.map(ba)),[U]),oe=O=>{if(!fi(O))return null;const ve=m[O.trim()];if(ve)return ve;const ye=O.trim().toLowerCase(),ke=String(O.split("/").pop()||O).trim().toLowerCase();for(const[Ke,we]of Object.entries(m||{})){const Le=Ke.toLowerCase();if(Le===ye||Le===ke||String(Ke.split("/").pop()||Ke).toLowerCase()===ke)return we}return null},H=Object.values(c||{}),ne=Object.values(m||{}).sort((O,ve)=>O.online!==ve.online?O.online?-1:1:O.toolCallOk!==ve.toolCallOk?O.toolCallOk?-1:1:ve.qualityScore-O.qualityScore),me=ne.filter(O=>O.online&&O.toolCallOk).length,ue=ne.filter(O=>!O.online||!O.toolCallOk).length,he=ne.filter(O=>pe.has(ba(O.model))).length,Ie=ne.filter(O=>q.has(ba(O.model))).length,je=e.useMemo(()=>ne.filter(O=>_==="vip"?pe.has(ba(O.model)):_==="in_use"?q.has(ba(O.model)):_==="ok"?O.online&&O.toolCallOk:_==="issues"?!O.online||!O.toolCallOk:!0),[ne,_,pe,q]),Oe=async O=>{h(!0),b(O);try{let ve=[],ye="";if(O==="vip_all")ve=ie,ye="VIPs (agentes VIP + marcados + cadeia)";else if(O==="in_use")ve=U,ye="modelos em uso nos agentes";else{const Xe=(v?.models||[]).filter(He=>He.accessMode==="auto"&&!He.isDisabled).slice(0,8).map(He=>He.model);ve=Xe.length>0?Xe:Object.values(t).filter(He=>He.id!=="nexusmind_anthropic").map(He=>He.defaultModel),ye="Pool Auto (Top 8)"}if(ve.length===0){f({type:"info",text:`Nenhum modelo encontrado para testar em ${ye}.`});return}const ke=ve.map(Xe=>({model:Xe,group:ge(Xe)}));F(O==="vip_all"?"vip":O==="in_use"?"in_use":"all"),k(`Testando 0/${ke.length} (${ye})...`);const Ke=await _o(a,ke,(Xe,He,Z)=>{k(`${Xe}/${He} \u2014 ${Z.model} (${Z.online?Z.toolCallOk?`TC OK (${Z.qualityScore})`:`Sem TC (${Z.qualityScore})`:Z.errorKind})`)});d(Ke),await dr(a,Ke);const we=ve.map(Xe=>Ke[Xe]).filter(Boolean),Le=we.filter(Xe=>Xe.online&&Xe.toolCallOk).length,Qe=we.filter(Xe=>!Xe.online||!Xe.toolCallOk).length;f({type:Qe>0?"info":"success",text:`Bench ${ye}: ${Le}/${we.length} OK em Tool-Calling${Qe>0?`, ${Qe} com falha`:""}. Ranking e OrgFy sincronizados.`})}finally{h(!1),b(null),k("")}},G=async O=>{z(O);try{const ve=ge(O),ye=await cr(a,O,ve),ke={...m||{},[O]:ye};await ur(a,ke),await dr(a,ke),d(ke),f({type:ye.online&&ye.toolCallOk?"success":"error",text:ye.online&&ye.toolCallOk?`${O}: OK (Tool-Calling, ${ye.latencyMs} ms, ${ye.qualityScore}/100).`:`${O}: ${ye.errorMsg||ye.errorKind} (${ye.qualityScore}/100).`})}finally{z(null)}},be=async()=>{await ur(a,{}),d({}),f({type:"info",text:"Hist\xF3rico do benchmark limpo."})},Ee=async O=>{I(O.key);try{const ve=await Uo(a,t,{agentKeyOrName:O.key,errorText:"Failover manual acionado no Cockpit NexusMind",trigger:"manual",rankingSnapshot:v,vipPolicy:i,qualityBench:m,disabledModels:r,wakeAfter:u.wakeOnFailover,notify:u.notifyOnFailover});p(),y(),f({type:ve.applied?"success":"error",text:ve.applied?`${ve.agentName}: ${ve.fromModel||"anterior"} \u2192 ${ve.toModel}`:ve.note||`N\xE3o foi poss\xEDvel trocar ${ve.agentName}.`})}finally{I(null)}},Ye=async(O,ve)=>{const ye=tl(ve,ke=>ge(ke).id);if(ye.length===0){f({type:"error",text:`Informe ao menos 1 modelo para ${O}.`});return}P(O);try{const ke=await nl(a,O,ye);if(!ke.ok){f({type:"error",text:ke.message});return}const Ke={"tier/vip-iris":O==="tier/vip-iris"?ye:T?.["tier/vip-iris"]||[],"tier/diretoria":O==="tier/diretoria"?ye:T?.["tier/diretoria"]||[],manualTierGroups:Array.from(new Set([...T?.manualTierGroups||[],ke.groupKey])),updatedAt:new Date().toISOString()};E(Ke);const we=Tn([...Ke["tier/vip-iris"].map(Le=>Le.model),...Ke["tier/diretoria"].map(Le=>Le.model)]);we.length>0&&s({...i,vipFallbackChain:we}),f({type:"success",text:ke.message})}finally{P(null)}},Fe=()=>{const O=er(i,n);s(O),f({type:"success",text:"Escudo VIP aplicado: Anthropic + GPT-6.1 Terra + modelos frontier travados para Iris e Conselho."})};return o("div",{className:"nm-ap-root"},o("style",{"data-autopilot-style":"true"},Ap),o("div",{className:"nm-kpi-grid"},o("div",{className:"nm-kpi-card"},o("div",{style:{display:"flex",justifyContent:"space-between",alignItems:"center",gap:"6px"}},o("span",{className:"nm-kpi-label"},"Autopiloto failover"),o("span",{className:"nm-pill","data-tone":u.enabled?"ok":"warn"},u.enabled?"Ativo":"Pausado")),o("div",{className:"nm-kpi-val nm-num"},u.enabled?"Vigil\xE2ncia 24/7":"Manual"),o("div",{className:"nm-num",style:{fontSize:"11px",color:"var(--nm-muted)"}},`Verifica\xE7\xE3o a cada ${u.pollIntervalSec}s, ${g.length} eventos`)),o("div",{className:"nm-kpi-card"},o("span",{className:"nm-kpi-label"},"Escudo VIP (Iris e Conselho)"),o("div",{className:"nm-kpi-val nm-num"},`${D.length} VIP / ${K.length} pool`),o("div",{className:"nm-num",style:{fontSize:"11px",color:"var(--nm-muted)"}},`${ie.length} modelos VIP (${de.length} em uso, ${i.vipModels.length} marcados)`)),o("div",{className:"nm-kpi-card"},o("span",{className:"nm-kpi-label"},"Circuit breaker (quarentena)"),o("div",{className:"nm-kpi-val nm-num",style:{color:H.length>0?"var(--nm-danger)":"var(--nm-ok)"}},`${H.length} isolado${H.length===1?"":"s"}`),o("div",{style:{fontSize:"11px",color:"var(--nm-muted)"}},H.length>0?"Auto-expira ap\xF3s cooldown":"Nenhum modelo em quarentena")),o("div",{className:"nm-kpi-card"},o("span",{className:"nm-kpi-label"},"Benchmark tool-calling"),o("div",{className:"nm-kpi-val nm-num"},ne.length>0?`${me}/${ne.length} OK`:"N\xE3o rodado"),o("div",{className:"nm-num",style:{fontSize:"11px",color:"var(--nm-muted)"}},C||(ue>0?`${ue} modelo(s) com erro ou sem TC`:"Valida tool_calls, stream e lat\xEAncia")))),o("div",{className:"nm-card-pad",style:{display:"flex",alignItems:"center",justifyContent:"space-between",flexWrap:"wrap",gap:"10px"}},o("div",{style:{display:"flex",alignItems:"center",gap:"14px",flexWrap:"wrap"}},o("label",{style:{display:"inline-flex",alignItems:"center",gap:"7px",fontSize:"12px",fontWeight:600,cursor:"pointer"}},o("input",{type:"checkbox",className:"nm-check",checked:u.enabled,onChange:O=>l({...u,enabled:!!O.target.checked})}),"Auto-Failover Inteligente"),o("label",{style:{display:"inline-flex",alignItems:"center",gap:"6px",fontSize:"11.5px",color:"var(--nm-fg-secondary)",cursor:"pointer"}},o("input",{type:"checkbox",className:"nm-check",checked:u.wakeOnFailover,onChange:O=>l({...u,wakeOnFailover:!!O.target.checked})}),"Acordar agente ap\xF3s troca"),o("label",{style:{display:"inline-flex",alignItems:"center",gap:"6px",fontSize:"11.5px",color:"var(--nm-fg-secondary)",cursor:"pointer"}},o("input",{type:"checkbox",className:"nm-check",checked:i.autoProtectAnthropic,onChange:O=>s({...i,autoProtectAnthropic:!!O.target.checked})}),"Travar toda Anthropic como VIP")),o("div",{style:{display:"flex",alignItems:"center",gap:"8px",flexWrap:"wrap"}},o("button",{type:"button",className:"nm-btn","data-variant":"soft",onClick:Fe},"Proteger VIPs (1-clique)"),o("button",{type:"button",className:"nm-btn","data-variant":"primary","data-bench-vip-all":"true",disabled:S||ie.length===0,onClick:()=>Oe("vip_all"),title:`Testa todos os ${ie.length} modelos VIP`},S&&N==="vip_all"?"Testando VIPs...":`Testar VIPs (${ie.length})`),o("button",{type:"button",className:"nm-btn","data-variant":"soft","data-bench-in-use":"true",disabled:S||U.length===0,onClick:()=>Oe("in_use"),title:`Testa todos os ${U.length} modelos distintos configurados nos agentes do Buzz agora`},S&&N==="in_use"?"Testando em uso...":`Testar em Uso (${U.length})`),o("button",{type:"button",className:"nm-btn",disabled:S,onClick:()=>Oe("auto_top"),title:"Testa os 8 melhores candidatos do pool autom\xE1tico para workers"},S&&N==="auto_top"?"Testando Pool...":"Bench Pool Auto (Top 8)"))),H.length>0&&o("div",{className:"nm-card"},o("div",{style:{display:"flex",alignItems:"center",justifyContent:"space-between",padding:"10px 14px",borderBottom:"1px solid var(--nm-border)",flexWrap:"wrap",gap:"8px"}},o("span",{style:{fontSize:"12px",fontWeight:600,color:"var(--nm-danger)"}},`Circuit Breaker \u2014 ${H.length} modelo(s) em quarentena`),o("button",{type:"button",className:"nm-btn",onClick:()=>{di(),p(),f({type:"info",text:"Quarentena limpa para todos os modelos."})},style:{padding:"4px 9px",fontSize:"11px"}},"Liberar todos")),H.map(O=>o("div",{key:O.model,className:"nm-list-row",style:{flexWrap:"wrap",gap:"8px"}},o("div",{style:{display:"flex",flexDirection:"column",gap:"2px",minWidth:0,flex:"1 1 200px"}},o("div",{style:{display:"flex",alignItems:"center",gap:"8px",flexWrap:"wrap"}},lt(e,{model:O.model,size:14,hostUI:x}),o("span",{style:{fontSize:"12px",fontWeight:600},title:O.model},ot(O.model)),o("span",{className:"nm-pill","data-tone":"danger"},O.errorKind),o("span",{className:"nm-num",style:{fontSize:"11px",color:"var(--nm-muted)"}},`expira em ${Tp(O.expiresAt)}`)),o("div",{style:{fontSize:"11px",color:"var(--nm-muted)",wordBreak:"break-word"}},`${O.reason}${O.lastAgent?` (${O.lastAgent})`:""}`)),o("button",{type:"button",className:"nm-btn",onClick:()=>{di(O.model),p()},style:{padding:"4px 9px",fontSize:"11px"}},"Liberar")))),o("div",{className:"nm-card-pad",style:{display:"flex",flexDirection:"column",gap:"10px",minWidth:0}},o("div",{style:{display:"flex",alignItems:"center",justifyContent:"space-between",flexWrap:"wrap",gap:"8px"}},o("span",{style:{fontSize:"12.5px",fontWeight:600}},"Escadas VIP no roteador local"),o("span",{style:{fontSize:"11px",color:"var(--nm-muted)"}},T?"Sincronizado com group/vip-iris e group/vip-leadership":"Carregando model-control-plane.json...")),o("div",{style:{display:"flex",flexDirection:"column",gap:"8px",minWidth:0}},o("div",{className:"nm-ap-ladder-row"},o("span",{className:"nm-pill","data-tone":"warn",style:{minWidth:"100px",justifyContent:"center"}},"tier/vip-iris"),o("input",{type:"text",className:"nm-input nm-mono nm-ap-ladder-input",value:w,onChange:O=>B(O.target.value),placeholder:"gemini-4-hydrogen-sonar, gemini-4-hydrogen-high, claude-sonnet-4-6"}),o("button",{type:"button",className:"nm-btn","data-variant":"soft",disabled:M==="tier/vip-iris",onClick:()=>Ye("tier/vip-iris",w)},M==="tier/vip-iris"?"Salvando...":"Salvar Iris")),o("div",{className:"nm-ap-ladder-row"},o("span",{className:"nm-pill","data-tone":"info",style:{minWidth:"100px",justifyContent:"center"}},"tier/diretoria"),o("input",{type:"text",className:"nm-input nm-mono nm-ap-ladder-input",value:L,onChange:O=>X(O.target.value),placeholder:"gemini-4-hydrogen-high, claude-sonnet-4-6, gemini-4-hydrogen-sonar"}),o("button",{type:"button",className:"nm-btn","data-variant":"soft",disabled:M==="tier/diretoria",onClick:()=>Ye("tier/diretoria",L)},M==="tier/diretoria"?"Salvando...":"Salvar Diretoria"))),ie.length>0&&o("div",{style:{fontSize:"11px",color:"var(--nm-muted)",lineHeight:"1.45",wordBreak:"break-word"}},o("strong",{style:{color:"var(--nm-fg-secondary)",fontWeight:600}},`Modelos inclu\xEDdos em "Testar VIPs (${ie.length})": `),o("span",{className:"nm-mono"},ie.join(", "))),ae.length>0&&o("div",{style:{display:"flex",flexWrap:"wrap",gap:"6px",paddingTop:"4px"}},ae.map(O=>{var ve;const ye=ca(O.name||O.key,i),ke=String(((ve=O.config)==null?void 0:ve.model)||"padr\xE3o"),Ke=ot(ke),we=oe(ke),Le=we?we.online?we.toolCallOk?"var(--nm-ok)":"var(--nm-warn)":"var(--nm-danger)":null,Qe=we?we.online?we.toolCallOk?`Bench OK, Tool-Calling v\xE1lido (${we.latencyMs??"?"} ms, ${we.qualityScore}/100)`:`Respondeu mas falhou em Tool-Calling (${we.qualityScore}/100)`:`Falha no Bench: ${we.errorMsg||we.errorKind}`:"Modelo ainda n\xE3o testado no Bench";return o("div",{key:O.key,className:"nm-surface",title:Qe,style:{display:"inline-flex",alignItems:"center",gap:"7px",padding:"4px 8px",fontSize:"11px",maxWidth:"100%",borderColor:we&&(!we.online||!we.toolCallOk)?"var(--nm-danger)":ye?"var(--nm-warn-border)":"var(--nm-border)"}},Le&&o("span",{style:{width:"7px",height:"7px",borderRadius:"999px",backgroundColor:Le,flexShrink:0}}),o("span",{style:{fontWeight:600}},O.name||O.key),o("span",{style:{fontSize:"10.5px",color:"var(--nm-muted)",overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}},Ke),o("button",{type:"button",className:"nm-pill","data-tone":ye?"warn":"info",onClick:()=>s(Qo(i,O.name||O.key)),title:ye?"Agente VIP protegido (clique para mover ao Pool Auto)":"Agente no Pool Auto (clique para promover a VIP)",style:{cursor:"pointer"}},ye?"VIP":"Pool"),o("button",{type:"button",className:"nm-btn","data-variant":"ghost",disabled:R===O.key,onClick:()=>Ee(O),title:"For\xE7ar failover inteligente agora",style:{padding:"1px 5px",fontSize:"10px"}},R===O.key?"...":"Trocar"))}))),ne.length>0&&o("div",{className:"nm-card",style:{minWidth:0}},o("div",{style:{padding:"10px 14px",borderBottom:"1px solid var(--nm-border)",display:"flex",alignItems:"center",justifyContent:"space-between",flexWrap:"wrap",gap:"8px"}},o("div",{style:{display:"flex",alignItems:"center",gap:"10px",flexWrap:"wrap"}},o("span",{style:{fontSize:"12px",fontWeight:600}},`Benchmark de qualidade real (${je.length}/${ne.length})`),o("div",{className:"nm-segmented",style:{flexWrap:"wrap"}},[{id:"all",label:`Todos (${ne.length})`},{id:"vip",label:`VIPs (${he})`},{id:"in_use",label:`Em uso (${Ie})`},{id:"ok",label:`TC OK (${me})`},{id:"issues",label:`Com problema (${ue})`}].map(O=>o("button",{key:O.id,type:"button",className:"nm-seg-btn","data-active":_===O.id?"true":"false",onClick:()=>F(O.id),style:{fontSize:"10.5px",padding:"3px 7px"}},O.label)))),o("button",{type:"button",className:"nm-btn","data-variant":"ghost",onClick:be,style:{fontSize:"11px",padding:"3px 8px"}},"Limpar hist\xF3rico")),o("div",{className:"nm-ap-table-wrap"},o("table",{className:"nm-ap-table"},o("colgroup",null,o("col",{style:{width:"31%"}}),o("col",{style:{width:"11%"}}),o("col",{style:{width:"10%"}}),o("col",{style:{width:"10%"}}),o("col",{style:{width:"10%"}}),o("col",{style:{width:"18%"}}),o("col",{style:{width:"10%"}})),o("thead",null,o("tr",null,o("th",null,"Modelo"),o("th",null,"Escopo"),o("th",{className:"nm-ap-num"},"Nota"),o("th",null,"TC / Stream"),o("th",{className:"nm-ap-num"},"Lat\xEAncia"),o("th",null,"Estado / erro"),o("th",{className:"nm-ap-num"},"A\xE7\xE3o"))),o("tbody",null,je.length===0?o("tr",null,o("td",{colSpan:7,style:{padding:"18px",textAlign:"center",color:"var(--nm-muted)",fontSize:"11.5px"}},"Nenhum modelo testado neste filtro.")):je.slice(0,30).map(O=>{const ve=pe.has(ba(O.model)),ye=q.has(ba(O.model)),ke=A===O.model;return o("tr",{key:O.model},o("td",{title:O.model},o("div",{style:{display:"flex",alignItems:"center",gap:"6px",minWidth:0}},lt(e,{model:O.model,groupId:O.group,size:14,hostUI:x}),o("span",{style:{fontWeight:500,overflow:"hidden",textOverflow:"ellipsis"}},ot(O.model)))),o("td",null,ve?o("span",{className:"nm-pill","data-tone":"warn",style:{fontSize:"9.5px"}},"VIP"):ye?o("span",{className:"nm-pill","data-tone":"info",style:{fontSize:"9.5px"}},"Em uso"):o("span",{style:{fontSize:"10px",color:"var(--nm-muted)"}},"Pool")),o("td",{className:"nm-ap-num",style:{fontWeight:700,color:O.qualityScore>=75?"var(--nm-ok)":O.qualityScore>=40?"var(--nm-warn)":"var(--nm-danger)"}},`${O.qualityScore}/100`),o("td",null,o("span",{className:"nm-pill","data-tone":O.toolCallOk?"ok":"danger"},O.toolCallOk?"TC OK":"Sem TC")),o("td",{className:"nm-ap-num",style:{color:"var(--nm-muted)"}},O.latencyMs!==null?`${O.latencyMs}ms`:"\u2014"),o("td",{style:{fontSize:"11px",color:O.online?"var(--nm-muted)":"var(--nm-danger)"},title:O.errorMsg||"Saud\xE1vel"},O.errorMsg||"Saud\xE1vel"),o("td",{className:"nm-ap-num"},o("button",{type:"button",className:"nm-btn",disabled:ke||S,onClick:()=>G(O.model),style:{padding:"3px 7px",fontSize:"10px"}},ke?"...":"Testar")))})))),o("div",{className:"nm-ap-cards"},je.slice(0,30).map(O=>{const ve=A===O.model;return o("div",{key:`bcard-${O.model}`,className:"nm-ap-card"},o("div",{style:{display:"flex",justifyContent:"space-between",alignItems:"center",gap:"8px"}},o("div",{style:{display:"flex",alignItems:"center",gap:"6px",minWidth:0}},lt(e,{model:O.model,groupId:O.group,size:14,hostUI:x}),o("span",{style:{fontSize:"12px",fontWeight:600,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"},title:O.model},ot(O.model))),o("span",{className:"nm-num",style:{fontWeight:700,fontSize:"12px"}},`${O.qualityScore}/100`)),o("div",{style:{display:"flex",justifyContent:"space-between",alignItems:"center",gap:"6px",flexWrap:"wrap",fontSize:"11px",color:"var(--nm-muted)"}},o("span",null,`${O.toolCallOk?"TC OK":"Sem TC"} / ${O.latencyMs!==null?`${O.latencyMs}ms`:"\u2014"} / ${O.errorMsg||"Saud\xE1vel"}`),o("button",{type:"button",className:"nm-btn",disabled:ve||S,onClick:()=>G(O.model),style:{padding:"2px 7px",fontSize:"10px"}},ve?"...":"Re-testar")))}))),o("div",{className:"nm-card",style:{minWidth:0}},o("div",{style:{padding:"10px 14px",borderBottom:"1px solid var(--nm-border)",fontSize:"12px",fontWeight:600}},`Telemetria de failovers (${g.length})`),g.length===0?o("div",{style:{padding:"20px",textAlign:"center",fontSize:"12px",color:"var(--nm-muted)"}},"Nenhum failover disparado ainda. O watchdog monitora erros reais (404, weekly limit, stream ended, malformed_function_call) e troca automaticamente."):o(e.Fragment,null,o("div",{className:"nm-ap-table-wrap"},o("table",{className:"nm-ap-table"},o("colgroup",null,o("col",{style:{width:"11%"}}),o("col",{style:{width:"16%"}}),o("col",{style:{width:"28%"}}),o("col",{style:{width:"22%"}}),o("col",{style:{width:"10%"}}),o("col",{style:{width:"13%"}})),o("thead",null,o("tr",null,["Hora","Agente","Troca","Erro","Origem","Resultado"].map(O=>o("th",{key:O},O)))),o("tbody",null,g.slice(0,15).map(O=>{const ve=li(O),ye=`${O.fromModel?ot(O.fromModel):"\u2014"} \u2192 ${O.toModel?ot(O.toModel):"bloqueado"}`;return o("tr",{key:O.id},o("td",{className:"nm-num",style:{fontSize:"11.5px",color:"var(--nm-muted)"}},cd(O.timestamp)),o("td",null,o("span",{style:{fontWeight:600}},O.agentName),O.isVip&&o("span",{className:"nm-pill","data-tone":"warn",style:{marginLeft:"6px",fontSize:"9.5px"}},"VIP")),o("td",{style:{fontSize:"11px"},title:`${O.fromModel||"\u2014"} \u2192 ${O.toModel||"bloqueado"}`},ye),o("td",{title:ve.detail},o("span",{className:"nm-pill","data-tone":ve.badge==="manual"?"info":"danger"},ve.badge)),o("td",{style:{fontSize:"11.5px",color:"var(--nm-muted)"}},O.trigger),o("td",null,o("span",{className:"nm-pill","data-tone":O.applied?"ok":"warn"},O.applied?O.wokeAgent?"Aplicado + Wake":"Aplicado":"Protegido")))})))),o("div",{className:"nm-ap-cards"},g.slice(0,15).map(O=>{const ve=li(O);return o("div",{key:`fcard-${O.id}`,className:"nm-ap-card"},o("div",{style:{display:"flex",justifyContent:"space-between",alignItems:"center",gap:"8px"}},o("span",{style:{fontWeight:600,fontSize:"12px"}},O.agentName),o("span",{className:"nm-pill","data-tone":O.applied?"ok":"warn",style:{fontSize:"10px"}},O.applied?"Aplicado":"Protegido")),o("div",{style:{fontSize:"11px",color:"var(--nm-fg-secondary)",wordBreak:"break-word"}},`${O.fromModel?ot(O.fromModel):"\u2014"} \u2192 ${O.toModel?ot(O.toModel):"bloqueado"}`),o("div",{style:{fontSize:"10.5px",color:"var(--nm-muted)"}},`${cd(O.timestamp)} / ${ve.badge} / ${O.trigger}`))})))))}}const zp=`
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
`,$p=[{alias:"tier/vip-iris",groupKey:"group/vip-iris",label:"VIP Iris (CEO)",badge:"VIP (Sticky Retry 2\xD75s)"},{alias:"tier/diretoria",groupKey:"group/vip-leadership",label:"Diretoria e Conselho",badge:"VIP"},{alias:"tier/frontier",groupKey:"group/frontier",label:"Frontier / Arquitetura (Pool Auto)"},{alias:"tier/reasoning",groupKey:"group/reasoning",label:"Racioc\xEDnio / QA (Pool Auto)"},{alias:"tier/code",groupKey:"group/code",label:"C\xF3digo / Dev (Pool Auto)"},{alias:"tier/fast",groupKey:"group/fast",label:"R\xE1pido / Opera\xE7\xF5es (Pool Auto)"}];function Ip(a,t){const e=Array.isArray(a)&&a.length>0?a:Va(),o=new Map;for(const n of e){if(!(n!=null&&n.id))continue;const r=Ta(n.platformKey);o.set(n.id,{id:n.id,shortLabel:n.groupName||r.label,label:`${n.displayName||n.groupName||r.label} (${n.id})`,platformKey:n.platformKey})}for(const n of t||[]){const r=String(n?.provider||"").trim();if(!r||o.has(r))continue;const i=Ta(n?.platform||r.replace(/^nexusmind_/,""));o.set(r,{id:r,shortLabel:i.label,label:`${i.label} (${r})`,platformKey:i.platformKey})}return Array.from(o.values())}function vi(a,t){const e=(t||[]).find(o=>o.id===a);return e?e.shortLabel:String(a||"OpenAI").replace(/^nexusmind_/,"")}function Ep(a){if(!a||a<0)return"\u2014";if(a<60)return`${Math.round(a)}s`;if(a<3600)return`${Math.floor(a/60)}m ${Math.round(a%60)}s`;const t=Math.floor(a/3600),e=Math.floor(a%3600/60);return`${t}h ${e}m`}function hi(a){if(!a)return"\u2014";try{return new Date(a).toLocaleTimeString("pt-BR",{hour:"2-digit",minute:"2-digit",second:"2-digit"})}catch{return a.slice(11,19)||"\u2014"}}function md(a){const t=a.react,e=t.createElement;return function(o){var n;const[r,i]=t.useState(null),[s,u]=t.useState(null),[l,c]=t.useState(null),[p,m]=t.useState({}),[d,g]=t.useState(null),y=t.useMemo(()=>{var U;return Ip(o.activeGroups,(U=r?.discovery_report)==null?void 0:U.apis)},[o.activeGroups,(n=r?.discovery_report)==null?void 0:n.apis]),[v,f]=t.useState(null),[x,S]=t.useState(()=>{var U;return((U=y[0])==null?void 0:U.id)||"nexusmind_anthropic"}),[h,N]=t.useState(""),[b,C]=t.useState(""),[k,A]=t.useState("0"),[z,_]=t.useState(null),F=t.useMemo(()=>{if(Array.isArray(o.models)&&o.models.length>0)return o.models;try{const U=localStorage.getItem("nexusmind_cached_models");return U?JSON.parse(U):[]}catch{return[]}},[o.models]),R=t.useMemo(()=>{const U=F.filter(oe=>(Array.isArray(oe?.groups)?oe.groups:oe!=null&&oe.primaryGroup?[oe.primaryGroup]:[]).includes(x)).map(oe=>String(oe?.id||"").trim()).filter(Boolean),ie=Array.from(new Set(U)).sort((oe,H)=>oe.localeCompare(H));if(ie.length>0)return ie;const pe=y.find(oe=>oe.id===x),q=pe?.platformKey||x.replace(/^nexusmind_/,"");return q==="anthropic"?["claude-sonnet-4-6","claude-opus-4-6","claude-sonnet-5-5","claude-opus-5-5","claude-haiku-5-5"]:q==="gemini"||q==="antigravity"?["gemini-2.5-flash","gemini-2.5-pro","gemini-3.8-flash","claude-opus-4-6-thinking"]:q==="grok"?["grok-4.5","grok-4","grok-3"]:["nvidia/nvidia/nemotron-3.5-super-vl-120b-a12b","nvidia/nvidia/nemotron-3.5-bolt-e4b","nvidia/mistralai/mistral-large-4-1t-a52b","gpt-6.1-terra","gpt-6.2-sol"]},[F,x,y]);t.useEffect(()=>{R.includes(h)||N(R[0]||"")},[R,h]);const I=t.useCallback(async()=>{const[U,ie]=await Promise.all([Jo(a),ho(a)]);i(U),u(ie)},[]);t.useEffect(()=>{I();const U=setInterval(()=>{I()},8e3);return()=>clearInterval(U)},[I]);const T=async(U,ie)=>{var pe;c(U);try{const q=await ie();(pe=o.onNotify)==null||pe.call(o,{type:q.ok?"success":"error",text:q.message}),await I()}finally{c(null)}},E=async U=>{var ie;g(U);try{const pe=await Hi(a,U);m(q=>({...q,[U]:pe})),(ie=o.onNotify)==null||ie.call(o,{type:pe.ok?"success":"error",text:pe.ok?`${U} \u2192 ${pe.actualModel||"OK"} (${pe.provider||"router"}, hop ${pe.hop}, ${pe.latencyMs}ms)`:`${U} falhou: ${pe.error||`HTTP ${pe.status}`}`}),await I()}finally{g(null)}},w=async(U,ie)=>{var pe;_(U);try{const q=await Ji(a,U,ie);(pe=o.onNotify)==null||pe.call(o,{type:q.ok?"success":"error",text:q.message}),await I()}finally{_(null)}},B=async(U,ie,pe,q)=>{const oe=pe+q;if(oe<0||oe>=ie.length)return;const H=ie.map(me=>({model:me.model,provider:me.provider})),[ne]=H.splice(pe,1);H.splice(oe,0,ne),await w(U,H)},L=async(U,ie,pe)=>{var q;if(ie.length<=1){(q=o.onNotify)==null||q.call(o,{type:"error",text:"Mantenha pelo menos 1 modelo no tier ou clique em 'Voltar p/ Auto'."});return}const oe=ie.filter((H,ne)=>ne!==pe).map(H=>({model:H.model,provider:H.provider}));await w(U,oe)},X=async(U,ie)=>{var pe;const q=b.trim()||h.trim();if(!q){(pe=o.onNotify)==null||pe.call(o,{type:"error",text:"Selecione ou digite um modelo para adicionar."});return}const oe=ie.filter(ne=>!(ne.model.toLowerCase()===q.toLowerCase()&&ne.provider.toLowerCase()===x.toLowerCase())).map(ne=>({model:ne.model,provider:ne.provider})),H={model:q,provider:x};if(k==="last")oe.push(H);else{const ne=Math.max(0,Math.min(oe.length,Number(k)||0));oe.splice(ne,0,H)}C(""),await w(U,oe)},M=async U=>{var ie;_(U);try{const pe=await Du(a,U);(ie=o.onNotify)==null||ie.call(o,{type:pe.ok?"success":"error",text:pe.message}),await I()}finally{_(null)}},P=!!(r!=null&&r.online),V=r?.open_circuits||{},ae=r?.open_provider_circuits||{},D=new Set(r?.manualTierGroups||[]),K=Object.keys(V).length+Object.keys(ae).length,te=Object.entries(s?.absorbed_errors||{}),ge=te.reduce((U,[,ie])=>U+Number(ie||0),0),de=(s?.recent_events||[]).slice(0,15);return e("div",{className:"nm-lr-root"},e("style",{"data-local-router-style":"true"},zp),e("div",{className:"nm-surface",style:{padding:"12px 14px",display:"flex",alignItems:"center",justifyContent:"space-between",flexWrap:"wrap",gap:"10px",minWidth:0}},e("div",{style:{display:"flex",alignItems:"center",gap:"10px",flexWrap:"wrap",minWidth:0}},e("span",{className:"nm-pill","data-tone":P?"ok":"err",style:{fontSize:"11px",fontWeight:600}},P?"Online":"Offline"),e("span",{className:"nm-mono",style:{fontSize:"12px",fontWeight:600,color:"var(--nm-fg)",wordBreak:"break-all"}},$u),P&&e("span",{className:"nm-num",style:{fontSize:"11.5px",color:"var(--nm-muted)"}},`v${r?.version||"2.0"}, PID ${r?.pid||"\u2014"}, uptime ${Ep(r?.uptime_sec)}`)),e("div",{style:{display:"flex",gap:"6px",flexWrap:"wrap"}},e("button",{type:"button",className:"nm-btn","data-variant":"primary",disabled:l!==null,onClick:()=>T("start",()=>Eu(a))},l==="start"?"Iniciando...":P?"Reiniciar":"Iniciar Roteador"),P&&e("button",{type:"button",className:"nm-btn",disabled:l!==null,onClick:()=>T("stop",()=>Fu(a))},l==="stop"?"Parando...":"Parar"),e("button",{type:"button",className:"nm-btn",disabled:l!==null||!P,onClick:()=>T("reset",()=>Gi(a))},l==="reset"?"Limpando...":"Resetar Circuitos"),e("button",{type:"button",className:"nm-btn",disabled:l!==null,onClick:()=>T("register",()=>Vi(a))},l==="register"?"Registrando...":"Registrar Goose e Pi"),e("button",{type:"button",className:"nm-btn",disabled:l!==null,onClick:()=>T("discover",()=>Ou(a,{maxModels:80}))},l==="discover"?"Testando 4 APIs...":"Descobrir e Testar (4 APIs)"),e("button",{type:"button",className:"nm-btn",disabled:l!==null,onClick:()=>T("launchagent",()=>Lu(a))},l==="launchagent"?"Instalando...":"Auto-Start macOS"),e("button",{type:"button",className:"nm-btn","data-variant":"ghost",onClick:()=>void I()},"Atualizar"))),e("div",{className:"nm-kpi-grid"},e("div",{className:"nm-kpi-card"},e("span",{className:"nm-kpi-label"},"Taxa de sucesso"),e("div",{className:"nm-kpi-val nm-num"},`${(s?.success_rate_pct??100).toFixed(1)}%`),e("div",{className:"nm-num",style:{fontSize:"11px",color:"var(--nm-muted)"}},`${s?.ok_count??0}/${s?.window_size??0} HTTP 200, ${s?.failed_count??0} falhas`)),e("div",{className:"nm-kpi-card"},e("span",{className:"nm-kpi-label"},"Recupera\xE7\xF5es em voo"),e("div",{className:"nm-kpi-val nm-num"},String(s?.hops_recovered??0)),e("div",{className:"nm-num",style:{fontSize:"11px",color:"var(--nm-muted)"}},`${ge} erro(s) upstream absorvidos`)),e("div",{className:"nm-kpi-card"},e("span",{className:"nm-kpi-label"},"Lat\xEAncia mediana (p50)"),e("div",{className:"nm-kpi-val nm-num"},s!=null&&s.p50_latency_ms?`${(s.p50_latency_ms/1e3).toFixed(2)}s`:"\u2014"),e("div",{className:"nm-num",style:{fontSize:"11px",color:"var(--nm-muted)"}},"Circuit breaker de lat\xEAncia ativo (60s/120s)")),e("div",{className:"nm-kpi-card"},e("span",{className:"nm-kpi-label"},"Circuitos abertos"),e("div",{className:"nm-kpi-val nm-num"},String(K)),e("div",{className:"nm-num",style:{fontSize:"11px",color:"var(--nm-muted)"}},`${Object.keys(V).length} modelo(s), ${Object.keys(ae).length} provedor(es)`))),K>0&&e("div",{className:"nm-surface",style:{padding:"12px 14px",borderColor:"var(--nm-warn-border)",display:"flex",flexDirection:"column",gap:"8px"}},e("div",{style:{fontSize:"12px",fontWeight:600,color:"var(--nm-warn)"}},"Circuit breakers ativos (cooldown 180s)"),e("div",{style:{display:"flex",flexWrap:"wrap",gap:"8px"}},...Object.entries(ae).map(([U,ie])=>e("span",{key:`prov-${U}`,className:"nm-pill nm-num","data-tone":"err",title:ie.reason},`Provedor ${U} (${Math.round(ie.remaining_sec)}s)`)),...Object.entries(V).map(([U,ie])=>e("span",{key:`mod-${U}`,className:"nm-pill nm-num","data-tone":"warn",title:ie.reason},`${ot(U)} (${Math.round(ie.remaining_sec)}s)`)))),r?.discovery_report&&e("div",{className:"nm-surface",style:{padding:"10px 14px",display:"flex",alignItems:"center",justifyContent:"space-between",flexWrap:"wrap",gap:"8px",fontSize:"11.5px"}},e("div",{style:{display:"flex",alignItems:"center",gap:"8px",flexWrap:"wrap"}},e("span",{style:{fontWeight:600,color:"var(--nm-fg)"}},"Cobertura 4 APIs:"),...(r.discovery_report.apis||[]).map(U=>e("span",{key:U.provider,className:"nm-pill nm-num","data-tone":(U.approvedCount||0)>0?"ok":U.online?void 0:"err",style:{fontSize:"10.5px",display:"inline-flex",alignItems:"center",gap:"5px"}},lt(t,{platform:U.platform,groupId:U.provider,size:12,hostUI:o.hostUI}),`${U.platform}: ${U.approvedCount??0} aprov. / ${U.rawCount} cat.`))),e("span",{className:"nm-num",style:{fontSize:"11px",color:"var(--nm-muted)"}},`${r.discovery_report.autoApprovedCount??0} auto, ${r.discovery_report.vipApprovedCount??0} VIP (${hi(r.discovery_report.updatedAt)})`)),e("div",{className:"nm-surface","data-tier-ladder-editor":"true",style:{padding:"12px 14px",display:"flex",flexDirection:"column",gap:"10px",minWidth:0}},e("div",{style:{display:"flex",justifyContent:"space-between",alignItems:"center",flexWrap:"wrap",gap:"6px"}},e("span",{style:{fontSize:"13px",fontWeight:600,color:"var(--nm-fg)"}},"Escadas de failover por tier"),e("span",{style:{fontSize:"11px",color:"var(--nm-muted)"}},"Clique em Editar em qualquer tier para escolher API, modelo e posi\xE7\xE3o (#1 ao \xFAltimo)")),e("div",{style:{display:"flex",flexDirection:"column",gap:"8px",minWidth:0}},$p.map(U=>{var ie;const pe=((ie=r?.tierFallbackGroups)==null?void 0:ie[U.groupKey])||[],q=p[U.alias],oe=d===U.alias,H=v===U.groupKey,ne=D.has(U.groupKey),me=z===U.groupKey;return e("div",{key:U.alias,style:{display:"flex",flexDirection:"column",gap:"8px",padding:"10px 12px",borderRadius:"8px",backgroundColor:"var(--surface-inset, var(--nm-inset))",border:`1px solid ${H?"var(--nm-primary)":"var(--border-primary, var(--nm-border))"}`,minWidth:0}},e("div",{style:{display:"flex",alignItems:"center",justifyContent:"space-between",flexWrap:"wrap",gap:"10px",minWidth:0}},e("div",{style:{display:"flex",flexDirection:"column",gap:"6px",minWidth:0,flex:"1 1 220px"}},e("div",{style:{display:"flex",alignItems:"center",gap:"8px",flexWrap:"wrap"}},e("code",{className:"nm-mono",style:{fontSize:"12px",fontWeight:600,color:"var(--nm-fg)"}},U.alias),e("span",{style:{fontSize:"11px",color:"var(--nm-muted)"}},U.label),U.badge&&e("span",{className:"nm-pill","data-tone":"accent",style:{fontSize:"10px"}},U.badge),ne&&e("span",{className:"nm-pill","data-tone":"ok",style:{fontSize:"10px"}},"Ordem manual")),e("div",{style:{display:"flex",gap:"6px",flexWrap:"wrap",minWidth:0}},pe.length===0?e("span",{style:{fontSize:"11px",color:"var(--nm-muted)"}},"Aguardando Control Plane..."):pe.slice(0,8).map((ue,he)=>{const Ie=!!V[ue.model.toLowerCase()],je=!!ae[ue.provider.toLowerCase()],Oe=Ie||je?"warn":he===0?"ok":void 0,G=ot(ue.model);return e("span",{key:`${U.alias}-${ue.provider}-${ue.model}-${he}`,className:"nm-pill nm-lr-pill-model","data-tone":Oe,style:{fontSize:"10.5px",padding:H?"2px 6px":void 0},title:`${ue.model} (${ue.provider})${Ie?" \u2014 circuito modelo aberto":je?" \u2014 circuito provedor aberto":""}`},lt(t,{model:ue.model,groupId:ue.provider,size:12,hostUI:o.hostUI}),e("span",{className:"nm-lr-pill-text"},`#${he+1} ${G}`),e("span",{style:{opacity:.72,fontSize:"9.5px",flexShrink:0}},`(${vi(ue.provider,y)})`),H&&e("span",{style:{display:"inline-flex",alignItems:"center",gap:"2px",marginLeft:"3px",flexShrink:0}},e("button",{type:"button",disabled:me||he===0,onClick:()=>void B(U.groupKey,pe,he,-1),title:"Subir coloca\xE7\xE3o",style:{background:"transparent",border:"none",color:"inherit",cursor:he===0?"default":"pointer",opacity:he===0?.3:.9,padding:"0 2px",fontSize:"10px"}},"\u25C0"),e("button",{type:"button",disabled:me||he===pe.length-1,onClick:()=>void B(U.groupKey,pe,he,1),title:"Descer coloca\xE7\xE3o",style:{background:"transparent",border:"none",color:"inherit",cursor:he===pe.length-1?"default":"pointer",opacity:he===pe.length-1?.3:.9,padding:"0 2px",fontSize:"10px"}},"\u25B6"),e("button",{type:"button",disabled:me,onClick:()=>void L(U.groupKey,pe,he),title:"Remover deste tier",style:{background:"transparent",border:"none",color:"var(--nm-danger)",cursor:"pointer",padding:"0 2px",fontSize:"11px",fontWeight:700}},"\xD7")))}))),e("div",{style:{display:"flex",alignItems:"center",gap:"6px",flexWrap:"wrap"}},q&&e("span",{className:"nm-pill nm-num","data-tone":q.ok?"ok":"err",style:{fontSize:"10.5px"}},q.ok?`${ot(q.actualModel||"OK")} (hop ${q.hop}, ${q.latencyMs}ms)`:`HTTP ${q.status||"erro"}`),ne&&e("button",{type:"button",className:"nm-btn","data-variant":"ghost",disabled:me,onClick:()=>void M(U.groupKey),style:{fontSize:"10.5px",padding:"4px 8px"}},"Voltar p/ Auto"),e("button",{type:"button",className:"nm-btn","data-variant":H?"primary":void 0,onClick:()=>f(H?null:U.groupKey),style:{fontSize:"11px",padding:"4px 10px"}},H?"Concluir":"Editar"),e("button",{type:"button",className:"nm-btn",disabled:!P||oe,onClick:()=>void E(U.alias),style:{fontSize:"11px",padding:"4px 10px"}},oe?"Testando...":"Testar"))),H&&e("div",{style:{display:"flex",flexWrap:"wrap",alignItems:"center",gap:"8px",paddingTop:"8px",borderTop:"1px dashed var(--border-primary, var(--nm-border))",minWidth:0}},e("select",{className:"nm-select",value:x,onChange:ue=>S(String(ue.target.value)),title:"API / Provedor",style:{backgroundColor:"var(--bg-panel, var(--nm-surface))",border:"1px solid var(--border-primary, var(--nm-border))",color:"var(--text-primary, var(--nm-fg))",borderRadius:"6px",padding:"5px 8px",fontSize:"11.5px",maxWidth:"100%"}},y.map(ue=>e("option",{key:ue.id,value:ue.id},ue.label))),e("select",{className:"nm-select",value:h,onChange:ue=>N(String(ue.target.value)),title:"Modelo do cat\xE1logo desta API",style:{backgroundColor:"var(--bg-panel, var(--nm-surface))",border:"1px solid var(--border-primary, var(--nm-border))",color:"var(--text-primary, var(--nm-fg))",borderRadius:"6px",padding:"5px 8px",fontSize:"11.5px",flex:"1 1 180px",minWidth:0,maxWidth:"100%"}},R.map(ue=>e("option",{key:ue,value:ue},ue))),e("input",{type:"text",className:"nm-input",placeholder:"ou digite ID exato do modelo...",value:b,onChange:ue=>C(String(ue.target.value)),style:{backgroundColor:"var(--bg-panel, var(--nm-surface))",border:"1px solid var(--border-primary, var(--nm-border))",color:"var(--text-primary, var(--nm-fg))",borderRadius:"6px",padding:"5px 8px",fontSize:"11.5px",flex:"1 1 160px",minWidth:0,maxWidth:"100%"}}),e("select",{className:"nm-select",value:k,onChange:ue=>A(String(ue.target.value)),title:"Posi\xE7\xE3o na escada",style:{backgroundColor:"var(--bg-panel, var(--nm-surface))",border:"1px solid var(--border-primary, var(--nm-border))",color:"var(--text-primary, var(--nm-fg))",borderRadius:"6px",padding:"5px 8px",fontSize:"11.5px"}},[{v:"0",label:"#1 (Primeiro)"},...Array.from({length:Math.max(4,pe.length)},(ue,he)=>({v:String(he+1),label:`#${he+2}`})),{v:"last",label:"\xDAltimo"}].map(ue=>e("option",{key:ue.v,value:ue.v},ue.label))),e("button",{type:"button",className:"nm-btn","data-variant":"primary",disabled:me,onClick:()=>void X(U.groupKey,pe),style:{fontSize:"11px",padding:"5px 12px"}},me?"Salvando...":"+ Adicionar na Posi\xE7\xE3o")))}))),e("div",{className:"nm-surface",style:{padding:"12px 14px",display:"flex",flexDirection:"column",gap:"8px",minWidth:0}},e("div",{style:{display:"flex",justifyContent:"space-between",alignItems:"center",flexWrap:"wrap",gap:"6px"}},e("span",{style:{fontSize:"13px",fontWeight:600,color:"var(--nm-fg)"}},"\xDAltimas requisi\xE7\xF5es no roteador"),te.length>0&&e("span",{className:"nm-num",style:{fontSize:"11px",color:"var(--nm-muted)"}},`Erros absorvidos: ${te.slice(0,3).map(([U,ie])=>`${U} (${ie}\xD7)`).join(", ")}`)),de.length===0?e("div",{style:{fontSize:"12px",color:"var(--nm-muted)",padding:"12px 0"}},"Nenhuma requisi\xE7\xE3o registrada ainda em router-telemetry.jsonl."):e(t.Fragment,null,e("div",{className:"nm-lr-table-wrap"},e("table",{className:"nm-lr-table"},e("colgroup",null,e("col",{style:{width:"11%"}}),e("col",{style:{width:"17%"}}),e("col",{style:{width:"30%"}}),e("col",{style:{width:"14%"}}),e("col",{style:{width:"10%"}}),e("col",{style:{width:"8%"}}),e("col",{style:{width:"10%"}})),e("thead",null,e("tr",null,e("th",null,"Hora"),e("th",null,"Tier"),e("th",null,"Modelo real"),e("th",null,"Provedor"),e("th",null,"Hop"),e("th",null,"Estado"),e("th",{className:"nm-lr-num"},"Lat\xEAncia"))),e("tbody",null,de.map((U,ie)=>e("tr",{key:`${U.ts}-${ie}`},e("td",{className:"nm-num",style:{color:"var(--nm-muted)"}},hi(U.ts)),e("td",{className:"nm-mono",style:{color:"var(--nm-fg)"},title:U.requested_model},U.requested_model),e("td",{title:U.actual_model||"\u2014"},e("div",{style:{display:"flex",alignItems:"center",gap:"6px",minWidth:0}},U.actual_model&&lt(t,{model:U.actual_model,groupId:U.provider||void 0,size:13,hostUI:o.hostUI}),e("span",{style:{overflow:"hidden",textOverflow:"ellipsis",color:"var(--nm-fg-secondary)"}},U.actual_model?ot(U.actual_model):"\u2014"))),e("td",{style:{color:"var(--nm-muted)"}},vi(U.provider,y)),e("td",null,e("span",{className:"nm-pill nm-num","data-tone":U.hop>0?"warn":"ok",style:{fontSize:"10.5px"}},U.sticky_attempt&&U.sticky_attempt>0?`sticky #${U.sticky_attempt}`:`hop ${U.hop}`)),e("td",null,e("span",{className:"nm-pill nm-num","data-tone":U.status===200?"ok":"err",style:{fontSize:"10.5px"}},String(U.status))),e("td",{className:"nm-lr-num",style:{color:"var(--nm-muted)"}},`${U.latency_ms}ms`)))))),e("div",{className:"nm-lr-cards"},de.map((U,ie)=>e("div",{key:`card-${U.ts}-${ie}`,className:"nm-lr-card"},e("div",{style:{display:"flex",justifyContent:"space-between",alignItems:"center",gap:"8px"}},e("div",{style:{display:"flex",alignItems:"center",gap:"6px",minWidth:0}},U.actual_model&&lt(t,{model:U.actual_model,groupId:U.provider||void 0,size:14,hostUI:o.hostUI}),e("span",{style:{fontSize:"12px",fontWeight:600,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"},title:U.actual_model||U.requested_model},U.actual_model?ot(U.actual_model):U.requested_model)),e("span",{className:"nm-pill nm-num","data-tone":U.status===200?"ok":"err",style:{fontSize:"10px"}},String(U.status))),e("div",{style:{display:"flex",justifyContent:"space-between",gap:"8px",fontSize:"11px",color:"var(--nm-muted)",flexWrap:"wrap"}},e("span",{className:"nm-mono"},U.requested_model),e("span",{className:"nm-num"},`${vi(U.provider,y)} / hop ${U.hop} / ${U.latency_ms}ms / ${hi(U.ts)}`))))))))}}const Xt={ok:"#22c55e",warn:"#f59e0b",error:"#ef4444"};function ao(a){const t=String(a||"").toLowerCase();return t==="healthy"||t==="ok"?"ok":t==="warning"||t==="degraded"?"warn":t==="critical"||t==="error"?"error":"neutral"}function yi(a){const t=String(a||"").toLowerCase();return t==="healthy"||t==="ok"?"Saud\xE1vel":t==="warning"||t==="degraded"?"Alerta":t==="critical"||t==="error"?"Cr\xEDtico":"Sem amostra"}function Fp(a){return a==="live"||a==="local_bench"?"ok":a==="stale"?"warn":a==="error"?"error":"neutral"}function Op(a){return a==="live"?"Ao vivo":a==="local_bench"?"Benchmark local":a==="stale"?"Em cache":a==="error"?"Erro":"Sem dados"}function Ro(a){return a==="ok"?Xt.ok:a==="warn"?Xt.warn:a==="error"?Xt.error:"var(--text-secondary)"}const qo={backgroundColor:"var(--bg-panel)",border:"1px solid var(--border-primary)",borderRadius:"16px",padding:"12px 14px",fontFamily:"inherit"},Pa={fontVariantNumeric:"tabular-nums",fontFamily:"inherit"};function gd(a,t){const e=t&&typeof t=="object"?Object.values(t).filter(Boolean):[];let o=null,n=0;for(const l of e)if(l!=null&&l.testedAt){const c=Date.parse(l.testedAt);Number.isFinite(c)&&c>n&&(n=c,o=l.testedAt)}if(!a)return e.length>0?{status:"local_bench",fetched_at:o}:{status:"empty",fetched_at:null};const r=[a.models,a.snapshot,a.matrix,a.errors],i=r.find(l=>l.status==="live");if(i)return{status:"live",fetched_at:i.fetched_at,http_status:i.http_status};const s=r.find(l=>l.status==="stale");if(s)return{status:"stale",fetched_at:s.fetched_at,error:s.error,http_status:s.http_status};const u=r.find(l=>l.status==="error");return u?{status:"error",fetched_at:u.fetched_at,error:u.error,http_status:u.http_status}:e.length>0?{status:"local_bench",fetched_at:o||a.models.fetched_at||a.snapshot.fetched_at}:{status:"empty",fetched_at:a.models.fetched_at||a.snapshot.fetched_at}}function fd(a){const t=a.react,e=t.createElement;function o(l){const c=Ro(l.tone);return e("span",{title:l.title,style:{display:"inline-flex",alignItems:"center",gap:"5px",padding:"2px 8px",borderRadius:"999px",fontSize:"11px",fontWeight:600,lineHeight:"16px",color:c,backgroundColor:"var(--affordance-subtle)",border:`1px solid ${l.tone==="neutral"?"var(--border-primary)":c}`,whiteSpace:"nowrap",...Pa}},e("span",{style:{width:"6px",height:"6px",borderRadius:"50%",backgroundColor:c,flexShrink:0}}),l.label)}function n(l){const{aggStatus:c}=l,p=Fp(c.status);return e("div",{"data-quality-status-bar":"true",className:"ui-card",style:{...qo,display:"flex",flexDirection:"column",gap:"10px"}},e("div",{style:{display:"flex",alignItems:"center",justifyContent:"space-between",flexWrap:"wrap",gap:"10px"}},e("div",{style:{display:"flex",alignItems:"center",gap:"8px",flexWrap:"wrap"}},e("span",{style:{fontSize:"14px",fontWeight:600,color:"var(--text-primary)"}},"Qualidade do gateway"),e(o,{tone:p,label:Op(c.status),title:c.error||(c.status==="local_bench"?"Fonte: benchmark local de tool-calling (channel-monitor-v2 indispon\xEDvel via token MCP)":"Fonte: /api/v1/channel-monitor-v2")}),e("span",{"data-quality-summary-meta":"true",title:c.status==="local_bench"?"Fonte: benchmark local de tool-calling":"Fonte: /api/v1/channel-monitor-v2",style:{fontSize:"11.5px",color:"var(--text-secondary)",...Pa}},`${l.measuredCount} ${l.measuredCount===1?"modelo medido":"modelos medidos"}, \xFAltima medi\xE7\xE3o ${l.lastMeasuredIso?fn(l.lastMeasuredIso):"nunca"}, ${l.approvedCount} aprovados e ${l.rejectedCount} reprovados`)),e("div",{style:{display:"flex",alignItems:"center",gap:"6px",flexWrap:"wrap"}},e("div",{role:"group","aria-label":"Per\xEDodo",style:{display:"inline-flex",flexWrap:"nowrap",overflowX:"auto",maxWidth:"100%",backgroundColor:"var(--surface-inset)",border:"1px solid var(--border-primary)",borderRadius:"8px",padding:"2px",gap:"2px"}},os.map(m=>{const d=l.range===m.value;return e("button",{key:m.value,type:"button","data-range":m.value,"data-active":d?"true":"false",onClick:()=>l.onChangeRange(m.value),style:{fontFamily:"inherit",fontSize:"11px",fontWeight:d?600:500,padding:"4px 8px",borderRadius:"6px",border:"none",cursor:"pointer",whiteSpace:"nowrap",backgroundColor:d?"var(--affordance-selected)":"transparent",color:d?"var(--text-primary)":"var(--text-secondary)"}},m.label)})),l.platforms.length>0&&e("select",{"aria-label":"Filtrar plataforma",value:l.platform,onChange:m=>l.onChangePlatform(String(m.target.value)),style:{fontFamily:"inherit",fontSize:"11px",padding:"5px 8px",borderRadius:"8px",backgroundColor:"var(--surface-inset)",color:"var(--text-primary)",border:"1px solid var(--border-primary)"}},e("option",{value:"all"},"Todas plataformas"),l.platforms.map(m=>e("option",{key:m.value,value:m.value},m.label||m.value))),e("button",{type:"button","data-quality-measure-now":"true",disabled:l.measuring,onClick:l.onMeasureNow,style:{fontFamily:"inherit",fontSize:"11.5px",fontWeight:600,padding:"5px 11px",borderRadius:"8px",border:"1px solid var(--affordance-accent-prominent, var(--border-primary))",backgroundColor:"var(--affordance-accent-prominent, var(--affordance-selected))",color:"var(--text-on-accent, var(--text-primary))",cursor:l.measuring?"not-allowed":"pointer",opacity:l.measuring?.65:1,whiteSpace:"nowrap"}},l.measuring?l.measureProgress||"Medindo...":"Medir agora"),e("button",{type:"button",disabled:l.loading||l.measuring,onClick:l.onRefresh,style:{fontFamily:"inherit",fontSize:"11px",fontWeight:500,padding:"5px 10px",borderRadius:"8px",border:"1px solid var(--border-primary)",backgroundColor:"var(--affordance-subtle)",color:"var(--text-primary)",cursor:l.loading||l.measuring?"not-allowed":"pointer"}},l.loading?"Atualizando...":"Atualizar"))),c.error&&e("div",{"data-quality-error-banner":"true",style:{fontSize:"11.5px",color:c.status==="stale"?Xt.warn:Xt.error,backgroundColor:"var(--surface-inset)",border:`1px solid ${c.status==="stale"?Xt.warn:Xt.error}`,borderRadius:"8px",padding:"7px 10px"}},c.status==="stale"?`Exibindo \xFAltimo snapshot em cache (${fn(c.fetched_at)}) \u2014 falha ao atualizar: ${c.error}`:`N\xE3o foi poss\xEDvel carregar channel-monitor-v2: ${c.error}`))}function r(l){var c,p,m,d,g,y,v,f,x;const S=(c=l.snapshot)==null?void 0:c.data,h=S?.metrics,N=S?.health,b=!!h&&typeof h?.success_rate=="number"&&(h.success_rate>0||typeof h.error_rate=="number"&&h.error_rate>0||h.request_count>0),C=Object.values(l.qualityBench||{}).filter(Boolean),k=!b&&C.length>0,A=C.filter(w=>w.online&&w.toolCallOk).length,z=C.length>0?A/C.length*100:null,_=C.map(w=>w.latencyMs).filter(w=>typeof w=="number"&&Number.isFinite(w)&&w>0).sort((w,B)=>w-B),F=_.length>0?_[Math.floor(_.length*.5)]:null,R=_.length>0?_[Math.min(_.length-1,Math.floor(_.length*.95))]:null,I=C.length>0?Math.round(C.reduce((w,B)=>w+(Number(B.qualityScore)||0),0)/C.length):null,T=z===null?"neutral":z>=80?"ok":z>=50?"warn":"error",E=[{label:"Disponibilidade",value:b?Ur(h?.success_rate):k&&z!==null?`${z.toFixed(1)}%`:"\u2014",sub:b?`Erro: ${Rr(h?.error_rate)}`:k?`${A}/${C.length} aprovados (benchmark local)`:"Sem amostras no per\xEDodo",tone:b?ao(N?.error_rate):T},{label:"TTFT p50 / p95",value:h?`${ht((p=h.ttft)==null?void 0:p.p50_ms)} / ${ht((m=h.ttft)==null?void 0:m.p95_ms)}`:"\u2014",sub:((d=h?.ttft)==null?void 0:d.avg_ms)!==null&&((g=h?.ttft)==null?void 0:g.avg_ms)!==void 0?`M\xE9dia: ${ht(h.ttft.avg_ms)}`:k?"Indispon\xEDvel via token MCP":"Primeiro token",tone:ao(N?.ttft)},{label:"Dura\xE7\xE3o p50 / p95",value:h?`${ht((y=h.duration)==null?void 0:y.p50_ms)} / ${ht((v=h.duration)==null?void 0:v.p95_ms)}`:k&&F!==null?`${ht(F)} / ${ht(R)}`:"\u2014",sub:((f=h?.duration)==null?void 0:f.avg_ms)!==null&&((x=h?.duration)==null?void 0:x.avg_ms)!==void 0?`M\xE9dia: ${ht(h.duration.avg_ms)}`:k?"Lat\xEAncia do benchmark local":"Resposta completa"},{label:"Sa\xFAde geral",value:typeof N?.score=="number"?`${Math.round(N.score)}/100`:k&&I!==null?`${I}/100`:yi(N?.overall),sub:S!=null&&S.coverage&&typeof S.coverage.aggregation_lag_seconds=="number"?`Atraso de agrega\xE7\xE3o: ${S.coverage.aggregation_lag_seconds}s`:k?"Score m\xE9dio (benchmark local)":"Monitor de canais",tone:b?ao(N?.overall):T}];return e("div",{"data-quality-kpi-strip":"true",style:{display:"grid",gridTemplateColumns:"repeat(auto-fit, minmax(150px, 1fr))",gap:"12px"}},E.map(w=>e("div",{key:w.label,className:"ui-card",style:{...qo,borderLeft:w.tone&&w.tone!=="neutral"?`3px solid ${Ro(w.tone)}`:"1px solid var(--border-primary)",display:"flex",flexDirection:"column",gap:"4px"}},e("span",{style:{display:"inline-flex",alignItems:"center",gap:"6px",fontSize:"11.5px",fontWeight:500,color:"var(--text-secondary)"}},w.tone&&w.tone!=="neutral"?e("span",{style:{width:"6px",height:"6px",borderRadius:"50%",backgroundColor:Ro(w.tone),flexShrink:0}}):null,w.label),e("div",{style:{fontSize:"17px",fontWeight:700,color:"var(--text-primary)",...Pa}},w.value),e("span",{style:{fontSize:"11px",color:"var(--text-secondary)",...Pa}},w.sub))))}function i(l){return e("div",{"data-quality-models-table":"true",className:"ui-card",style:{...qo,display:"flex",flexDirection:"column",gap:"10px"}},e("div",{style:{display:"flex",alignItems:"center",justifyContent:"space-between",flexWrap:"wrap",gap:"8px"}},e("span",{style:{fontSize:"13px",fontWeight:600,color:"var(--text-primary)"}},`Modelos (${l.rows.length})`),e("span",{style:{fontSize:"11px",color:"var(--text-secondary)"}},"Disponibilidade e lat\xEAncia do gateway com benchmark local de tool-calling")),l.rows.length===0?e("div",{"data-quality-empty-state":"true",style:{display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",gap:"10px",padding:"24px 16px",borderRadius:"12px",backgroundColor:"var(--surface-inset)",border:"1px dashed var(--border-primary)",textAlign:"center"}},e("span",{style:{fontSize:"13px",fontWeight:500,color:"var(--text-primary)"}},"Nenhuma medi\xE7\xE3o ainda. Medir agora leva ~1 min."),e("button",{type:"button","data-quality-empty-measure":"true",disabled:l.measuring,onClick:l.onMeasureNow,style:{fontFamily:"inherit",fontSize:"12px",fontWeight:600,padding:"6px 14px",borderRadius:"8px",border:"1px solid var(--affordance-accent-prominent, var(--border-primary))",backgroundColor:"var(--affordance-accent-prominent, var(--affordance-selected))",color:"var(--text-on-accent, var(--text-primary))",cursor:l.measuring?"not-allowed":"pointer"}},l.measuring?l.measureProgress||"Medindo...":"Medir agora")):e("div",{style:{overflowX:"auto"}},e("table",{style:{width:"100%",borderCollapse:"collapse",fontSize:"12px",...Pa}},e("thead",null,e("tr",{style:{textAlign:"left",color:"var(--text-secondary)",borderBottom:"1px solid var(--border-primary)"}},["Modelo","Canal","Score","Disponibilidade","TTFT p50 / p95","Dura\xE7\xE3o p50 / p95","Erros","Tool-calling"].map(c=>e("th",{key:c,style:{padding:"7px 8px",fontWeight:600,fontSize:"11px",whiteSpace:"nowrap"}},c)))),e("tbody",null,l.rows.map(c=>{const p=ao(c.healthBand),m=c.bench,d=m?m.toolCallOk&&m.online?"ok":m.online||m.errorKind==="auth_error"?"warn":"error":"neutral",g=m?m.errorKind==="auth_error"?"Sem chave local":m.toolCallOk?`OK (${m.qualityScore}/100)`:`Falha (${m.qualityScore}/100)`:"Sem bench",y=typeof m?.qualityScore=="number"?Math.max(0,Math.min(100,Math.round(m.qualityScore))):typeof c.healthScore=="number"?Math.max(0,Math.min(100,Math.round(c.healthScore))):typeof c.availabilityPct=="number"?Math.max(0,Math.min(100,Math.round(c.availabilityPct))):null,v=y===null?"neutral":y>=80?"ok":y>=50?"warn":"error";return e("tr",{key:c.key,style:{borderBottom:"1px solid var(--border-primary)"}},e("td",{style:{padding:"8px",fontWeight:500,color:"var(--text-primary)",whiteSpace:"nowrap"}},c.model),e("td",{style:{padding:"8px",color:"var(--text-secondary)",whiteSpace:"nowrap"}},c.platform||"\u2014"),e("td",{style:{padding:"8px",whiteSpace:"nowrap",minWidth:"116px"}},e("div",{style:{display:"flex",alignItems:"center",gap:"8px"}},e("div",{"data-quality-score-bar":"true",style:{width:"64px",height:"5px",borderRadius:"999px",backgroundColor:"var(--surface-inset)",overflow:"hidden",flexShrink:0}},y!==null&&e("div",{style:{width:`${Math.max(4,y)}%`,height:"100%",borderRadius:"999px",backgroundColor:Ro(v)}})),e("span",{style:{fontSize:"11.5px",fontWeight:600,color:"var(--text-primary)"}},y!==null?`${y}`:"\u2014"))),e("td",{style:{padding:"8px",whiteSpace:"nowrap"}},e("div",{style:{display:"inline-flex",alignItems:"center",gap:"6px"}},e("span",{style:{fontWeight:600,color:"var(--text-primary)"}},c.availabilityPct!==null?`${c.availabilityPct.toFixed(1)}%`:"\u2014"),c.hasGatewayData&&e(o,{tone:p,label:c.healthScore!==null?`${Math.round(c.healthScore)}`:yi(c.healthBand)}))),e("td",{style:{padding:"8px",color:"var(--text-primary)",whiteSpace:"nowrap"}},`${ht(c.ttftP50Ms)} / ${ht(c.ttftP95Ms)}`),e("td",{style:{padding:"8px",color:"var(--text-secondary)",whiteSpace:"nowrap"}},c.durationP50Ms!==null||c.durationP95Ms!==null?`${ht(c.durationP50Ms)} / ${ht(c.durationP95Ms)}`:typeof m?.latencyMs=="number"&&m.latencyMs>0?`${ht(m.latencyMs)} (bench)`:"\u2014"),e("td",{style:{padding:"8px",color:c.errorRatePct!==null&&c.errorRatePct>=5?Xt.error:c.errorRatePct!==null&&c.errorRatePct>0?Xt.warn:"var(--text-secondary)",whiteSpace:"nowrap"}},c.errorRatePct!==null?`${c.errorRatePct.toFixed(2)}%`:"\u2014"),e("td",{style:{padding:"8px",whiteSpace:"nowrap"}},e(o,{tone:d,label:g,title:m?`${m.errorMsg||"Tool-calling verificado"} (${fn(m.testedAt)})`:"Execute o benchmark local na aba Ranking ou Autopiloto"})))})))))}function s(l){var c;const p=us((c=l.matrixState)==null?void 0:c.data);return e("div",{"data-quality-matrix":"true",className:"ui-card",style:{...qo,display:"flex",flexDirection:"column",gap:"10px"}},e("div",{style:{display:"flex",alignItems:"center",justifyContent:"space-between",flexWrap:"wrap",gap:"8px"}},e("span",{style:{fontSize:"13px",fontWeight:600,color:"var(--text-primary)"}},"Matriz Canal \xD7 Modelo"),e("div",{style:{display:"inline-flex",gap:"4px"}},[{id:"platform_model",label:"Plataforma \xD7 Modelo"},{id:"platform_group_model",label:"Canal/Grupo \xD7 Modelo"}].map(m=>{const d=l.groupBy===m.id;return e("button",{key:m.id,type:"button",onClick:()=>l.onChangeGroupBy(m.id),style:{fontFamily:"inherit",fontSize:"11px",fontWeight:d?600:500,padding:"4px 8px",borderRadius:"6px",border:"1px solid var(--border-primary)",backgroundColor:d?"var(--affordance-selected)":"transparent",color:d?"var(--text-primary)":"var(--text-secondary)",cursor:"pointer"}},m.label)}))),p.channels.length===0||p.models.length===0?e("div",{style:{fontSize:"12px",color:"var(--text-secondary)",padding:"10px 0"}},"Sem combina\xE7\xF5es canal \xD7 modelo registradas neste per\xEDodo."):e("div",{style:{overflowX:"auto"}},e("table",{style:{width:"100%",borderCollapse:"separate",borderSpacing:"4px",fontSize:"11.5px",...Pa}},e("thead",null,e("tr",null,e("th",{style:{textAlign:"left",padding:"6px 8px",color:"var(--text-secondary)",fontWeight:600}},"Canal"),p.models.map(m=>e("th",{key:m,style:{textAlign:"center",padding:"6px 8px",color:"var(--text-secondary)",fontWeight:600,whiteSpace:"nowrap"}},m)))),e("tbody",null,p.channels.map(m=>e("tr",{key:m},e("td",{style:{padding:"6px 8px",fontWeight:600,color:"var(--text-primary)",whiteSpace:"nowrap"}},m),p.models.map(d=>{var g,y,v,f,x,S,h,N;const b=(g=p.cells[m])==null?void 0:g[d];if(!b)return e("td",{key:`${m}::${d}`,style:{textAlign:"center",padding:"6px 8px",borderRadius:"8px",backgroundColor:"var(--surface-inset)",color:"var(--text-secondary)"}},"\u2014");const C=ao((y=b.health)==null?void 0:y.overall),k=C==="neutral"?"var(--border-primary)":Ro(C);return e("td",{key:`${m}::${d}`,title:`${m} / ${d} \u2014 Sa\xFAde: ${yi((v=b.health)==null?void 0:v.overall)}`,style:{textAlign:"center",padding:"6px 8px",borderRadius:"8px",backgroundColor:"var(--surface-inset)",border:`1px solid ${k}`,whiteSpace:"nowrap"}},e("div",{style:{fontWeight:600,color:"var(--text-primary)"}},Ur((f=b.metrics)==null?void 0:f.success_rate)),e("div",{style:{fontSize:"10.5px",color:"var(--text-secondary)"}},`p50 ${ht(((S=(x=b.metrics)==null?void 0:x.ttft)==null?void 0:S.p50_ms)??((N=(h=b.metrics)==null?void 0:h.duration)==null?void 0:N.p50_ms))}`))})))))))}function u(l){var c,p;const m=((p=(c=l.errorsState)==null?void 0:c.data)==null?void 0:p.items)||[];return e("div",{"data-quality-errors":"true",className:"ui-card",style:{...qo,display:"flex",flexDirection:"column",gap:"8px"}},e("div",{style:{display:"flex",alignItems:"center",justifyContent:"space-between",flexWrap:"wrap",gap:"6px"}},e("span",{style:{fontSize:"13px",fontWeight:600,color:"var(--text-primary)"}},`Erros recentes (${m.length})`),e("span",{style:{fontSize:"11px",color:"var(--text-secondary)"}},"Taxonomia do monitor de canais")),m.length===0?e("div",{style:{fontSize:"12px",color:"var(--text-secondary)",padding:"8px 0"}},"Nenhum erro registrado no per\xEDodo."):e("div",{style:{display:"flex",flexDirection:"column",gap:"6px"}},m.map(d=>e("div",{key:d.category,style:{display:"flex",alignItems:"center",justifyContent:"space-between",flexWrap:"wrap",gap:"8px",padding:"7px 10px",borderRadius:"8px",backgroundColor:"var(--surface-inset)",border:"1px solid var(--border-primary)",opacity:d.ignored?.65:1,...Pa}},e("div",{style:{display:"flex",alignItems:"center",gap:"8px",flexWrap:"wrap"}},e("span",{style:{fontSize:"12px",fontWeight:600,color:"var(--text-primary)"}},d.category),d.ignored&&e(o,{tone:"neutral",label:"Ignorado no score"}),d.details&&d.details.length>0&&e("span",{style:{fontSize:"11px",color:"var(--text-secondary)"}},d.details.slice(0,2).map(g=>[g.platform,g.model,g.status_code?`HTTP ${g.status_code}`:null].filter(Boolean).join(" \u2014 ")).filter(Boolean).join(", "))),e("div",{style:{display:"flex",alignItems:"center",gap:"8px"}},d.count>0&&e("span",{style:{fontSize:"11px",color:"var(--text-secondary)"}},`${d.count}\xD7`),e("span",{style:{fontSize:"12px",fontWeight:600,color:d.ignored?"var(--text-secondary)":Xt.error}},Rr(d.rate)))))))}return function(l){const[c,p]=t.useState("24h"),[m,d]=t.useState("all"),[g,y]=t.useState("platform_model"),[v,f]=t.useState(!1),[x,S]=t.useState(!1),[h,N]=t.useState(null),[b,C]=t.useState(()=>l.initialBundle??null),k=t.useCallback(async()=>{if(!(l.initialBundle&&!l.token&&!l.loadToken)){f(!0);try{let I=String(l.token||"").trim();!I&&typeof l.loadToken=="function"&&(I=String(await l.loadToken()||"").trim());const T={range:c,...m!=="all"?{platforms:[m]}:{}},E=await Dr(a,I,T,g);C(E)}finally{f(!1)}}},[c,m,g,l.token]),A=t.useCallback(async()=>{var I,T;if(!x){S(!0),N("Medindo...");try{typeof l.onMeasureNow=="function"?await l.onMeasureNow(E=>N(E)):(I=l.onNotify)==null||I.call(l,{type:"info",text:"Medi\xE7\xE3o local indispon\xEDvel neste contexto."}),await k()}catch(E){(T=l.onNotify)==null||T.call(l,{type:"error",text:`Erro ao medir modelos: ${E?.message||"falha inesperada"}`})}finally{S(!1),N(null)}}},[x,l.onMeasureNow,l.onNotify,k]);t.useEffect(()=>{l.initialBundle||k()},[k,l.initialBundle]);const z=t.useMemo(()=>{var I,T,E,w;const B=((T=(I=b?.dimensions)==null?void 0:I.data)==null?void 0:T.platforms)||[];return B.length>0?B.map(L=>({value:L.value,label:L.label||L.value})):Array.from(new Set((((w=(E=b?.models)==null?void 0:E.data)==null?void 0:w.items)||[]).map(L=>L.platform).filter(Boolean))).map(L=>({value:L,label:L}))},[b]),_=t.useMemo(()=>{var I,T;return ss((T=(I=b?.models)==null?void 0:I.data)==null?void 0:T.items,l.qualityBench)},[b,l.qualityBench]),F=t.useMemo(()=>gd(b,l.qualityBench),[b,l.qualityBench]),R=t.useMemo(()=>{let I=0,T=0,E=0,w=F.fetched_at||null;if(w){const B=Date.parse(w);Number.isFinite(B)&&(E=B)}for(const B of _){const L=B.bench;if(L!=null&&L.testedAt){const X=Date.parse(L.testedAt);Number.isFinite(X)&&X>E&&(E=X,w=L.testedAt)}if(L)L.online&&L.toolCallOk?I+=1:T+=1;else{const X=ao(B.healthBand);X==="ok"?I+=1:X==="error"&&(T+=1)}}return{measuredCount:_.length,approvedCount:I,rejectedCount:T,lastMeasuredIso:w}},[_,F.fetched_at]);return e("div",{"data-quality-tab":"true",style:{display:"flex",flexDirection:"column",gap:"12px",fontFamily:"inherit"}},e(n,{range:c,onChangeRange:p,platform:m,platforms:z,onChangePlatform:d,loading:v,measuring:x,measureProgress:h,onMeasureNow:()=>void A(),onRefresh:()=>void k(),aggStatus:F,measuredCount:R.measuredCount,approvedCount:R.approvedCount,rejectedCount:R.rejectedCount,lastMeasuredIso:R.lastMeasuredIso}),e(r,{snapshot:b?.snapshot??null,qualityBench:l.qualityBench}),e(i,{rows:_,modelsState:b?.models??null,measuring:x,measureProgress:h,onMeasureNow:()=>void A()}),e(s,{matrixState:b?.matrix??null,groupBy:g,onChangeGroupBy:y}),e(u,{errorsState:b?.errors??null}))}}const zn=[{id:"ranking",label:"Ranking",title:"Ranking de modelos",description:"Compara disponibilidade, lat\xEAncia, custo e qualidade dos modelos dispon\xEDveis para escolha autom\xE1tica."},{id:"router",label:"Roteador local",title:"Roteador local",description:"Gerencia os tiers locais, cobertura das APIs, circuit breakers e registros recentes de failover."},{id:"autopilot",label:"Autopiloto e VIP",title:"Autopiloto e VIP",description:"Controla a troca autom\xE1tica em caso de falha, prote\xE7\xE3o priorit\xE1ria dos agentes VIP e quarentenas ativas."}];function vd(a,t){var e;const o=a.createElement,n=(e=t.hostUI)==null?void 0:e.Tabs,r=Number(t.quarantinesCount),i=Number.isFinite(r)&&r>0?Math.trunc(r):0,s=zn.map(l=>({value:l.id,label:l.id==="autopilot"&&i>0?`${l.label} (${i})`:l.label})),u={display:"flex",alignItems:"center",flexWrap:"nowrap",overflowX:"auto",maxWidth:"100%"};return typeof n=="function"?o("div",{className:"nm-routing-subnav","data-testid":"routing-subnav","data-host-ui-segmented":"true",style:u},o(n,{value:t.active,items:s,label:"Subse\xE7\xF5es de Roteamento",onValueChange:t.onChange,variant:"segmented"})):o("div",{className:"nm-routing-subnav","data-testid":"routing-subnav","data-host-ui-segmented":"false",style:u},o("div",{className:"nm-segmented",role:"tablist","aria-label":"Subse\xE7\xF5es de Roteamento",style:{display:"inline-flex",flexWrap:"nowrap",whiteSpace:"nowrap",flexShrink:0}},s.map(l=>{const c=t.active===l.value;return o("button",{key:l.value,type:"button",role:"tab",className:"nm-seg-btn","aria-selected":c?"true":"false","data-active":c?"true":"false",onClick:()=>t.onChange(l.value),style:{display:"inline-flex",alignItems:"center",height:"28px",fontFamily:"inherit",fontSize:"12px",lineHeight:1.2,whiteSpace:"nowrap",flexShrink:0}},l.label)})))}function hd(a){const t=a.react,e=t.createElement;return function(o){const[n,r]=t.useState(o.initialSubsection??"ranking"),i=zn.find(u=>u.id===n)??zn[0],s=n==="router"?o.routerElement:n==="autopilot"?o.autopilotElement:o.rankingElement;return e("section",{className:"nm-routing-tab","data-testid":"routing-tab","data-active-subsection":n,style:{display:"flex",flexDirection:"column",gap:"14px",minWidth:0,maxWidth:"100%"}},vd(t,{active:n,onChange:r,quarantinesCount:o.quarantinesCount,hostUI:o.hostUI}),e("header",{className:"nm-routing-sub-header","data-testid":"routing-subsection-header",style:{display:"flex",flexDirection:"column",gap:"2px"}},e("h3",{"data-testid":"routing-subsection-title",style:{margin:0,fontSize:"15px",fontWeight:600,lineHeight:"20px",color:"var(--text-primary, var(--nm-fg))"}},i.title),e("p",{"data-testid":"routing-subsection-description",style:{margin:0,fontSize:"12.5px",lineHeight:"18px",color:"var(--text-secondary, var(--nm-muted))"}},i.description)),s)}}const Zt=Object.freeze({dark:{ok:"#4cc38a",warn:"#e0a43a",err:"#e5484d"},light:{ok:"#1f9d63",warn:"#b7791f",err:"#d13438"}}),yd=`
[data-overview-tab] {
  --ov-ok: var(--green-11, ${Zt.dark.ok});
  --ov-warn: var(--amber-11, ${Zt.dark.warn});
  --ov-err: var(--red-11, ${Zt.dark.err});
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
    --ov-ok: var(--green-11, ${Zt.light.ok});
    --ov-warn: var(--amber-11, ${Zt.light.warn});
    --ov-err: var(--red-11, ${Zt.light.err});
  }
}

[data-theme="light"] [data-overview-tab],
[data-overview-tab][data-theme="light"] {
  --ov-ok: var(--green-11, ${Zt.light.ok});
  --ov-warn: var(--amber-11, ${Zt.light.warn});
  --ov-err: var(--red-11, ${Zt.light.err});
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
`;function Lp(a,t,e,o){const n=a.createElement,r=Fo(e),i=t?.RelativeTime;return typeof i=="function"&&r!==null?n(i,{timestamp:r}):xn(e,o)}function bd(a,t){return t==="tokens"?a.tokens:t==="requests"?a.requests:a.cost}function xd(a,t){return t==="tokens"?vn(a):t==="requests"?ia(a):za(a)}function Pp(a,t){var e;const o=(e=a?.trend.data)==null?void 0:e.average7d;return o?t==="tokens"?o.avgDailyTokens:t==="requests"?o.avgDailyRequests:o.avgDailyCost:null}function kd(a){const t=a.react,e=t.createElement,o=kn(a);function n(s){var u,l,c,p;const m=((u=s.block)==null?void 0:u.status)??"empty",d=((l=s.block)==null?void 0:l.source)==="cache"&&(m==="live"||m==="empty")?"stale":m,g=d==="live"?"ok":d==="stale"?"warn":d==="error"?"err":"neutral",y=d==="live"?"Ao vivo":d==="stale"?"Em cache":d==="error"?"Erro":"Sem leitura";return e("span",{className:"ov-meta-line","data-block-status":d,"data-block-source":((c=s.block)==null?void 0:c.source)??"none",title:s.sourceLabel},e("span",{className:"ov-meta-status"},e("span",{className:"ov-dot","data-tone":g,"aria-hidden":"true"}),e("span",null,y)),((p=s.block)==null?void 0:p.fetched_at)&&e("span",{className:"ov-num"},Lp(t,o,s.block.fetched_at,s.nowMs)))}const r=mi(t);function i(s){const u=t.useMemo(()=>s.points.length<=s.range?s.points:s.points.slice(-s.range),[s.points,s.range]).map(c=>({id:c.date,label:c.labelShort,value:bd(c,s.metric),isPartialToday:c.isPartialToday,tooltipTitle:c.isPartialToday?`${c.labelShort} (hoje, parcial)`:c.labelShort,tooltipValue:xd(bd(c,s.metric),s.metric),tooltipSub:`${vn(c.tokens)} tokens, ${ia(c.requests)} requisi\xE7\xF5es`})),l=s.avgValue!==null&&Number.isFinite(s.avgValue)&&s.avgValue>0?`m\xE9dia 7d ${xd(s.avgValue,s.metric)}`:void 0;return e(r,{points:u,width:680,height:160,accentColor:"var(--ov-accent)",panelBgColor:"var(--ov-bg-panel)",gridColor:"var(--ov-border)",mutedColor:"var(--ov-fg-ter)",borderStrongColor:"var(--ov-border-strong)",surfaceInsetColor:"var(--ov-surface-inset)",avgValue:s.avgValue,avgLabel:l,ariaLabel:`Curva de ${s.metric} dos \xFAltimos ${s.range} dias`,emptyLabel:"Sem pontos de uso registrados neste per\xEDodo.",wrapperAttr:{"data-overview-chart":"true"}})}return function(s){var u,l,c,p,m,d,g,y;const[v,f]=t.useState(()=>s.initialSnapshot??null),[x,S]=t.useState(()=>s.initialLoading??(!s.initialSnapshot&&!!(s.token||s.loadToken))),[h,N]=t.useState("cost"),[b,C]=t.useState(30),[k,A]=t.useState("group"),z=s.nowMs??Date.now(),_=t.useCallback(async()=>{if(!(s.initialSnapshot&&!s.token&&!s.loadToken)){S(!0);try{let q=String(s.token||"").trim();!q&&typeof s.loadToken=="function"&&(q=String(await s.loadToken()||"").trim());const oe=await vs(a,{token:q,nowMs:s.nowMs,catalogSnapshot:s.catalogSnapshot});f(oe),typeof s.onRefresh=="function"&&s.onRefresh()}finally{S(!1)}}},[s.token,s.loadToken,s.initialSnapshot,s.nowMs,s.catalogSnapshot]);t.useEffect(()=>{if(s.initialSnapshot){f(s.initialSnapshot),S(!!s.initialLoading);return}!s.token&&!s.loadToken||_()},[s.initialSnapshot,s.initialLoading,s.token,_]);const F=x&&!v,R=v?.balance??null,I=v?.trend??null,T=Pp(v,h),E=((u=I?.data)==null?void 0:u.runway.sentence)||"Ainda sem hist\xF3rico para estimar a dura\xE7\xE3o do saldo",w=e("section",{className:"ov-card","data-overview-block":"autonomy"},F?e(t.Fragment,null,e("span",{className:"ov-skel",style:{width:"120px",height:"14px"}}),e("span",{className:"ov-skel",style:{width:"210px",height:"36px"}}),e("span",{className:"ov-skel",style:{width:"68%",height:"16px"}}),e("span",{className:"ov-skel",style:{width:"100%",height:"148px"}})):e(t.Fragment,null,e("div",{className:"ov-hero-top"},e("div",{className:"ov-hero-balance-wrap"},e("span",{className:"ov-hero-kicker"},"Saldo dispon\xEDvel"),R?.status==="error"?e("div",{className:"ov-block-error","data-block-error":"balance"},$a("o saldo",R.error)):e("div",{className:"ov-hero-balance","data-overview-balance":"true"},za(((l=R?.data)==null?void 0:l.balanceUsd)??null)),e("p",{className:"ov-hero-sentence","data-overview-runway":"true"},E)),e("div",{className:"ov-controls-row"},e("div",{className:"ov-seg",role:"group","aria-label":"M\xE9trica da curva"},[{id:"cost",label:"Custo"},{id:"tokens",label:"Tokens"},{id:"requests",label:"Requisi\xE7\xF5es"}].map(q=>e("button",{key:q.id,type:"button",className:"ov-seg-btn","data-metric":q.id,"data-active":h===q.id?"true":"false",onClick:()=>N(q.id)},q.label))),e("div",{className:"ov-seg",role:"group","aria-label":"Janela da curva"},[{id:7,label:"7 dias"},{id:30,label:"30 dias"}].map(q=>e("button",{key:q.id,type:"button",className:"ov-seg-btn","data-range":String(q.id),"data-active":b===q.id?"true":"false",onClick:()=>C(q.id)},q.label))),e("button",{type:"button",className:"ov-refresh-btn",disabled:x,onClick:()=>void _()},x?"Atualizando...":"Atualizar"))),I?.status==="error"?e("div",{className:"ov-block-error","data-block-error":"trend"},$a("a curva de gasto",I.error)):e(i,{points:((c=I?.data)==null?void 0:c.points)||[],metric:h,range:b,avgValue:T}),e("div",{className:"ov-hero-foot"},e(n,{block:I??R,sourceLabel:"NexusMind API",nowMs:z}),((m=(p=I?.data)==null?void 0:p.average7d)==null?void 0:m.hasHistory)&&e("span",{className:"ov-hint"},"M\xE9dia de 7 dias completos (exclui hoje parcial)"),(R?.status==="stale"||I?.status==="stale")&&e("span",{className:"ov-stale-note"},"Exibindo \xFAltimo snapshot em cache enquanto o gateway responde.")))),B=v?.today??null,L=B?.data??null,X=e("section",{className:"ov-today-wrap","data-overview-block":"today"},e("div",{className:"ov-today-head"},e("div",{style:{display:"flex",alignItems:"baseline",gap:"8px",flexWrap:"wrap"}},e("h2",{className:"ov-section-title"},"Hoje"),e("span",{className:"ov-hint"},"Total real do servidor (hoje, parcial)")),e(n,{block:B,sourceLabel:"dashboard/stats",nowMs:z})),F?e("div",{style:{padding:"14px 18px",display:"grid",gridTemplateColumns:"repeat(4, 1fr)",gap:"12px"}},[0,1,2,3].map(q=>e("span",{key:q,className:"ov-skel",style:{height:"54px"}}))):B?.status==="error"?e("div",{style:{padding:"14px 18px"}},e("div",{className:"ov-block-error","data-block-error":"today"},$a("os dados de hoje",B.error))):e("div",{className:"ov-today"},e("div",{className:"ov-today-cell"},e("span",{className:"ov-today-label"},"Gasto at\xE9 agora"),e("span",{className:"ov-today-val"},za(L?.costUsd??null)),L!=null&&L.costDelta.label?e("span",{className:"ov-today-delta","data-tone":L.costDelta.tone},L.costDelta.label):null),e("div",{className:"ov-today-cell"},e("span",{className:"ov-today-label"},"Tokens"),e("span",{className:"ov-today-val"},vn(L?.tokens??null)),L!=null&&L.tokensDelta.label?e("span",{className:"ov-today-delta","data-tone":L.tokensDelta.tone},L.tokensDelta.label):null),e("div",{className:"ov-today-cell"},e("span",{className:"ov-today-label"},"Requisi\xE7\xF5es"),e("span",{className:"ov-today-val"},ia(L?.requests??null)),L!=null&&L.requestsDelta.label?e("span",{className:"ov-today-delta","data-tone":L.requestsDelta.tone},L.requestsDelta.label):null),e("div",{className:"ov-today-cell"},e("span",{className:"ov-today-label"},"At\xE9 o primeiro token"),e("span",{className:"ov-today-val"},hn(L?.ttftMs??null)),e("span",{className:"ov-today-delta","data-tone":"neutral"},"mediana p50")))),M=v?.money??null,P=k==="group"?((d=M?.data)==null?void 0:d.groups)||[]:((g=M?.data)==null?void 0:g.models)||[],V=P.reduce((q,oe)=>Math.max(q,oe.costUsd),0),ae=e("section",{className:"ov-card","data-overview-block":"money"},e("div",{className:"ov-section-head"},e("div",{style:{display:"flex",flexDirection:"column",gap:"2px"}},e("h2",{className:"ov-section-title"},"Para onde vai o dinheiro"),e("span",{className:"ov-hint"},(y=M?.data)!=null&&y.sampleNotice?`\xDAltimos 30 dias (${M.data.sampleNotice})`:"\xDAltimos 30 dias")),e("div",{className:"ov-seg",role:"group","aria-label":"Agrupar gasto"},[{id:"group",label:"Grupo"},{id:"model",label:"Modelo"}].map(q=>e("button",{key:q.id,type:"button",className:"ov-seg-btn","data-money-mode":q.id,"data-active":k===q.id?"true":"false",onClick:()=>A(q.id)},q.label)))),F?e("div",{style:{display:"flex",flexDirection:"column",gap:"12px"}},[0,1,2,3].map(q=>e("span",{key:q,className:"ov-skel",style:{height:"28px"}}))):M?.status==="error"?e("div",{className:"ov-block-error","data-block-error":"money"},$a("a distribui\xE7\xE3o de gasto",M.error)):P.length===0?e("div",{style:{fontSize:"12.5px",color:"var(--ov-fg-ter)",padding:"8px 0"}},"Nenhum gasto registrado nos \xFAltimos 30 dias."):e("div",{className:"ov-bars"},P.slice(0,8).map(q=>{const oe=V>0&&q.costUsd>0?Math.max(3,Math.min(100,q.costUsd/V*100)):0;return e("div",{key:q.id,className:"ov-bar-row","data-money-item":q.name},e("div",{className:"ov-bar-head"},e("span",{className:"ov-bar-name","data-unused":q.unused?"true":"false"},q.name),e("span",{className:"ov-bar-right"},!q.unused&&e("span",{className:"ov-bar-cost"},za(q.costUsd)),e("span",{className:"ov-bar-sub"},q.subtitle))),e("div",{className:"ov-bar-track"},e("div",{className:"ov-bar-fill",style:{width:`${oe.toFixed(1)}%`}})))}))),D=v?.health??null,K=D?.data||[],te=e("section",{className:"ov-card","data-overview-block":"health"},e("div",{className:"ov-section-head"},e("div",{style:{display:"flex",flexDirection:"column",gap:"2px"}},e("h2",{className:"ov-section-title"},"Sa\xFAde dos grupos"),e("span",{className:"ov-hint"},"\xDAltimas 24 horas")),e(n,{block:D,sourceLabel:"channel-monitor-v2",nowMs:z})),F?e("div",{style:{display:"flex",flexDirection:"column",gap:"12px"}},[0,1,2,3].map(q=>e("span",{key:q,className:"ov-skel",style:{height:"30px"}}))):D?.status==="error"?e("div",{className:"ov-block-error","data-block-error":"health"},$a("a sa\xFAde dos grupos",D.error)):K.length===0?e("div",{style:{fontSize:"12.5px",color:"var(--ov-fg-ter)",padding:"8px 0"}},"Sem medi\xE7\xE3o de sa\xFAde ainda"):e("div",{className:"ov-health-list"},K.map(q=>e("div",{key:q.id,className:"ov-health-row","data-health-group":q.name},e("div",{className:"ov-health-main"},e("span",{className:"ov-health-name-wrap"},e("span",{className:"ov-dot","data-tone":q.tone,"aria-hidden":"true"}),e("span",{className:"ov-health-name"},q.name)),e("span",{className:"ov-health-metrics"},e("span",null,Eo(q.availabilityPct,1)),e("span",{style:{color:"var(--ov-fg-ter)"}},hn(q.ttftP50Ms)))),q.cause&&e("div",{className:"ov-health-cause","data-tone":q.tone},q.cause))))),ge=v?.agents??null,de=ge?.data??null,U=(de?.report.agents||[]).filter(q=>q.agent!==pa),ie=U.reduce((q,oe)=>Math.max(q,oe.actual_cost),0),pe=e("section",{className:"ov-card","data-overview-block":"agents"},e("div",{className:"ov-section-head"},e("div",{style:{display:"flex",flexDirection:"column",gap:"2px"}},e("h2",{className:"ov-section-title"},"Gasto por agente"),e("span",{className:"ov-hint"},de!=null&&de.sampleNotice?`Quem do Buzz est\xE1 consumindo o saldo (${de.sampleNotice})`:"Quem do Buzz est\xE1 consumindo o saldo")),e(n,{block:ge,sourceLabel:"usage",nowMs:z})),F?e("span",{className:"ov-skel",style:{height:"72px"}}):ge?.status==="error"?e("div",{className:"ov-block-error","data-block-error":"agents"},$a("o gasto por agente",ge.error)):!(de!=null&&de.hasAttributedAgents)||U.length===0?e("div",{className:"ov-empty-agents","data-agents-empty-state":"true"},e("p",null,e("strong",null,"Os agentes ainda n\xE3o se identificam ao roteador. "),"Ative a identifica\xE7\xE3o para ver o gasto de cada agente aqui e nos KPIs do OrgFy. A sincroniza\xE7\xE3o grava uma chave local por agente; nada muda na sua conta do NexusMind."),e("div",{className:"ov-empty-agents-cta"},e("button",{type:"button",className:"ov-btn-disabled",disabled:!0,"aria-disabled":"true"},"Ativar identifica\xE7\xE3o"),e("span",{className:"ov-hint"},"Aguardando libera\xE7\xE3o"))):e("div",{className:"ov-bars"},U.map(q=>{const oe=ie>0&&q.actual_cost>0?Math.max(3,Math.min(100,q.actual_cost/ie*100)):0;return e("div",{key:q.agent,className:"ov-bar-row","data-agent-row":q.agent},e("div",{className:"ov-bar-head"},e("span",{className:"ov-bar-name"},q.agent),e("span",{className:"ov-bar-right"},e("span",{className:"ov-bar-cost"},za(q.actual_cost)),e("span",{className:"ov-bar-sub"},`${ia(q.requests)} ${q.requests===1?"requisi\xE7\xE3o":"requisi\xE7\xF5es"}`))),e("div",{className:"ov-bar-track"},e("div",{className:"ov-bar-fill",style:{width:`${oe.toFixed(1)}%`}})))})));return e("div",{className:"ov-root","data-overview-tab":"true"},e("style",{"data-overview-tab-css":"true"},yd),w,X,e("div",{className:"ov-grid2"},ae,te),pe)}}const wd="nexusmind.models.filters.v1",_d=5*60*1e3,$n=Object.freeze({search:"",providers:[],group:"all",state:"active",designation:"all",quality:"all",cost:"all",sort:"most_used_30d",pageSize:gi}),Dp=new Set(["active","disabled","all"]),Up=new Set(["all","auto","vip","blocked"]),Rp=new Set(["all","approved","rejected","unmeasured"]),qp=new Set(["all","free","up_to_1","up_to_5","above_5"]),Bp=new Set(["most_used_30d","name","cost","latency","score"]),jp=new Set([25,50,100]);function Sd(a,t={...$n,providers:[]}){const e=Array.isArray(a.providers)?Array.from(new Set(a.providers.map(c=>String(c||"").trim().toLowerCase()).filter(c=>!!c&&c in Vt))):[...t.providers],o=Dp.has(a.state)?a.state:t.state,n=Up.has(a.designation)?a.designation:t.designation,r=Rp.has(a.quality)?a.quality:t.quality,i=qp.has(a.cost)?a.cost:t.cost,s=Bp.has(a.sort)?a.sort:t.sort,u=Number(a.pageSize),l=jp.has(u)?u:t.pageSize;return{search:typeof a.search=="string"?a.search:t.search,providers:e,group:typeof a.group=="string"&&a.group.trim()?a.group.trim():t.group,state:o,designation:n,quality:r,cost:i,sort:s,pageSize:l}}function Nd(a){return a.search.trim()!==""||a.providers.length>0||a.group!=="all"||a.state!=="active"||a.designation!=="all"||a.quality!=="all"||a.cost!=="all"||a.sort!=="most_used_30d"}function bi(a){let t=0;return a.group!=="all"&&(t+=1),a.state!=="active"&&(t+=1),a.designation!=="all"&&(t+=1),a.quality!=="all"&&(t+=1),a.cost!=="all"&&(t+=1),t}const In=new Map;function Cd(a){const t=a.trim();return t?`${t.slice(0,12)}:${t.length}`:""}function xi(a,t=Date.now()){const e=Cd(a);if(!e)return null;const o=In.get(e);return o?t-o.fetchedAt>_d?(In.delete(e),null):o:null}function Md(a,t,e=Date.now()){const o=Cd(a);o&&In.set(o,{...t,fetchedAt:e})}function Kp(){In.clear()}const ki=Object.freeze([{id:"enable_filtered",label:"Ativar filtrados",destructive:!1},{id:"disable_filtered",label:"Desativar filtrados",destructive:!0,confirmTitle:"Desativar modelos filtrados?",confirmDescription:"Os modelos ativos no filtro atual ser\xE3o ocultados do cat\xE1logo e removidos na pr\xF3xima sincroniza\xE7\xE3o."},{id:"disable_free",label:"Desativar modelos :free",destructive:!0,confirmTitle:"Desativar modelos :free?",confirmDescription:"Todos os modelos gratuitos (:free) do cat\xE1logo ser\xE3o desativados para evitar limites de taxa."},{id:"test_visible",label:"Testar vis\xEDveis",destructive:!1},{id:"qualify_visible",label:"Qualificar vis\xEDveis",destructive:!1},{id:"protect_vips",label:"Proteger VIPs",destructive:!1},{id:"disable_unavailable",label:"Desativar com erro",destructive:!0,confirmTitle:"Desativar modelos com falha no teste?",confirmDescription:"Modelos que falharam nos testes recentes ser\xE3o desativados do cat\xE1logo local."},{id:"refresh_catalog",label:"Atualizar cat\xE1logo",destructive:!1}]),Ad=Object.freeze([{value:"most_used_30d",label:"Mais usado (30 d)"},{value:"name",label:"Nome"},{value:"cost",label:"Custo"},{value:"latency",label:"Lat\xEAncia"},{value:"score",label:"Nota"}]);function Td(a){const t=Number.isFinite(a)?Math.max(0,Math.floor(a)):0;return t===0?"Ainda n\xE3o usado":t===1?"Usado por 1 agente":`Usado por ${t} agentes`}function zd(a){return typeof a!="number"||!Number.isFinite(a)||a<=0?"\u2014":ui(a)}function $d(a){return typeof a!="number"||!Number.isFinite(a)||a<0?"\u2014":a===0?"Gr\xE1tis":`${ui(a)}/M`}function Id(a){return typeof a!="number"||!Number.isFinite(a)||a<=0?"\u2014":a<1e3?`${Math.round(a)} ms`:`${(a/1e3).toLocaleString("pt-BR",{minimumFractionDigits:1,maximumFractionDigits:1})} s`}function Ed(a,t){const e=Math.max(0,Math.floor(a));return t?{text:e===1?"1 modelo desativado exibido ao final da lista.":`${e} modelos desativados exibidos ao final da lista.`,actionLabel:"Ocultar desativados"}:{text:e===1?"1 modelo desativado est\xE1 oculto.":`${e} modelos desativados est\xE3o ocultos.`,actionLabel:"Mostrar desativados"}}function En(a){var t,e;const o={};try{const n=((e=(t=a?.agents)==null?void 0:t.snapshot)==null?void 0:e.call(t))||{},r=new Set;for(const i of[n.agents,n.running])if(Array.isArray(i))for(const s of i){const u=String(s?.key||"");if(!u||r.has(u))continue;r.add(u);const l=s!=null&&s.config&&typeof s.config=="object"?s.config:{},c=String(l?.model||"").trim();c&&(o[c]=(o[c]??0)+1)}}catch{}return o}function Fd(a,t,e,o){var n;const r=String(a?.id||"").trim().toLowerCase();if(r.includes(":free")||r.endsWith("-free")||r.endsWith("/free"))return 0;if(e){const s=Lr(a.id,o||a.primaryGroup,e);if(s)return s.source==="none"||s.input_per_mtok===null?null:s.output_per_mtok!==null?s.input_per_mtok*.7+s.output_per_mtok*.3:s.input_per_mtok}const i=[a.costPerMillion,a.price_per_m,(n=a.pricing)==null?void 0:n.per_million];for(const s of i){const u=typeof s=="string"?Number(s):s;if(typeof u=="number"&&Number.isFinite(u)&&u>=0)return u}if(a.pricing&&(a.pricing.prompt!==void 0||a.pricing.completion!==void 0)){const s=Number(a.pricing.prompt??0),u=Number(a.pricing.completion??0);if(Number.isFinite(s)&&Number.isFinite(u)&&s>=0&&u>=0){if(s===0&&u===0)return 0;const l=u>0?s*.7+u*.3:s;return l<.01?l*1e6:l}}if(t&&typeof t=="object"){const s=Number(t.costPerMillion??t.cost_per_m);if(Number.isFinite(s)&&s>=0)return s;const u=Number(t.actual_cost??t.cost),l=Number(t.total_tokens??t.tokens);if(Number.isFinite(u)&&Number.isFinite(l)&&l>0&&u>=0)return u/l*1e6}return null}function Od(a){return a===null||!Number.isFinite(a)?"unknown":a<=0?"free":a<=1?"up_to_1":a<=5?"up_to_5":"above_5"}function Ld(a,t){const e=typeof a?.score=="number"&&Number.isFinite(a.score)?a.score:typeof t?.qualityScore=="number"&&Number.isFinite(t.qualityScore)?t.qualityScore:null;return a?.status==="approved"||t?.toolCallOk===!0?{bucket:"approved",score:e}:a?.status==="rejected"||t?.toolCallOk===!1||t&&t.online===!1?{bucket:"rejected",score:e}:{bucket:"unmeasured",score:e}}function Pd(a){var t,e,o,n,r,i,s,u,l;if(a.isDisabled)return{state:"disabled",label:"Desativado",tone:"disabled"};if(((t=a.testRes)==null?void 0:t.status)==="testing"||((e=a.qualRes)==null?void 0:e.status)==="testing")return{state:"testing",label:"Testando...",tone:"info"};if(((o=a.testRes)==null?void 0:o.status)==="error")return{state:"error",label:"Falha no teste",tone:"danger",detail:a.testRes.errorMsg||"Falha no teste de conectividade"};if(((n=a.qualRes)==null?void 0:n.status)==="rejected")return{state:"error",label:"Falha no teste",tone:"danger",detail:a.qualRes.error||"Reprovado na qualifica\xE7\xE3o de Tier"};const c=String(((r=a.monitor)==null?void 0:r.health)||"").trim().toLowerCase(),p=typeof((i=a.monitor)==null?void 0:i.errorRate)=="number"?a.monitor.errorRate:0,m=(s=a.quarantine)!=null&&s.expiresAt?Date.parse(a.quarantine.expiresAt):NaN,d=!!(a.quarantine&&(!Number.isFinite(m)||m>Date.now())),g=!!(a.qualityBench&&(!a.qualityBench.online||a.qualityBench.toolCallOk===!1));return d||c==="degraded"||c==="warning"||c==="critical"||p>=.05||g?{state:"unstable",label:"Inst\xE1vel",tone:"warn",detail:d?((u=a.quarantine)==null?void 0:u.reason)||"Modelo em quarentena tempor\xE1ria":p>=.05?`Taxa de erro de ${Math.round(p*100)}% nas \xFAltimas 24 h`:g?((l=a.qualityBench)==null?void 0:l.errorMsg)||"Instabilidade detectada no benchmark":"Canal degradado nas \xFAltimas 24 h"}:{state:"active",label:"Ativo",tone:"ok"}}function Fn(a,t){const e=t[a],o=String(e?.groupName||e?.platformLabel||a.replace(/^nexusmind_/,"")||"Geral").trim();return o.replace(/^saldo\s+/i,"").replace(/[-\s]+saldo$/i,"").trim()||e?.platformLabel||o||"Geral"}function Dd(a,t,e){switch(e){case"name":return a.id.localeCompare(t.id);case"cost":{const o=a.costPerMillionUsd===null?Number.POSITIVE_INFINITY:a.costPerMillionUsd,n=t.costPerMillionUsd===null?Number.POSITIVE_INFINITY:t.costPerMillionUsd;return o!==n?o-n:a.id.localeCompare(t.id)}case"latency":{const o=a.latencyP50Ms===null?Number.POSITIVE_INFINITY:a.latencyP50Ms,n=t.latencyP50Ms===null?Number.POSITIVE_INFINITY:t.latencyP50Ms;return o!==n?o-n:a.id.localeCompare(t.id)}case"score":{const o=a.qualityScore===null?Number.NEGATIVE_INFINITY:a.qualityScore,n=t.qualityScore===null?Number.NEGATIVE_INFINITY:t.qualityScore;return n!==o?n-o:a.id.localeCompare(t.id)}case"most_used_30d":default:{const o=a.spend30dUsd??0,n=t.spend30dUsd??0;return n!==o?n-o:t.agentCount!==a.agentCount?t.agentCount-a.agentCount:a.id.localeCompare(t.id)}}}function Ud(a,t,e){const o=new Set(t||[]),n=e?ra(e):[],r=new Set;if(n.length>0&&e)for(const s of n)for(const u of Xa(s.provider_id,e)){const l=String(u?.id||"").trim();l&&r.add(l)}else for(const s of a||[]){const u=String(s?.id||"").trim();u&&r.add(u)}let i=0;for(const s of r)o.has(s)||(i+=1);return i}function Rd(a){const t=new Set(a.disabledModels||[]),e=a.spendByModel||{},o=a.monitorByModel||{},n=a.agentCountsByModel||{},r=a.usageByModelCache||{},i=a.modelTests||{},s=a.modelQualifications||{},u=a.qualityBench||{},l=a.quarantines||{},c=String(a.searchQuery||"").trim().toLowerCase(),p=Array.isArray(a.selectedProviders)?a.selectedProviders:[],m=new Set(p),d=a.stateFilter??(a.showDisabled?"all":"active"),g=a.designationFilter??"all",y=a.qualityFilter??"all",v=a.costFilter??"all",f=a.sortBy??"most_used_30d",x=a.catalogSnapshot?ra(a.catalogSnapshot):[],S=x.length>0,h=S?$o(x):a.activeGroups,N=S?Object.fromEntries(h.map(M=>[M.id,M])):a.activeGroupsMap;let b=a.models||[];if(S&&a.catalogSnapshot){const M=new Map;for(const P of x)for(const V of Xa(P.provider_id,a.catalogSnapshot)){const ae=M.get(V.id);if(ae){const D=Array.isArray(ae.groups)?[...ae.groups]:[];D.includes(P.provider_id)||D.push(P.provider_id),ae.groups=D}else M.set(V.id,{id:V.id,name:V.name,primaryGroup:P.provider_id,groups:[P.provider_id]})}b=Array.from(M.values())}const C=[],k={};for(const M of b){const P=String(M?.id||"").trim();if(!P)continue;const V=S&&Array.isArray(M.groups)&&M.groups.length>0?M.groups:a.getModelGroups(M,N),ae=t.has(P),D=(a.selectedGroup!=="all"&&V.includes(a.selectedGroup)?a.selectedGroup:null)||(M.primaryGroup&&N[M.primaryGroup]?M.primaryGroup:null)||V[0]||"nexusmind_openai",K=Fn(D,N),te=N[D],ge=Fa({model:P,platform:te?.platformKey,groupId:D,groupLabel:K});k[ge]=(k[ge]??0)+1;const de=Number(n[P]??0),U=r[P],ie=typeof e[P]=="number"?e[P]:typeof U?.actual_cost=="number"?U.actual_cost:typeof U?.cost=="number"?U.cost:null,pe=typeof ie=="number"&&Number.isFinite(ie)&&ie>0?ie:null,q=Fd(M,U,a.catalogSnapshot,D),oe=Od(q),H=i[P],ne=s[P],me=o[P],ue=u[P],he=typeof me?.p50Ms=="number"&&me.p50Ms>0?me.p50Ms:typeof H?.latency=="number"&&H.latency>0?H.latency:typeof ue?.latencyMs=="number"&&ue.latencyMs>0?ue.latencyMs:typeof U?.avgLatencyMs=="number"&&U.avgLatencyMs>0?U.avgLatencyMs:null,Ie=Ld(ne,ue),je=Pd({isDisabled:ae,testRes:H,qualRes:ne,monitor:me,qualityBench:ue,quarantine:l[P]}),Oe=a.vipPolicy?qa(P,D,a.vipPolicy,a.disabledModels):ae?"blocked":"auto";C.push({id:P,item:M,brand:ge,isDisabled:ae,groupId:D,groups:V,groupLabel:K,agentCount:de,usageSubtext:Td(de),spend30dUsd:pe,costPerMillionUsd:q,costBucket:oe,latencyP50Ms:he,qualityBucket:Ie.bucket,qualityScore:Ie.score,status:je,accessMode:Oe,testRes:H,qualRes:ne})}const A=M=>!c||M.id.toLowerCase().includes(c)||M.groupLabel.toLowerCase().includes(c)||(Vt[M.brand]||"").toLowerCase().includes(c),z=M=>m.size===0||m.has(M.brand),_=M=>a.selectedGroup==="all"||M.groups.includes(a.selectedGroup),F=M=>d==="all"||(d==="active"?!M.isDisabled:M.isDisabled),R=M=>g==="all"||M.accessMode===g,I=M=>y==="all"||M.qualityBucket===y,T=M=>v==="all"||M.costBucket===v,E={providers:{},groups:{all:0},state:{active:0,disabled:0,all:0},designation:{all:0,auto:0,vip:0,blocked:0},quality:{all:0,approved:0,rejected:0,unmeasured:0},cost:{all:0,free:0,up_to_1:0,up_to_5:0,above_5:0}};for(const M of h)E.groups[M.id]=0;const w=[],B=[];for(const M of C){const P=A(M),V=z(M),ae=_(M),D=F(M),K=R(M),te=I(M),ge=T(M);if(P&&ae&&D&&K&&te&&ge&&(E.providers[M.brand]=(E.providers[M.brand]??0)+1),P&&V&&D&&K&&te&&ge){E.groups.all+=1;for(const de of M.groups)E.groups[de]=(E.groups[de]??0)+1}P&&V&&ae&&K&&te&&ge&&(E.state.all+=1,M.isDisabled?E.state.disabled+=1:E.state.active+=1),P&&V&&ae&&D&&te&&ge&&(E.designation.all+=1,E.designation[M.accessMode]+=1),P&&V&&ae&&D&&K&&ge&&(E.quality.all+=1,E.quality[M.qualityBucket]+=1),P&&V&&ae&&D&&K&&te&&(E.cost.all+=1,M.costBucket!=="unknown"&&(E.cost[M.costBucket]+=1)),P&&V&&ae&&K&&te&&ge&&(M.isDisabled?B.push(M):w.push(M))}w.sort((M,P)=>Dd(M,P,f)),B.sort((M,P)=>f==="most_used_30d"?M.id.localeCompare(P.id):Dd(M,P,f));let L;d==="disabled"?L=[...B]:d==="all"?L=[...w,...B]:L=[...w];const X=Object.keys(k).sort((M,P)=>{const V=E.providers[M]??0,ae=E.providers[P]??0;if(ae!==V)return ae-V;const D=k[M]??0,K=k[P]??0;return K!==D?K-D:(Vt[M]||M).localeCompare(Vt[P]||P)});return{visibleRows:L,activeRows:w,disabledRows:B,activeCount:w.length,disabledCount:B.length,totalInScope:w.length+B.length,totalCatalogCount:C.length,groupCounts:E.groups,facetCounts:E,availableProviders:X}}function Wp(a=new Date){const t=new Date(a.getTime()),e=new Date(a.getTime());e.setDate(e.getDate()-29);const o=n=>`${n.getFullYear()}-${String(n.getMonth()+1).padStart(2,"0")}-${String(n.getDate()).padStart(2,"0")}`;return{start_date:o(e),end_date:o(t)}}const qd=`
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
`+sd+bn;function Gp(a,t){if(a.confirmAction!==t.confirmAction||a.hostUI!==t.hostUI||a.hostIcons!==t.hostIcons)return!1;const e=a.row,o=t.row;return e.id===o.id&&e.brand===o.brand&&e.isDisabled===o.isDisabled&&e.groupLabel===o.groupLabel&&e.agentCount===o.agentCount&&e.spend30dUsd===o.spend30dUsd&&e.costPerMillionUsd===o.costPerMillionUsd&&e.latencyP50Ms===o.latencyP50Ms&&e.status.state===o.status.state&&e.status.label===o.status.label&&e.status.tone===o.status.tone&&e.status.detail===o.status.detail&&e.accessMode===o.accessMode&&e.testRes===o.testRes&&e.qualRes===o.qualRes}function Bd(a){const t=a.react,e=t.createElement;function o(i){var s,u,l,c,p,m,d,g,y,v;const{row:f,confirmAction:x,hostIcons:S,hostUI:h}=i,N=zd(f.spend30dUsd),b=Id(f.latencyP50Ms),C=f.status.tone==="ok"?"ok":f.status.tone==="warn"?"warn":f.status.tone==="danger"?"danger":void 0;return e("div",{key:f.id,className:`nm-models-row nm-num${f.isDisabled?" is-disabled":""}`,"data-model-row":f.id,"data-model-disabled":f.isDisabled?"true":"false","data-model-state":f.status.state,"data-model-brand":f.brand,"data-model-price":$d(f.costPerMillionUsd)},e("div",{className:"nm-models-name-wrap"},lt(t,{brand:f.brand,model:f.id,platform:f.groupLabel,hostIcons:S,size:18}),e("div",{className:"nm-models-name-col"},e("div",{className:"nm-models-name-line"},e("span",{className:"nm-models-name",title:f.id},f.id),f.accessMode==="vip"&&!f.isDisabled&&e("span",{className:"nm-pill","data-tone":"warn"},"VIP")),e("span",{className:"nm-models-sub"},f.usageSubtext))),e("span",{className:"nm-models-col-group nm-models-cell-muted",title:f.groupLabel},f.groupLabel),e("span",{className:"nm-models-col-spend"},N),e("span",{className:"nm-models-col-latency nm-models-cell-muted"},b),e("span",{className:"nm-models-col-status nm-models-status",title:f.status.detail||f.status.label},e("i",{className:"nm-led","data-tone":C,"aria-hidden":"true"}),e("span",null,f.status.label)),e("div",{className:"nm-models-row-actions"},x?e("div",{className:"nm-models-row-confirm","data-row-confirm":f.id},e("span",null,x==="block"?"Bloquear?":"Desativar?"),e("button",{type:"button",className:"nm-btn","data-row-confirm-cancel":"true",onClick:i.onCancelConfirm},"Cancelar"),e("button",{type:"button",className:"nm-btn","data-variant":"danger","data-row-confirm-accept":x,onClick:()=>i.onAcceptConfirm(f.id,x)},"Confirmar")):e(t.Fragment,null,mt(t,{kind:"test","aria-label":((s=f.testRes)==null?void 0:s.status)==="testing"?"Testando modelo":"Testar modelo",title:((u=f.testRes)==null?void 0:u.status)==="ok"&&typeof f.testRes.latency=="number"?`Testado (${f.testRes.latency} ms)`:((l=f.testRes)==null?void 0:l.status)==="error"?f.testRes.errorMsg||"Falha no teste":"Testar modelo",active:((c=f.testRes)==null?void 0:c.status)==="ok",busy:((p=f.testRes)==null?void 0:p.status)==="testing",hostUI:h,dataAttrs:{"data-row-action":"test","data-model-id":f.id},onClick:()=>i.onTest(f.id)}),mt(t,{kind:"qualify","aria-label":((m=f.qualRes)==null?void 0:m.status)==="testing"?"Qualificando modelo":"Qualificar modelo",title:((d=f.qualRes)==null?void 0:d.status)==="approved"?`Qualificado (${f.qualRes.score??100} pts)`:((g=f.qualRes)==null?void 0:g.status)==="rejected"?f.qualRes.error||"N\xE3o qualificado":"Qualificar para Tiers",active:((y=f.qualRes)==null?void 0:y.status)==="approved",busy:((v=f.qualRes)==null?void 0:v.status)==="testing",hostUI:h,dataAttrs:{"data-row-action":"qualify","data-model-id":f.id},onClick:()=>i.onQualify(f.id)}),Yr(t,`Modo de acesso de ${f.id}`,[mt(t,{kind:"auto","aria-label":"Modo Autom\xE1tico",title:"Modo Autom\xE1tico",active:f.accessMode==="auto",hostUI:h,dataAttrs:{"data-row-mode":"auto","data-model-id":f.id},onClick:()=>i.onSetAccessMode(f.id,"auto")}),mt(t,{kind:"vip","aria-label":"Modo VIP",title:"Modo VIP",active:f.accessMode==="vip",hostUI:h,dataAttrs:{"data-row-mode":"vip","data-model-id":f.id},onClick:()=>i.onSetAccessMode(f.id,"vip")}),mt(t,{kind:"block","aria-label":"Bloquear modelo",title:"Bloquear modelo",active:f.accessMode==="blocked",destructive:!0,hostUI:h,dataAttrs:{"data-row-mode":"blocked","data-model-id":f.id},onClick:()=>{f.accessMode!=="blocked"&&i.onRequestConfirm(f.id,"block")}})]),mt(t,{kind:"power","aria-label":f.isDisabled?"Ativar modelo":"Desativar modelo",title:f.isDisabled?"Ativar modelo":"Desativar modelo",active:!f.isDisabled,destructive:!f.isDisabled,hostUI:h,dataAttrs:{"data-row-action":"toggle","data-model-id":f.id},onClick:()=>{f.isDisabled?i.onToggleEnable(f.id):i.onRequestConfirm(f.id,"toggle")}}))),e("div",{className:"nm-models-mobile-meta"},e("span",null,f.groupLabel),e("span",null,N),e("span",null,b),e("span",{className:"nm-models-status"},e("i",{className:"nm-led","data-tone":C,"aria-hidden":"true"}),e("span",null,f.status.label))))}const n=typeof t.memo=="function",r=n?t.memo(o,Gp):o;return function(i){const s=i.storageKey||wd,u=i.persistFilters!==!1,[l,c]=t.useState(()=>{const G={...$n,providers:[],state:i.initialShowDisabled?"all":"active"},be=u?id(s,G,Sd):G;return typeof i.initialShowDisabled=="boolean"&&(be.state=i.initialShowDisabled?"all":"active"),be}),[p,m]=t.useState(l.search),[d,g]=t.useState(1),[y,v]=t.useState(()=>typeof i.initialFiltersOpen=="boolean"?i.initialFiltersOpen:bi(l)>0),[f,x]=t.useState(!!i.initialBulkMenuOpen),[S,h]=t.useState(null),[N,b]=t.useState(i.initialPendingConfirmAction??null),C=t.useMemo(()=>Ya(a),[]);t.useEffect(()=>{if(p===l.search)return;const G=setTimeout(()=>{c(be=>be.search===p?be:{...be,search:p}),g(1)},ad);return()=>clearTimeout(G)},[p,l.search]),t.useEffect(()=>{u&&ld(s,l)},[u,s,l]);const k=!i.initialSpendByModel&&i.token?xi(i.token):null,[A,z]=t.useState(()=>i.initialSpendByModel||k?.spendByModel||{}),[_,F]=t.useState(()=>i.initialMonitorByModel||k?.monitorByModel||{}),[R,I]=t.useState(()=>k?.telemetryNote??null),[T,E]=t.useState(()=>i.initialAgentCountsByModel||En(a));t.useEffect(()=>{if(i.initialAgentCountsByModel)return;E(En(a));const G=a?.agents;if(typeof G?.subscribe=="function")try{const be=G.subscribe(()=>{E(En(a))});return()=>{typeof be=="function"&&be()}}catch{}},[i.initialAgentCountsByModel]),t.useEffect(()=>{if(i.initialSpendByModel&&i.initialMonitorByModel)return;let G=!1;return(async()=>{var be,Ee,Ye,Fe,O,ve;let ye=String(i.token||"").trim();if(!ye&&typeof i.loadToken=="function")try{ye=String(await i.loadToken()||"").trim()}catch{}if(!ye||G)return;const ke=xi(ye);if(ke){z(ke.spendByModel),F(ke.monitorByModel),I(ke.telemetryNote);return}const{start_date:Ke,end_date:we}=Wp();let Le={},Qe={},Xe=null;if($t(ye)){const He=It(a,{getToken:()=>ye}),[Z,j]=await Promise.all([He.fetchPaginatedUsageLogs({start_date:Ke,end_date:we,pageSize:100,maxPages:5}).catch(()=>null),ho(a).catch(()=>null)]);if(G)return;if(Z!=null&&Z.data&&Array.isArray(Z.data.byModel)){for(const le of Z.data.byModel){if(!(le!=null&&le.model))continue;const Me=typeof le.actual_cost=="number"?le.actual_cost:le.cost;typeof Me=="number"&&Number.isFinite(Me)&&(Le[le.model]=Me)}Z.data.notice?Xe=`Gasto de 30 dias (${Z.data.notice})`:Z.status==="stale"&&(Xe="Gasto de 30 dias em cache local")}const ce=j?.by_model;if(ce&&typeof ce=="object")for(const[le,Me]of Object.entries(ce)){const Ge=typeof Me?.p50_latency_ms=="number"?Me.p50_latency_ms:null,Pe=typeof Me?.total=="number"?Me.total:0,Ne=typeof Me?.ok=="number"?Me.ok:Pe,dt=Pe>0?Math.max(0,(Pe-Ne)/Pe):null;Qe[le]={p50Ms:Ge,health:dt!==null&&dt>=.05?"degraded":"healthy",errorRate:dt}}}else{const He=Wt(a,{getToken:()=>ye}),Z=Vr(a),[j,ce]=await Promise.all([He.getDashboardModels({start_date:Ke,end_date:we}).catch(()=>null),Pr(Z,ye,{range:"24h"}).catch(()=>null)]);if(G)return;if(j!=null&&j.data&&Array.isArray(j.data.models)){for(const le of j.data.models){if(!(le!=null&&le.model))continue;const Me=typeof le.actual_cost=="number"?le.actual_cost:le.cost;typeof Me=="number"&&Number.isFinite(Me)&&(Le[le.model]=Me)}j.status==="stale"&&(Xe="Gasto de 30 dias em cache (API indispon\xEDvel no momento)")}if(ce!=null&&ce.data&&Array.isArray(ce.data.items))for(const le of ce.data.items){const Me=String(le?.model||"").trim();if(!Me)continue;const Ge=typeof((Ee=(be=le?.metrics)==null?void 0:be.ttft)==null?void 0:Ee.p50_ms)=="number"?le.metrics.ttft.p50_ms:typeof((Fe=(Ye=le?.metrics)==null?void 0:Ye.duration)==null?void 0:Fe.p50_ms)=="number"?le.metrics.duration.p50_ms:null;Qe[Me]={p50Ms:Ge,health:((O=le?.health)==null?void 0:O.overall)??null,errorRate:typeof((ve=le?.metrics)==null?void 0:ve.error_rate)=="number"?le.metrics.error_rate:null}}}Md(ye,{spendByModel:Le,monitorByModel:Qe,telemetryNote:Xe}),z(Le),F(Qe),I(Xe)})(),()=>{G=!0}},[i.token]);const[w,B]=t.useState({}),L=t.useMemo(()=>i.catalogSnapshot?ra(i.catalogSnapshot):[],[i.catalogSnapshot]),X=t.useMemo(()=>L.filter(G=>G.needs_key_paste),[L]),M=t.useMemo(()=>L.filter(G=>!G.has_key),[L]),P=t.useMemo(()=>new Set(X.map(G=>G.provider_id)),[X]),V=t.useMemo(()=>L.length>0?$o(L):i.activeGroups,[L,i.activeGroups]),ae=t.useMemo(()=>{if(L.length===0)return i.activeGroupsMap;const G={};for(const be of V)G[be.id]=be;return G},[L.length,V,i.activeGroupsMap]),D=t.useMemo(()=>Rd({models:i.models,disabledModels:i.disabledModels,activeGroups:V,activeGroupsMap:ae,getModelGroups:i.getModelGroups,selectedGroup:l.group,searchQuery:l.search,showDisabled:l.state==="all",selectedProviders:l.providers,stateFilter:l.state,designationFilter:l.designation,qualityFilter:l.quality,costFilter:l.cost,sortBy:l.sort,spendByModel:A,monitorByModel:_,agentCountsByModel:T,usageByModelCache:i.usageByModelCache,modelTests:i.modelTests,modelQualifications:i.modelQualifications,qualityBench:i.qualityBench,quarantines:i.quarantines,vipPolicy:i.vipPolicy,catalogSnapshot:i.catalogSnapshot}),[i.models,i.disabledModels,V,ae,i.getModelGroups,l,A,_,T,i.usageByModelCache,i.modelTests,i.modelQualifications,i.qualityBench,i.quarantines,i.vipPolicy,i.catalogSnapshot]),K=t.useMemo(()=>nd(D.visibleRows.length,d,l.pageSize),[D.visibleRows.length,d,l.pageSize]),te=t.useMemo(()=>D.visibleRows.slice(K.startIndex,K.endIndex),[D.visibleRows,K.startIndex,K.endIndex]),ge=t.useRef(i);ge.current=i;const de=t.useMemo(()=>({onTest:G=>void ge.current.onTestSingleModel(G),onQualify:G=>void ge.current.onQualifySingleModel(G),onSetAccessMode:(G,be)=>{h(null),ge.current.onSetModelAccessMode(G,be)},onRequestConfirm:(G,be)=>{x(!1),h({modelId:G,action:be})},onCancelConfirm:()=>h(null),onAcceptConfirm:(G,be)=>{h(null),be==="block"?ge.current.onSetModelAccessMode(G,"blocked"):ge.current.onToggleModel(G)},onToggleEnable:G=>{x(!1),ge.current.onToggleModel(G)}}),[]),U=(G,be)=>{c(Ee=>({...Ee,[G]:be})),g(1)},ie=G=>{const be=G;c(Ee=>{const Ye=Ee.providers.includes(be)?Ee.providers.filter(Fe=>Fe!==be):[...Ee.providers,be];return{...Ee,providers:Ye}}),g(1)},pe=()=>{m(""),c(G=>({...$n,providers:[],pageSize:G.pageSize})),g(1)},q=G=>{const be=[...D.activeRows,...D.disabledRows].map(Ye=>Ye.id),Ee=D.activeRows.map(Ye=>Ye.id);switch(x(!1),b(null),G){case"enable_filtered":i.onEnableFilteredBulk(be);break;case"disable_filtered":i.onDisableFilteredBulk(Ee.length>0?Ee:be);break;case"disable_free":i.onDisableFreeBulk();break;case"test_visible":i.onBatchTestVisible(Ee);break;case"qualify_visible":i.onBatchQualifyVisible(Ee);break;case"protect_vips":i.onQuickProtectVips();break;case"disable_unavailable":i.onBatchDisableUnavailable();break;case"refresh_catalog":i.onPullModels&&i.onPullModels();break}},oe=G=>{if(x(!1),G.destructive){b(G.id);return}q(G.id)},H=D.availableProviders.map(G=>({value:G,label:Vt[G]||G,brand:G,count:D.facetCounts.providers[G]??0})),ne=[{value:"all",label:"Todos",count:D.facetCounts.groups.all??0},...V.map(G=>{const be=P.has(G.id);return{value:G.id,label:Fn(G.id,ae),brand:Fa({platform:G.platformKey,groupId:G.id,groupLabel:G.groupName}),count:D.facetCounts.groups[G.id]??0,disabled:!G.enabled&&!be,title:!G.enabled&&G.disabledReason?G.disabledReason:Fn(G.id,ae)}})],me=[{id:"state",label:"Estado",value:l.state,defaultValue:"active",onChange:G=>U("state",G),options:[{value:"active",label:"Ativos",count:D.facetCounts.state.active},{value:"disabled",label:"Desativados",count:D.facetCounts.state.disabled},{value:"all",label:"Todos",count:D.facetCounts.state.all}]},{id:"designation",label:"Designa\xE7\xE3o",value:l.designation,defaultValue:"all",onChange:G=>U("designation",G),options:[{value:"all",label:"Todas",count:D.facetCounts.designation.all},{value:"auto",label:"Auto",count:D.facetCounts.designation.auto},{value:"vip",label:"VIP",count:D.facetCounts.designation.vip},{value:"blocked",label:"Bloqueado",count:D.facetCounts.designation.blocked}]},{id:"quality",label:"Qualidade",value:l.quality,defaultValue:"all",onChange:G=>U("quality",G),options:[{value:"all",label:"Todas",count:D.facetCounts.quality.all},{value:"approved",label:"Aprovado tool-calling",count:D.facetCounts.quality.approved},{value:"rejected",label:"Reprovado",count:D.facetCounts.quality.rejected},{value:"unmeasured",label:"Sem medi\xE7\xE3o",count:D.facetCounts.quality.unmeasured}]},{id:"cost",label:"Custo",value:l.cost,defaultValue:"all",onChange:G=>U("cost",G),options:[{value:"all",label:"Todos",count:D.facetCounts.cost.all},{value:"free",label:"Gr\xE1tis",count:D.facetCounts.cost.free},{value:"up_to_1",label:"At\xE9 US$ 1/M",count:D.facetCounts.cost.up_to_1},{value:"up_to_5",label:"At\xE9 US$ 5/M",count:D.facetCounts.cost.up_to_5},{value:"above_5",label:"Acima de US$ 5/M",count:D.facetCounts.cost.above_5}]}],ue=p.trim()!==""||Nd(l),he=e(t.Fragment,null,i.isOfflineGroups&&e("span",{className:"nm-pill","data-tone":"warn",title:"Usando lista m\xEDnima offline porque a API da conta est\xE1 indispon\xEDvel"},"Sem conex\xE3o"),e("div",{className:"nm-models-actions-anchor"},e("button",{type:"button",className:"nm-models-menu-trigger","aria-haspopup":"menu","aria-expanded":f?"true":"false","data-models-bulk-trigger":"true",onClick:()=>{h(null),x(G=>!G)}},"A\xE7\xF5es \u25BE"),f&&e("div",{className:"nm-models-popover",role:"menu","aria-label":"A\xE7\xF5es em massa","data-models-bulk-menu":"true"},ki.map((G,be)=>e(t.Fragment,{key:G.id},be===3||be===6?e("div",{className:"nm-models-menu-sep"}):null,e("button",{type:"button",role:"menuitem",className:"nm-models-menu-item","data-action-id":G.id,"data-destructive":G.destructive?"true":void 0,onClick:()=>oe(G)},G.label)))))),Ie=N&&ki.find(G=>G.id===N)||null,je=D.disabledCount>0&&l.state!=="disabled",Oe=Ed(D.disabledCount,l.state==="all");return e("div",{className:"nm-models-wrap","data-models-tab-v3":"true"},e("style",{"data-models-tab-css":"true"},qd),dd(t,{dataFilterBarId:"models",searchValue:p,onSearchChange:G=>m(G),searchPlaceholder:"Buscar modelo ou ID",searchAriaLabel:"Buscar modelo",providerChips:H,selectedProviders:l.providers,onToggleProvider:ie,groupTabs:ne,selectedGroup:l.group,onSelectGroup:G=>U("group",G),facets:me,filtersOpen:y,onToggleFiltersOpen:()=>v(G=>!G),activeFacetCount:bi(l),sortValue:l.sort,sortOptions:Ad,onSortChange:G=>U("sort",G),matchedCount:D.visibleRows.length,totalCount:D.totalCatalogCount,itemNoun:"modelos",hasActiveFilters:ue,onClearFilters:pe,trailingActions:he,hostIcons:C}),i.isConnected&&M.length>0&&e("div",{className:"nm-keyless-groups-list","data-keyless-groups-panel":"true",style:{display:"flex",flexDirection:"column",gap:"8px",marginBottom:"10px"}},...M.map(G=>{const be=i.creatingKeyGroup===G.provider_id;return e("div",{key:`keyless-${G.provider_id}`,className:"nm-status-banner","data-tone":"info","data-keyless-group":G.provider_id,style:{display:"flex",flexWrap:"wrap",alignItems:"center",justifyContent:"space-between",gap:"10px",padding:"10px 12px",borderRadius:"var(--radius-md, 8px)",border:"1px solid var(--nm-border, currentColor)",background:"var(--nm-surface, transparent)"}},e("div",{style:{display:"flex",flexDirection:"column",gap:"2px",minWidth:"220px",flex:"1 1 240px"}},e("strong",{style:{fontSize:"13px"}},G.name),e("span",{style:{fontSize:"12px",color:"var(--nm-fg-secondary)"}},"Este grupo ainda n\xE3o tem uma chave ativa na sua conta.")),e("button",{type:"button",className:"nm-btn","data-variant":"primary","data-create-key-btn":G.provider_id,disabled:be,onClick:()=>{i.onCreateGroupKey&&i.onCreateGroupKey(G)}},be?"Criando chave...":`Criar chave para ${G.name}`))})),!i.isConnected&&X.length>0&&e("div",{className:"nm-missing-secrets-list","data-missing-secrets-panel":"true",style:{display:"flex",flexDirection:"column",gap:"8px",marginBottom:"10px"}},...X.map(G=>{const be=w[G.provider_id]||"",Ee=i.savingLocalSecretGroup===G.provider_id;return e("div",{key:G.provider_id,className:"nm-status-banner","data-tone":"warn","data-missing-secret-group":G.provider_id,style:{display:"flex",flexWrap:"wrap",alignItems:"center",justifyContent:"space-between",gap:"10px",padding:"10px 12px",borderRadius:"var(--radius-md, 8px)",border:"1px solid var(--nm-border, currentColor)",background:"var(--nm-surface, transparent)"}},e("div",{style:{display:"flex",flexDirection:"column",gap:"2px",minWidth:"220px",flex:"1 1 240px"}},e("strong",{style:{fontSize:"13px"}},G.name),e("span",{style:{fontSize:"12px",opacity:.9}},`${G.warning||Ha} \xB7 ${G.models.length} modelos no cat\xE1logo`)),e("details",{"data-manual-key-fallback":G.provider_id},e("summary",{style:{cursor:"pointer",fontSize:"12.5px",fontWeight:500,color:"var(--nm-fg)",userSelect:"none"}},"Usar outra chave"),e("div",{style:{display:"flex",alignItems:"center",gap:"8px",flexWrap:"wrap",marginTop:"8px"}},e("input",{type:"password",className:"nm-input","data-paste-secret-input":G.provider_id,"aria-label":`Colar chave do grupo ${G.name}`,placeholder:"Chave de API",value:be,onChange:Ye=>B(Fe=>{var O;return{...Fe,[G.provider_id]:String(((O=Ye?.target)==null?void 0:O.value)??"")}}),style:{minWidth:"180px",padding:"6px 10px",fontSize:"12px"}}),e("button",{type:"button",className:"nm-btn","data-variant":"primary","data-save-secret-btn":G.provider_id,disabled:Ee||!be.trim(),onClick:()=>{i.onSaveGroupLocalSecret&&be.trim()&&i.onSaveGroupLocalSecret(G.provider_id,be.trim())}},Ee?"Salvando...":"Salvar chave"))))})),Ie&&e("div",{className:"nm-models-confirm",role:"alertdialog","aria-label":Ie.confirmTitle||Ie.label,"data-models-confirm-dialog":Ie.id},e("div",{className:"nm-models-confirm-text"},e("span",{className:"nm-models-confirm-title"},Ie.confirmTitle||Ie.label),e("span",{className:"nm-models-confirm-desc"},Ie.confirmDescription||"Confirme para aplicar esta a\xE7\xE3o em massa.")),e("div",{className:"nm-models-confirm-btns"},e("button",{type:"button",className:"nm-btn","data-confirm-cancel":"true",onClick:()=>b(null)},"Cancelar"),e("button",{type:"button",className:"nm-btn","data-variant":"danger","data-confirm-accept":Ie.id,onClick:()=>q(Ie.id)},"Confirmar"))),e("section",{className:"nm-models-panel","aria-label":"Lista de modelos"},e("div",{className:"nm-models-row is-head",role:"row","data-models-table-head":"true"},e("span",null,"Modelo"),e("span",null,"Grupo"),e("span",null,"Gasto 30 d"),e("span",null,"Lat\xEAncia"),e("span",null,"Estado"),e("span",{className:"nm-models-head-actions"},"A\xE7\xF5es")),i.loadingCatalog&&D.totalCatalogCount===0?[0,1,2,3,4].map(G=>e("div",{key:`skel-${G}`,className:"nm-models-skel-row"},e("span",{className:"nm-skeleton",style:{height:"16px",width:"70%"}}),e("span",{className:"nm-skeleton",style:{height:"14px",width:"80%"}}),e("span",{className:"nm-skeleton",style:{height:"14px",width:"75%"}}),e("span",{className:"nm-skeleton",style:{height:"14px",width:"65%"}}),e("span",{className:"nm-skeleton",style:{height:"14px",width:"70%"}}),e("span",{className:"nm-skeleton",style:{height:"20px",width:"20px"}}))):te.length===0?e("div",{className:"nm-models-empty","data-models-empty":"true"},e("span",{className:"nm-models-empty-title"},D.totalCatalogCount===0?"Nenhum modelo carregado ainda.":"Nenhum modelo com esses filtros"),e("div",{style:{display:"flex",gap:"8px",flexWrap:"wrap",justifyContent:"center"}},ue&&e("button",{type:"button",className:"nm-btn","data-empty-clear-filters":"true",onClick:pe},"Limpar filtros"),D.disabledCount>0&&l.state==="active"&&e("button",{type:"button",className:"nm-btn","data-empty-show-disabled":"true",onClick:()=>U("state","all")},"Mostrar desativados"),D.totalCatalogCount===0&&i.onPullModels&&e("button",{type:"button",className:"nm-btn","data-variant":"primary",onClick:()=>{var G;return void((G=i.onPullModels)==null?void 0:G.call(i))}},"Atualizar cat\xE1logo"))):te.map(G=>{const be={row:G,confirmAction:S&&S.modelId===G.id?S.action:null,hostIcons:C,hostUI:i.hostUI,onTest:de.onTest,onQualify:de.onQualify,onSetAccessMode:de.onSetAccessMode,onRequestConfirm:de.onRequestConfirm,onCancelConfirm:de.onCancelConfirm,onAcceptConfirm:de.onAcceptConfirm,onToggleEnable:de.onToggleEnable};return n?e(r,{key:G.id,...be}):o(be)}),ud(t,{pagination:K,onPageChange:G=>g(G),onPageSizeChange:G=>U("pageSize",G)}),je&&e("div",{className:"nm-models-footer","data-models-disabled-footer":"true"},e("span",{className:"nm-num"},Oe.text),e("button",{type:"button",className:"nm-models-linkbtn","data-models-toggle-disabled":"true",onClick:()=>U("state",l.state==="all"?"active":"all")},Oe.actionLabel))),R&&e("div",{className:"nm-models-source-note"},R))}}const Vp=`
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
`,oo=["actual_cost","requests","total_tokens"],wi=[{id:"today",label:"Hoje"},{id:"7d",label:"7 d"},{id:"30d",label:"30 d"}];function _i(a,t,e){if(t==="all")return[...oo];if(!(e!=null&&e.multi))return[t];const o=new Set(a.length>0?a:oo);if(o.has(t)){if(o.size===1)return[t];o.delete(t)}else o.add(t);return oo.filter(n=>o.has(n))}function On(a){return a<10?`0${a}`:String(a)}function jd(a){return`${a.getFullYear()}-${On(a.getMonth()+1)}-${On(a.getDate())}`}function Kd(){try{const a=Intl.DateTimeFormat().resolvedOptions().timeZone;if(a&&typeof a=="string")return a}catch{}return"UTC"}function no(a,t=new Date,e=Kd()){const o=new Date(t.getTime()),n=new Date(t.getTime());let r="day";return a==="today"?r="hour":a==="7d"?(n.setDate(n.getDate()-6),r="day"):(n.setDate(n.getDate()-29),r="day"),{period:a,start_date:jd(n),end_date:jd(o),granularity:r,timezone:e}}function Si(a){const t=Pn(a.start_date),e=Pn(a.end_date);if(!t||!e)return{...a};const o=Date.UTC(t.year,t.month-1,t.day),n=Date.UTC(e.year,e.month-1,e.day),r=Math.max(1,Math.round((n-o)/864e5)+1),i=o-864e5,s=i-(r-1)*864e5,u=l=>{const c=new Date(l);return`${c.getUTCFullYear()}-${On(c.getUTCMonth()+1)}-${On(c.getUTCDate())}`};return{period:a.period,start_date:u(s),end_date:u(i),granularity:a.granularity,timezone:a.timezone}}function Ln(a,t,e=!0){if(typeof a!="number"||!Number.isFinite(a)||typeof t!="number"||!Number.isFinite(t)||t<=0)return{pct:null,label:null,tone:"neutral"};const o=Math.round((a-t)/t*100),n=`${o>0?"+":o<0?"\u2212":""}${Math.abs(o)}% vs per\xEDodo anterior`,r=o===0?"neutral":e?o<0?"ok":"warn":o>0?"ok":"warn";return{pct:o,label:n,tone:r}}const Hp=new Intl.PluralRules("pt-BR");function Qt(a){return typeof a!="number"||!Number.isFinite(a)?"\u2014":Math.round(a).toLocaleString("pt-BR")}function ro(a,t,e){const o=typeof a=="number"&&Number.isFinite(a)?Math.abs(Math.round(a)):0;return Hp.select(o)==="one"&&o===1?t:e}function io(a,t,e){return`${Qt(a)} ${ro(a,t,e)}`}function Ft(a){if(typeof a!="number"||!Number.isFinite(a))return"\u2014";const t=Math.abs(a),e=a<0?"-":"";return t>=1e9?`${e}${new Intl.NumberFormat("pt-BR",{minimumFractionDigits:2,maximumFractionDigits:2}).format(t/1e9)}B`:t>=1e6?`${e}${new Intl.NumberFormat("pt-BR",{minimumFractionDigits:2,maximumFractionDigits:2}).format(t/1e6)}M`:t>=1e3?`${e}${new Intl.NumberFormat("pt-BR",{minimumFractionDigits:1,maximumFractionDigits:1}).format(t/1e3)}k`:Qt(a)}function kt(a){if(typeof a!="number"||!Number.isFinite(a))return"\u2014";const t=Math.abs(a),e=t>0&&t<.01?4:2,o=new Intl.NumberFormat("pt-BR",{minimumFractionDigits:e,maximumFractionDigits:e}).format(t);return a<0?`-US$ ${o}`:`US$ ${o}`}function Ni(a){return typeof a!="number"||!Number.isFinite(a)||a<0?"\u2014":a>=1e3?`${new Intl.NumberFormat("pt-BR",{minimumFractionDigits:2,maximumFractionDigits:2}).format(a/1e3)} s`:`${Math.round(a)} ms`}function Wd(a){if(!a)return"\u2014";const t=Date.parse(a);if(!Number.isFinite(t))return"\u2014";try{return new Date(t).toLocaleString("pt-BR",{day:"2-digit",month:"2-digit",hour:"2-digit",minute:"2-digit"})}catch{return a.slice(0,16).replace("T"," ")}}const Gd=["jan.","fev.","mar.","abr.","mai.","jun.","jul.","ago.","set.","out.","nov.","dez."];function Pn(a){const t=/^(\d{4})-(\d{2})-(\d{2})$/.exec(String(a||"").trim());return t?{year:Number(t[1]),month:Number(t[2]),day:Number(t[3])}:null}function Bo(a,t){const e=Pn(a),o=Pn(t);if(!e||!o)return a&&t&&a===t?a:`${a} a ${t}`;const n=Gd[e.month-1]||String(e.month),r=Gd[o.month-1]||String(o.month);return e.year===o.year&&e.month===o.month&&e.day===o.day?`${e.day} de ${n}`:e.year===o.year&&e.month===o.month?`${e.day} a ${o.day} de ${r}`:e.year===o.year?`${e.day} de ${n} a ${o.day} de ${r}`:`${e.day} de ${n} de ${e.year} a ${o.day} de ${r} de ${o.year}`}function wt(a){var t,e,o,n;return!a||a.status!=="error"?null:Ma((t=a.error)==null?void 0:t.http_status,(e=a.error)==null?void 0:e.message)?Mt:(o=a.error)!=null&&o.http_status?`erro: ${a.error.http_status}`:`erro: ${((n=a.error)==null?void 0:n.message)||"indispon\xEDvel"}`}function lo(a){return a?a.status==="error"?"error":a.status==="stale"||a.source==="cache"?"stale":a.status==="live"||a.status==="empty"?"live":"error":"stale"}function Ci(a,t,e){return t>0?Number.isFinite(a)&&a>0?a:0:Number.isFinite(e)&&e>0?e:0}function Vd(a){if(!Array.isArray(a)||a.length===0)return[];const t=new Map;for(const e of a){const o=typeof e?.status_code=="number"&&Number.isFinite(e.status_code)?e.status_code:0;let n=t.get(o);n||(n={status_code:o,count:0,categories:{},latest_at:null,sample_message:null},t.set(o,n)),n.count+=1;const r=(e?.category||e?.error_type||e?.error_phase||"outro").trim()||"outro";n.categories[r]=(n.categories[r]||0)+1,e!=null&&e.created_at&&(!n.latest_at||e.created_at>n.latest_at)&&(n.latest_at=e.created_at),!n.sample_message&&e!=null&&e.message&&e.message.trim()&&(n.sample_message=e.message.trim())}return Array.from(t.values()).sort((e,o)=>o.count-e.count||o.status_code-e.status_code)}function Hd(a,t){if(!Array.isArray(a)||a.length===0)return[];const e=t&&typeof t=="object"?t:null;return a.map(o=>{var n;const r=e?e[String(o.id)]:void 0,i=typeof o.usage_1d=="number"&&Number.isFinite(o.usage_1d)?Number(o.usage_1d):null,s=typeof o.quota=="number"&&Number.isFinite(o.quota)?o.quota:null,u=typeof o.quota_used=="number"&&Number.isFinite(o.quota_used)?o.quota_used:null,l=r&&typeof r.today_actual_cost=="number"&&Number.isFinite(r.today_actual_cost)?r.today_actual_cost:i,c=r&&typeof r.total_actual_cost=="number"&&Number.isFinite(r.total_actual_cost)?r.total_actual_cost:u!==null&&u>0?u:null;return{id:o.id,name:o.name||`Chave #${o.id}`,status:o.status||"unknown",group_name:((n=o.group)==null?void 0:n.name)||null,today_cost:l,total_cost:c,quota:s,quota_used:u,last_used_at:o.last_used_at||null}}).sort((o,n)=>{const r=o.total_cost??-1,i=n.total_cost??-1;if(i!==r)return i-r;const s=o.today_cost??-1,u=n.today_cost??-1;return u!==s?u-s:o.name.localeCompare(n.name)})}function Jd(a){var t,e,o;if(!a)return[];const n=(t=a.snapshot.data)==null?void 0:t.trend;if(Array.isArray(n)&&n.length>0)return n;const r=(o=(e=a.trendFallback)==null?void 0:e.data)==null?void 0:o.trend;return Array.isArray(r)&&r.length>0?r:[]}function Xd(a){var t;const e=(t=a?.snapshot.data)==null?void 0:t.models;return!Array.isArray(e)||e.length===0?[]:[...e].sort((o,n)=>(n.actual_cost||0)-(o.actual_cost||0)||(n.requests||0)-(o.requests||0))}function Zd(a,t){if(!a)return"";if(t==="hour"){const o=a.match(/(\d{2}:\d{2})/);return o?o[1]:a.slice(-5)}const e=a.match(/(\d{4})-(\d{2})-(\d{2})/);return e?`${e[3]}/${e[2]}`:a}function Qd(a){return a>=500?"danger":a===429||a>=400?"warn":"info"}function Jp(a){const t=a.toLowerCase();return t==="active"?"ok":t==="inactive"||t==="disabled"?"warn":t==="revoked"||t==="expired"?"danger":"neutral"}function jo(a,t){var e;const o=t.state==="live"?"ok":t.state==="stale"?"warn":"danger",n=t.label||(t.state==="live"?"Ao vivo":t.state==="stale"?t.revalidating?"Em cache (atualizando\u2026)":"Em cache":"Erro"),r=Fo(t.updatedAt),i=(e=t.hostUI)==null?void 0:e.RelativeTime,s=t.updatedAt&&typeof i=="function"&&r!==null?a.createElement(i,{timestamp:r}):t.updatedAt?`atualizado ${xn(t.updatedAt)}`:null;return a.createElement("span",{className:"ut-meta","data-state":t.state,title:t.source},a.createElement("span",{className:"ut-meta-status"},a.createElement("span",{className:"ut-dot","data-tone":o,"aria-hidden":"true"}),a.createElement("span",null,n)),s?a.createElement("span",{className:"nm-num"},s):null)}function Mi(a,t,e){return`usage_above_fold_v1:${a}:${t}:${e}`}function xa(a,t){return{status:"empty",data:t,fetched_at:null,source:"none",route:a}}function Xp(a){let t=0,e=0,o=0,n=0,r=0,i=0,s=0,u=0,l=0;for(const c of a){const p=Number(c.cache_creation_tokens||0),m=Number(c.cache_read_tokens||0);t+=Number(c.requests||0),e+=Number(c.input_tokens||0),o+=Number(c.output_tokens||0),n+=p,r+=m,i+=p+m,s+=Number(c.total_tokens||0),u+=Number(c.cost||0),l+=Number(c.actual_cost??c.cost??0)}return{total_requests:t,total_input_tokens:e,total_output_tokens:o,total_cache_creation_tokens:n,total_cache_read_tokens:r,total_cache_tokens:i,total_tokens:s,total_cost:u,total_actual_cost:l,average_duration_ms:0}}function Ai(a,t,e){var o,n,r;const i=e?.now||new Date,s=no(t,i,e?.timezone),u=e?.granularity||s.granularity,l=$l(a,{start_date:s.start_date,end_date:s.end_date,timezone:s.timezone}),c=Il(a,Mi(t,s.start_date,s.end_date));if(!l&&!(c!=null&&c.data))return null;const p=l?.points||[],m=l?.fetched_at||c?.fetched_at||i.toISOString(),d=((o=c?.data)==null?void 0:o.stats)??(p.length>0?Xp(p):null),g=((n=c?.data)==null?void 0:n.previousStats)??null,y=Array.isArray((r=c?.data)==null?void 0:r.models)?c.data.models:[];return{period:t,granularity:u,range:s,stats:{status:d?"stale":"empty",data:d,fetched_at:m,source:"cache",route:"cache:shared"},previousStats:g?{status:"stale",data:g,fetched_at:m,source:"cache",route:"cache:shared"}:null,snapshot:{status:p.length>0||y.length>0?"stale":"empty",data:{generated_at:m,start_date:s.start_date,end_date:s.end_date,granularity:u,trend:p,models:y},fetched_at:m,source:"cache",route:"cache:shared_daily_curve"},trendFallback:null,apiKeys:xa("lazy:api_keys",{items:[],total:0,page:1,page_size:100,pages:0}),apiKeysUsage:xa("lazy:api_keys_usage",{stats:{}}),errors:xa("lazy:errors",{items:[],total:0,page:1,page_size:100,pages:0}),logs:xa("lazy:logs",{items:[],total:0,page:1,page_size:100,pages:0}),logsNotice:null,belowFoldLoaded:!1}}async function Ti(a,t,e){var o;const n=e?.now||new Date,r=no(t,n,e?.timezone),i=Si(r),s=e?.granularity||r.granularity,u=e?.mcpClient||It(a,{getToken:e?.getToken||(()=>null),storage:e?.storage,now:()=>n.getTime()}),l={start_date:r.start_date,end_date:r.end_date,timezone:r.timezone},c=Gt(n.getTime()),[p,m,d]=await Promise.all([u.getUsageStats({...l,todayDateKey:c}),u.fetchDailyUsageCurve({start_date:r.start_date,end_date:r.end_date,timezone:r.timezone,concurrency:e?.maxConcurrency??6,todayDateKey:c}),u.getUsageStats({start_date:i.start_date,end_date:i.end_date,timezone:i.timezone,todayDateKey:c})]),g=((o=m.data)==null?void 0:o.trend)||[],y=m.status==="error"?"error":m.status==="stale"?"stale":g.length>0?"live":"empty",v={status:y,data:y==="error"?null:{generated_at:m.fetched_at||n.toISOString(),start_date:r.start_date,end_date:r.end_date,granularity:s,trend:g,models:[]},fetched_at:m.fetched_at||p.fetched_at,source:m.source,route:"mcp:user_get_usage_stats(above_fold)",error:y==="error"?m.error:void 0};return(p.data||d.data)&&wr(e?.storage,Mi(t,r.start_date,r.end_date),{stats:p.data,previousStats:d.data},p.fetched_at||m.fetched_at||n.toISOString(),"mcp:above_fold"),{period:t,granularity:s,range:r,stats:p,previousStats:d,snapshot:v,trendFallback:null}}async function zi(a,t,e){var o,n,r,i,s,u,l,c;const p=e?.now||new Date,m=e?.mcpClient||It(a,{getToken:e?.getToken||(()=>null),storage:e?.storage,now:()=>p.getTime()}),d={start_date:t.start_date,end_date:t.end_date,timezone:t.timezone},[g,y]=await Promise.all([m.fetchPaginatedUsageLogs({...d,pageSize:100,maxPages:e?.maxLogPages??5}),m.listApiKeys({page:1,page_size:100})]),v=((o=g.data)==null?void 0:o.byModel)||[],f=Gt(p.getTime()),x={},S=((n=g.data)==null?void 0:n.byApiKey)||{},h=Array.isArray((r=y.data)==null?void 0:r.items)?y.data.items:[],N=F=>{if(!F)return!1;const R=Date.parse(F);return Number.isFinite(R)?Gt(R)===f:String(F).slice(0,10)===f},b=h.filter(F=>typeof F.usage_1d=="number"&&Number.isFinite(F.usage_1d)?!1:N(F.last_used_at)||!!S[F.id]).slice(0,12),C=new Map;b.length>0&&typeof m.getUsageStats=="function"&&await gn(b,4,async F=>{try{const R=await m.getUsageStats({api_key_id:F.id,start_date:f,end_date:f,timezone:t.timezone,todayDateKey:f});R.status!=="error"&&R.data&&typeof R.data.total_actual_cost=="number"&&Number.isFinite(R.data.total_actual_cost)&&C.set(F.id,R.data.total_actual_cost)}catch{}});const k=new Set;for(const F of h){k.add(F.id);const R=S[F.id],I=typeof F.usage_1d=="number"&&Number.isFinite(F.usage_1d)?Number(F.usage_1d):null,T=C.has(F.id)?C.get(F.id):null,E=R&&typeof R.today_actual_cost=="number"&&(R.today_requests>0||t.start_date===f)?R.today_actual_cost:null,w=N(F.last_used_at),B=I??T??E??(F.last_used_at&&!w?0:null),L=typeof F.quota_used=="number"&&Number.isFinite(F.quota_used)?F.quota_used:null,X=R&&Number.isFinite(R.actual_cost)?R.actual_cost:null;let M=null;L!==null&&L>0?M=Math.max(L,B??0):X!==null?M=Math.max(X,B??0):B!==null&&(M=B),(B!==null||M!==null)&&(x[String(F.id)]={api_key_id:F.id,today_actual_cost:B??null,total_actual_cost:M??null})}for(const[F,R]of Object.entries(S)){const I=Number(F);k.has(I)||(x[F]={api_key_id:I,today_actual_cost:R.today_requests>0||t.start_date===f?R.today_actual_cost:0,total_actual_cost:R.actual_cost})}const A={status:y.status==="error"?"error":Object.keys(x).length>0?g.status==="stale"?"stale":"live":"empty",data:y.status==="error"?null:{stats:x},fetched_at:g.fetched_at||y.fetched_at,source:g.source,route:"mcp:user_list_usage",error:y.status==="error"?y.error:void 0},z={status:"empty",data:{items:[],total:0,page:1,page_size:100,pages:0},fetched_at:g.fetched_at||y.fetched_at,source:g.source,route:"mcp:unavailable"},_=g.status==="error"?{status:"error",data:null,fetched_at:g.fetched_at,source:g.source,route:g.route,error:g.error}:{status:g.status,data:{items:((i=g.data)==null?void 0:i.items)||[],total:((s=g.data)==null?void 0:s.total)||0,page:1,page_size:((u=g.data)==null?void 0:u.pageSize)||100,pages:((l=g.data)==null?void 0:l.pagesFetched)||1},fetched_at:g.fetched_at,source:g.source,route:g.route,error:g.error};return{models:v,apiKeys:y,apiKeysUsage:A,errors:z,logs:_,logsNotice:((c=g.data)==null?void 0:c.notice)??null,fetchedAt:g.fetched_at||y.fetched_at||p.toISOString()}}async function $i(a,t,e){var o,n,r,i,s;const u=e?.now||new Date,l=no(t,u,e?.timezone),c=Si(l),p=e?.granularity||l.granularity,m={start_date:l.start_date,end_date:l.end_date,timezone:l.timezone},[d,g,y]=await Promise.all([a.getUsageStats(m),a.getDashboardSnapshotV2({...m,granularity:p,include_trend:!0,include_model_stats:!0,include_group_stats:!1}),a.getUsageStats({start_date:c.start_date,end_date:c.end_date,timezone:c.timezone})]);let v=null;g.status!=="error"&&(!Array.isArray((o=g.data)==null?void 0:o.trend)||g.data.trend.length===0)&&(v=await a.getDashboardTrend({...m,granularity:p}));const f=(r=(n=g.data)==null?void 0:n.trend)!=null&&r.length?g.data.trend:(i=v?.data)==null?void 0:i.trend;return p==="day"&&Array.isArray(f)&&f.length>0&&kr(e?.storage,f,{timezone:l.timezone},g.fetched_at||v?.fetched_at||u.toISOString(),g.route),(d.data||y.data)&&wr(e?.storage,Mi(t,l.start_date,l.end_date),{stats:d.data,previousStats:y.data,models:((s=g.data)==null?void 0:s.models)||[]},d.fetched_at||g.fetched_at||u.toISOString(),"rest:above_fold"),{period:t,granularity:p,range:l,stats:d,previousStats:y,snapshot:g,trendFallback:v}}async function Ii(a,t){var e;const o={start_date:t.start_date,end_date:t.end_date,timezone:t.timezone},[n,r,i]=await Promise.all([a.listApiKeys({page:1,page_size:100}),a.listUsageErrors({...o,page:1,page_size:100}),a.listUsage({...o,page:1,page_size:100})]);let s;const u=Array.isArray((e=n.data)==null?void 0:e.items)?n.data.items.map(l=>l.id).filter(l=>typeof l=="number"&&Number.isFinite(l)):[];return u.length>0?s=await a.getApiKeysUsage(u):s={status:n.status==="error"?"error":"empty",data:n.status==="error"?null:{stats:{}},fetched_at:n.fetched_at,source:n.source,route:"/usage/dashboard/api-keys-usage",error:n.error},{models:[],apiKeys:n,apiKeysUsage:s,errors:r,logs:i,logsNotice:null,fetchedAt:s.fetched_at||i.fetched_at||r.fetched_at}}async function Zp(a,t,e){const o=no(t,e?.now,e?.timezone),[n,r]=await Promise.all([$i(a,t,e),Ii(a,o)]);return{period:n.period,granularity:n.granularity,range:n.range,stats:n.stats,previousStats:n.previousStats,snapshot:n.snapshot,trendFallback:n.trendFallback,apiKeys:r.apiKeys,apiKeysUsage:r.apiKeysUsage,errors:r.errors,logs:r.logs,logsNotice:r.logsNotice,belowFoldLoaded:!0}}async function Qp(a,t,e){var o;const n=e?.now||new Date,r=no(t,n,e?.timezone),i=e?.mcpClient||It(a,{getToken:e?.getToken||(()=>null),storage:e?.storage,now:()=>n.getTime()}),[s,u]=await Promise.all([Ti(a,t,{granularity:e?.granularity,now:n,timezone:e?.timezone,mcpClient:i,storage:e?.storage,maxConcurrency:e?.maxConcurrency}),zi(a,r,{now:n,mcpClient:i,storage:e?.storage,maxLogPages:e?.maxLogPages})]),l=((o=s.snapshot.data)==null?void 0:o.trend)||[],c=u.models,p=s.snapshot.status==="error"&&u.logs.status==="error"?"error":s.snapshot.status==="stale"||u.logs.status==="stale"?"stale":l.length>0||c.length>0?"live":"empty",m={status:p,data:p==="error"?null:{generated_at:s.snapshot.fetched_at||u.fetchedAt||n.toISOString(),start_date:s.range.start_date,end_date:s.range.end_date,granularity:s.granularity,trend:l,models:c},fetched_at:s.snapshot.fetched_at||u.fetchedAt||s.stats.fetched_at,source:s.snapshot.source!=="none"?s.snapshot.source:u.logs.source,route:"mcp:user_get_usage_stats+user_list_usage",error:p==="error"?s.snapshot.error||u.logs.error:void 0};return{period:s.period,granularity:s.granularity,range:s.range,stats:s.stats,previousStats:s.previousStats,snapshot:m,trendFallback:null,apiKeys:u.apiKeys,apiKeysUsage:u.apiKeysUsage,errors:u.errors,logs:u.logs,logsNotice:u.logsNotice,belowFoldLoaded:!0}}function Yd(a){const t=a?.react,e=mi(t),o=Ys(t);return function(n){var r,i,s,u,l,c,p,m,d,g,y,v,f,x;const{token:S,loadToken:h,hostUI:N=null,apiClient:b,mcpClient:C,storage:k,now:A}=n,z=A||(()=>new Date),[_,F]=t.useState("7d"),[R,I]=t.useState(null),[T,E]=t.useState(()=>[...oo]),[w,B]=t.useState(()=>Ai(k,"7d",{now:z()})),[L,X]=t.useState(!1),[M,P]=t.useState(!1),[V,ae]=t.useState(()=>typeof IntersectionObserver>"u"),D=t.useRef(null),K=t.useRef(0),te=R||(_==="today"?"hour":"day"),ge=t.useCallback(async()=>S&&S.trim()?S.trim():h?h():null,[S,h]),de=t.useRef(null);de.current?b&&de.current!==b&&(de.current=b):de.current=b||Wt(a,{getToken:ge,storage:k}),t.useEffect(()=>{if(V)return;if(typeof IntersectionObserver>"u"){ae(!0);return}const J=D.current;if(!J)return;const Ae=new IntersectionObserver(Be=>{Be.some(Ve=>Ve.isIntersecting)&&(ae(!0),Ae.disconnect())},{rootMargin:"120px 0px"});return Ae.observe(J),()=>Ae.disconnect()},[V]);const U=t.useCallback(async(J,Ae)=>{P(!0);try{let Be;if(!b&&(C||$t(await ge()))){const Ve=C?null:await ge();Be=await zi(a,J,{now:z(),getToken:()=>Ve,mcpClient:C,storage:k})}else if(de.current)Be=await Ii(de.current,J);else return;if(K.current!==Ae)return;B(Ve=>{var $;if(!Ve)return Ve;const ee=(($=Ve.snapshot.data)==null?void 0:$.models)||[],Q=Be.models.length>0?Be.models:ee,xe=Ve.snapshot.data?{...Ve.snapshot.data,models:Q}:Q.length>0?{generated_at:Be.fetchedAt||z().toISOString(),start_date:Ve.range.start_date,end_date:Ve.range.end_date,granularity:Ve.granularity,trend:[],models:Q}:null;return{...Ve,snapshot:{...Ve.snapshot,data:xe},apiKeys:Be.apiKeys,apiKeysUsage:Be.apiKeysUsage,errors:Be.errors,logs:Be.logs,logsNotice:Be.logsNotice,belowFoldLoaded:!0}})}finally{K.current===Ae&&P(!1)}},[b,C,ge,k]),ie=t.useCallback(async(J,Ae)=>{const Be=++K.current,Ve=z(),$=Ai(k,J,{granularity:Ae,now:Ve});$&&B($),X(!0);try{let ee;if(!b&&(C||$t(await ge()))){const Q=C?null:await ge();ee=await Ti(a,J,{granularity:Ae,now:Ve,getToken:()=>Q,mcpClient:C,storage:k})}else if(de.current)ee=await $i(de.current,J,{granularity:Ae,now:Ve,storage:k});else return;if(K.current!==Be)return;B(Q=>({period:ee.period,granularity:ee.granularity,range:ee.range,stats:ee.stats,previousStats:ee.previousStats,snapshot:ee.snapshot,trendFallback:ee.trendFallback,apiKeys:Q!=null&&Q.belowFoldLoaded&&Q.period===ee.period?Q.apiKeys:xa("lazy:api_keys",{items:[],total:0,page:1,page_size:100,pages:0}),apiKeysUsage:Q!=null&&Q.belowFoldLoaded&&Q.period===ee.period?Q.apiKeysUsage:xa("lazy:api_keys_usage",{stats:{}}),errors:Q!=null&&Q.belowFoldLoaded&&Q.period===ee.period?Q.errors:xa("lazy:errors",{items:[],total:0,page:1,page_size:100,pages:0}),logs:Q!=null&&Q.belowFoldLoaded&&Q.period===ee.period?Q.logs:xa("lazy:logs",{items:[],total:0,page:1,page_size:100,pages:0}),logsNotice:Q!=null&&Q.belowFoldLoaded&&Q.period===ee.period?Q.logsNotice:null,belowFoldLoaded:!1})),V&&U(ee.range,Be)}finally{K.current===Be&&X(!1)}},[b,C,ge,k,V,U]);t.useEffect(()=>{ie(_,te)},[_,te,ie]),t.useEffect(()=>{!V||!w||w.belowFoldLoaded||M||U(w.range,K.current)},[V,w?.range.start_date,w?.range.end_date,w?.belowFoldLoaded,M,U]);const pe=J=>{F(J==="today"||J==="30d"?J:"7d"),I(null)},q=w?.stats||null,oe=((r=w?.previousStats)==null?void 0:r.data)||null,H=w?.snapshot||null,ne=q?.data||null,me=Jd(w),ue=Xd(w),he=Hd((i=w?.apiKeys.data)==null?void 0:i.items,(s=w?.apiKeysUsage.data)==null?void 0:s.stats),Ie=Vd((u=w?.errors.data)==null?void 0:u.items),je=t.useMemo(()=>{var J;return ko(((J=w?.logs.data)==null?void 0:J.items)||[])},[(l=w?.logs.data)==null?void 0:l.items]),Oe=wt(q)||wt(H),G=Oe?"error":lo(q||H),be=q?.fetched_at||H?.fetched_at||null,Ee=Gt(z().getTime()),Ye=N!=null&&N.Tabs?t.createElement(N.Tabs,{items:wi.map(J=>({id:J.id,label:J.label})),value:_,onChange:pe,variant:"segmented"}):t.createElement("div",{className:"nm-segmented",role:"tablist","aria-label":"Per\xEDodo de uso"},...wi.map(J=>t.createElement("button",{key:J.id,type:"button",role:"tab","aria-selected":_===J.id,className:"nm-seg-btn","data-active":_===J.id?"true":"false",onClick:()=>pe(J.id)},J.label))),Fe=t.createElement("div",{className:"nm-shell-header-row",style:{display:"flex",alignItems:"center",justifyContent:"space-between",flexWrap:"wrap",gap:"12px"}},t.createElement("div",{style:{display:"flex",flexDirection:"column",gap:"4px",minWidth:0}},t.createElement("div",{style:{display:"flex",alignItems:"center",gap:"8px",flexWrap:"wrap"}},t.createElement("h3",{className:"nm-shell-title"},"Uso"),Oe?t.createElement("span",{className:"nm-pill","data-tone":"danger"},Oe):null),jo(t,{source:"Sub2API",updatedAt:be,state:G,label:Oe||void 0,revalidating:L&&G==="stale",hostUI:N})),t.createElement("div",{style:{display:"flex",alignItems:"center",gap:"8px",flexWrap:"wrap"}},Ye,t.createElement("button",{type:"button",className:"nm-btn",disabled:L,onClick:()=>void ie(_,te)},L?"Atualizando\u2026":"Atualizar"))),O=ne&&typeof ne.total_cache_tokens=="number"?ne.total_cache_tokens:ne&&(typeof ne.total_cache_creation_tokens=="number"||typeof ne.total_cache_read_tokens=="number")?(ne.total_cache_creation_tokens||0)+(ne.total_cache_read_tokens||0):null,ve=L&&!w?ya(t,{count:4,height:76}):t.createElement("section",{className:"ut-summary","data-section":"usage-kpis"},t.createElement("div",{className:"ut-summary-hero"},t.createElement("div",null,t.createElement("div",{className:"ut-summary-kicker"},"Custo cobrado no per\xEDodo"),t.createElement("div",{className:"ut-summary-cost"},kt(ne?.total_actual_cost)),t.createElement("div",{className:"ut-summary-sub"},ne&&typeof ne.total_cost=="number"?`Pre\xE7o de tabela: ${kt(ne.total_cost)} (total real do servidor)`:w?`Janela ${Bo(w.range.start_date,w.range.end_date)} (total real do servidor)`:"Sem leitura no per\xEDodo")),w?t.createElement("span",{className:"ut-strip-sub"},w.period==="7d"&&w.range.end_date===Ee?`${Bo(w.range.start_date,w.range.end_date)} (6 dias completos + hoje parcial)`:w.period==="today"?`${Bo(w.range.start_date,w.range.end_date)} (hoje, parcial)`:Bo(w.range.start_date,w.range.end_date)):null),t.createElement("div",{className:"ut-summary-strip"},t.createElement("div",{className:"ut-strip-cell"},t.createElement("span",{className:"ut-strip-label"},"Requisi\xE7\xF5es"),t.createElement("span",{className:"ut-strip-val"},Qt(ne?.total_requests)),t.createElement("span",{className:"ut-strip-sub"},q?.status==="stale"?"Cache local":"Chamadas contabilizadas")),t.createElement("div",{className:"ut-strip-cell"},t.createElement("span",{className:"ut-strip-label"},"Tokens"),t.createElement("span",{className:"ut-strip-val"},Ft(ne?.total_tokens)),t.createElement("span",{className:"ut-strip-sub"},ne?`Entrada ${Ft(ne.total_input_tokens)}, sa\xEDda ${Ft(ne.total_output_tokens)}, cache ${Ft(O)}`:"Entrada, sa\xEDda e cache")),t.createElement("div",{className:"ut-strip-cell"},t.createElement("span",{className:"ut-strip-label"},"Dura\xE7\xE3o m\xE9dia"),t.createElement("span",{className:"ut-strip-val"},Ni(ne?.average_duration_ms)),t.createElement("span",{className:"ut-strip-sub"},q?.status==="stale"?"Cache local":"Tempo m\xE9dio por resposta")))),ye=wt(H)||wt(w?.trendFallback),ke=T.length===oo.length,Ke=T.length===1,we=T[0]||"actual_cost",Le=ne&&typeof ne.total_actual_cost=="number"?ne.total_actual_cost:me.reduce((J,Ae)=>J+Number(Ae.actual_cost||0),0),Qe=ne&&typeof ne.total_requests=="number"?ne.total_requests:me.reduce((J,Ae)=>J+Number(Ae.requests||0),0),Xe=ne&&typeof ne.total_tokens=="number"?ne.total_tokens:me.reduce((J,Ae)=>J+Number(Ae.total_tokens||0),0),He=Ln(Le,oe?.total_actual_cost,!0),Z=Ln(Qe,oe?.total_requests,!1),j=Ln(Xe,oe?.total_tokens,!1),ce={actual_cost:{id:"actual_cost",label:"Custo",totalLabel:kt(Le),deltaLabel:He.label,deltaTone:He.tone,tone:"accent",accentColor:"var(--affordance-accent-prominent, var(--nm-primary, AccentColor))",formatValue:kt},requests:{id:"requests",label:"Requisi\xE7\xF5es",totalLabel:Qt(Qe),deltaLabel:Z.label,deltaTone:Z.tone,tone:"info",formatValue:Qt},total_tokens:{id:"total_tokens",label:"Tokens",totalLabel:Ft(Xe),deltaLabel:j.label,deltaTone:j.tone,tone:"ok",formatValue:Ft}},le=T.map(J=>ce[J]),Me=me.map(J=>{const Ae=Zd(J.date,te),Be=te==="day"&&String(J.date||"").slice(0,10)===Ee;return{id:J.date,label:Ae,tooltipTitle:Be?`${Ae} (hoje, parcial)`:Ae,isPartialToday:Be,values:{actual_cost:Number(J.actual_cost||0),requests:Number(J.requests||0),total_tokens:Number(J.total_tokens||0)},formattedValues:{actual_cost:kt(J.actual_cost),requests:Qt(J.requests),total_tokens:Ft(J.total_tokens)}}}),Ge=J=>we==="requests"?Qt(J):we==="total_tokens"?Ft(J):kt(J),Pe=me.map(J=>{const Ae=Zd(J.date,te),Be=te==="day"&&String(J.date||"").slice(0,10)===Ee,Ve=we==="requests"?J.requests:we==="total_tokens"?J.total_tokens:J.actual_cost;return{id:J.date,label:Ae,value:Ve,isPartialToday:Be,tooltipTitle:Be?`${Ae} (hoje, parcial)`:Ae,tooltipValue:Ge(Ve),tooltipSub:`${Ft(J.total_tokens)} ${ro(J.total_tokens,"token","tokens")}, ${io(J.requests,"requisi\xE7\xE3o","requisi\xE7\xF5es")}`}}),Ne=t.createElement("section",{className:"ui-card-pad","data-section":"usage-trend","data-trend-mode":Ke?"single":"multiples","data-selected-metrics":T.join(",")},t.createElement("div",{className:"ut-section-head"},t.createElement("div",{style:{display:"flex",alignItems:"center",gap:"8px",flexWrap:"wrap"}},t.createElement("h4",{className:"ut-section-title"},"Tend\xEAncia"),t.createElement("span",{className:"nm-pill"},te==="hour"?"por hora":"por dia"),ye?t.createElement("span",{className:"nm-pill","data-tone":"danger"},ye):null),t.createElement("div",{style:{display:"flex",alignItems:"center",gap:"6px",flexWrap:"wrap"}},t.createElement("div",{className:"nm-segmented ut-metric-chips",role:"group","aria-label":"M\xE9tricas da tend\xEAncia"},t.createElement("button",{key:"all",type:"button",className:"nm-seg-btn","data-metric-chip":"all","data-active":ke?"true":"false","aria-pressed":ke,onClick:()=>E(J=>_i(J,"all"))},"Todas"),...[{id:"actual_cost",label:"Custo"},{id:"requests",label:"Requisi\xE7\xF5es"},{id:"total_tokens",label:"Tokens"}].map(J=>{const Ae=!ke&&T.includes(J.id);return t.createElement("button",{key:J.id,type:"button",className:"nm-seg-btn","data-metric-chip":J.id,"data-active":Ae?"true":"false","aria-pressed":Ae,title:`Mostrar s\xF3 ${J.label} (\u2318 ou Ctrl+clique para combinar)`,onClick:Be=>E(Ve=>_i(Ve,J.id,{multi:!!(Be!=null&&Be.metaKey||Be!=null&&Be.ctrlKey)}))},J.label)})),t.createElement("div",{className:"nm-segmented",role:"group","aria-label":"Granularidade da tend\xEAncia"},...[{id:"hour",label:"Hora"},{id:"day",label:"Dia"}].map(J=>t.createElement("button",{key:J.id,type:"button",className:"nm-seg-btn","data-granularity-btn":J.id,"data-active":te===J.id?"true":"false",onClick:()=>I(J.id)},J.label))))),ye?Et(t,{title:`Falha ao carregar tend\xEAncia (${ye})`,description:((c=H?.error)==null?void 0:c.message)||"A API n\xE3o respondeu para o per\xEDodo selecionado.",hostUI:N}):L&&me.length===0?ya(t,{count:3,height:68}):me.length>0?Ke?t.createElement(e,{points:Pe,width:680,height:160,tone:we==="actual_cost"?"accent":we==="requests"?"info":"ok",accentColor:we==="actual_cost"?"var(--affordance-accent-prominent, var(--nm-primary, AccentColor))":void 0,panelBgColor:"var(--nm-card-bg, var(--bg-panel, Canvas))",gridColor:"var(--nm-border, var(--border-primary))",mutedColor:"var(--nm-muted, var(--text-tertiary))",borderStrongColor:"var(--nm-border-strong, var(--border-prominent))",surfaceInsetColor:"var(--nm-surface-inset, var(--surface-inset, Canvas))",fixedReadout:!0,readoutMetricId:we,readoutMetricLabel:ce[we].label,ariaLabel:`Gr\xE1fico de tend\xEAncia de ${ce[we].label}`}):t.createElement(o,{series:le,points:Me,width:680,rowHeight:74,ariaLabel:"Tend\xEAncia em pequenos m\xFAltiplos sincronizados"}):Et(t,{title:"Sem s\xE9rie temporal no per\xEDodo",description:"Nenhum ponto de consumo retornado pelo gateway para esta janela.",hostUI:N})),dt=!V||M&&!(w!=null&&w.belowFoldLoaded),Ze=ue.slice(0,12),Yt=Ze.reduce((J,Ae)=>Math.max(J,Number(Ae.actual_cost||0)),0),Bt=((p=w?.logs.data)==null?void 0:p.total)??0,ea=((d=(m=w?.logs.data)==null?void 0:m.items)==null?void 0:d.length)??0,Lt=w!=null&&w.logsNotice?Bt>ea?`${w.logsNotice} de ${Qt(Bt)}`:w.logsNotice:null,_a=Ze.reduce((J,Ae)=>J+Number(Ae.actual_cost||0),0),ta=t.createElement("section",{className:"ui-card-pad","data-section":"usage-models"},t.createElement("div",{className:"ut-section-head"},t.createElement("div",{style:{display:"flex",alignItems:"center",gap:"8px",flexWrap:"wrap"}},t.createElement("h4",{className:"ut-section-title"},"Ranking de modelos"),Lt?t.createElement("span",{className:"nm-pill"},Lt):null),jo(t,{source:w!=null&&w.logsNotice?"mcp:user_list_usage":"snapshot-v2",updatedAt:w?.logs.fetched_at||H?.fetched_at||null,state:lo(w!=null&&w.logsNotice?w?.logs:H),label:wt(H)||void 0,hostUI:N})),Lt&&Ze.length>0?t.createElement("div",{className:"ut-strip-sub",style:{marginBottom:"8px"}},`Subtotal na amostra: ${kt(_a)} (n\xE3o inclui requisi\xE7\xF5es mais antigas fora da amostra)`):null,dt&&ue.length===0?ya(t,{count:4,height:32}):wt(H)?Et(t,{title:`Ranking indispon\xEDvel (${wt(H)})`,description:(g=H?.error)==null?void 0:g.message,hostUI:N}):ue.length===0?Et(t,{title:"Sem consumo por modelo",description:"Nenhuma requisi\xE7\xE3o registrada no per\xEDodo selecionado.",hostUI:N}):Mn(t,{items:Ze.map(J=>({id:J.model,label:J.model,leading:lt(t,{model:J.model,size:16,hostUI:N}),value:Ci(J.actual_cost,Yt,J.requests),valueLabel:`${kt(J.actual_cost)} (${io(J.requests,"requisi\xE7\xE3o","requisi\xE7\xF5es")})`,secondaryLabel:`${Ft(J.total_tokens)} ${ro(J.total_tokens,"token","tokens")}`,tone:"accent"})),ariaLabel:Yt>0?"Ranking de modelos por custo cobrado":"Ranking de modelos por requisi\xE7\xF5es"})),ut=wt(w?.apiKeys)||wt(w?.apiKeysUsage),_t=t.createElement("section",{className:"ui-card","data-section":"usage-api-keys"},t.createElement("div",{style:{display:"flex",alignItems:"center",justifyContent:"space-between",flexWrap:"wrap",gap:"8px",padding:"14px 16px 10px"}},t.createElement("div",{style:{display:"flex",alignItems:"center",gap:"8px",flexWrap:"wrap"}},t.createElement("h4",{className:"ut-section-title"},"Chaves de API"),ut?t.createElement("span",{className:"nm-pill","data-tone":"danger"},ut):null),jo(t,{source:"api-keys-usage",updatedAt:w?.apiKeysUsage.fetched_at||w?.apiKeys.fetched_at||null,state:ut?"error":lo(w?.apiKeys),label:ut||void 0,hostUI:N})),dt&&he.length===0?t.createElement("div",{style:{padding:"0 16px 16px"}},ya(t,{count:3,height:34})):wt(w?.apiKeys)?t.createElement("div",{style:{padding:"0 16px 16px"}},Et(t,{title:`Chaves indispon\xEDveis (${wt(w?.apiKeys)})`,description:(y=w?.apiKeys.error)==null?void 0:y.message,hostUI:N})):he.length===0?t.createElement("div",{style:{padding:"0 16px 16px"}},Et(t,{title:"Nenhuma chave de API encontrada",description:"Crie ou vincule uma chave na conta NexusMind para acompanhar o consumo por chave.",hostUI:N})):t.createElement("div",{style:{width:"100%",overflowX:"auto"}},t.createElement("table",{className:"nm-table"},t.createElement("thead",null,t.createElement("tr",null,t.createElement("th",null,"Chave"),t.createElement("th",null,"Status"),t.createElement("th",null,"Hoje"),t.createElement("th",null,"Acumulado"),t.createElement("th",null,"Cota"),t.createElement("th",null,"\xDAltimo uso"))),t.createElement("tbody",null,...he.map(J=>{const Ae=J.quota!==null&&J.quota>0?`${kt(J.quota_used)} / ${kt(J.quota)}`:J.quota===0?"ilimitada":"\u2014";return t.createElement("tr",{key:J.id},t.createElement("td",null,t.createElement("div",{style:{fontWeight:600}},J.name),J.group_name?t.createElement("div",{style:{fontSize:"11.5px",color:"var(--nm-muted)"}},J.group_name):null),t.createElement("td",null,t.createElement("span",{className:"nm-pill","data-tone":Jp(J.status)},J.status)),t.createElement("td",{className:"nm-num"},kt(J.today_cost)),t.createElement("td",{className:"nm-num"},kt(J.total_cost)),t.createElement("td",{className:"nm-num"},Ae),t.createElement("td",{className:"nm-num"},Wd(J.last_used_at)))}))))),et=wt(w?.errors),sa=t.createElement("section",{className:"ui-card-pad","data-section":"usage-errors"},t.createElement("div",{className:"ut-section-head"},t.createElement("div",{style:{display:"flex",alignItems:"center",gap:"8px",flexWrap:"wrap"}},t.createElement("h4",{className:"ut-section-title"},"Erros por status HTTP"),et?t.createElement("span",{className:"nm-pill","data-tone":"danger"},et):null),jo(t,{source:"/usage/errors",updatedAt:w?.errors.fetched_at||null,state:lo(w?.errors),label:et||void 0,hostUI:N})),dt&&Ie.length===0?ya(t,{count:3,height:32}):et?Et(t,{title:`Falha ao consultar erros (${et})`,description:((v=w?.errors.error)==null?void 0:v.http_status)===403?"Visualiza\xE7\xE3o de erros por usu\xE1rio desabilitada no servidor ou sem permiss\xE3o.":(f=w?.errors.error)==null?void 0:f.message,hostUI:N}):Ie.length===0?Et(t,{title:"Nenhum erro no per\xEDodo",description:"Nenhuma requisi\xE7\xE3o com falha retornada por /usage/errors nesta janela.",hostUI:N}):t.createElement("div",{style:{display:"flex",flexDirection:"column",gap:"8px"}},...Ie.map(J=>{const Ae=Object.entries(J.categories).sort((Be,Ve)=>Ve[1]-Be[1]).map(([Be,Ve])=>`${Be} (${Ve})`).join(", ");return t.createElement("div",{key:J.status_code,className:"nm-list-row",style:{padding:"8px 0"}},t.createElement("div",{style:{display:"flex",flexDirection:"column",gap:"2px",minWidth:0}},t.createElement("div",{style:{display:"flex",alignItems:"center",gap:"8px",flexWrap:"wrap"}},t.createElement("span",{className:"nm-pill","data-tone":Qd(J.status_code)},`HTTP ${J.status_code}`),t.createElement("span",{style:{fontSize:"12px",color:"var(--nm-fg-secondary)"}},Ae)),J.sample_message?t.createElement("span",{style:{fontSize:"11.5px",color:"var(--nm-muted)",overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}},J.sample_message):null),eo(t,{kind:"custom",label:ro(J.count,"ocorr\xEAncia","ocorr\xEAncias"),value:Qt(J.count),tone:Qd(J.status_code)}))}))),zt=wt(w?.logs),Da=je.totals.attributed_requests>0,Sa=je.agents.reduce((J,Ae)=>Math.max(J,Number(Ae.actual_cost||0)),0),Na=t.createElement("section",{className:"ui-card-pad","data-section":"usage-by-agent"},t.createElement("div",{className:"ut-section-head"},t.createElement("div",{style:{display:"flex",alignItems:"center",gap:"8px",flexWrap:"wrap"}},t.createElement("h4",{className:"ut-section-title"},"Por agente"),t.createElement("span",{className:"nm-pill nm-mono"},`${Ba}<slug>`),Lt?t.createElement("span",{className:"nm-pill"},Lt):null,zt?t.createElement("span",{className:"nm-pill","data-tone":"danger"},zt):null),jo(t,{source:"/usage",updatedAt:w?.logs.fetched_at||null,state:lo(w?.logs),label:zt||void 0,hostUI:N})),dt&&!Da?ya(t,{count:3,height:32}):zt?Et(t,{title:`Logs de uso indispon\xEDveis (${zt})`,description:(x=w?.logs.error)==null?void 0:x.message,hostUI:N}):Da?t.createElement("div",{style:{display:"flex",flexDirection:"column",gap:"12px"}},je.totals.unattributed_requests>0?t.createElement("div",{className:"ut-strip-sub"},`${io(je.totals.unattributed_requests,"requisi\xE7\xE3o","requisi\xE7\xF5es")} sem session_id (chamadas diretas ao gateway fora do Roteador Local).`):null,Mn(t,{items:je.agents.map(J=>{const Ae=J.agent!==pa;return{id:J.agent,label:J.agent,value:Ci(J.actual_cost,Sa,J.requests),valueLabel:`${kt(J.actual_cost)} (${io(J.requests,"requisi\xE7\xE3o","requisi\xE7\xF5es")})`,secondaryLabel:`${Ft(J.tokens.total)} ${ro(J.tokens.total,"token","tokens")}, p50 ${Ni(J.duration_ms.p50)}`,tone:Ae?"accent":"info"}}),ariaLabel:Sa>0?"Consumo agrupado por agente":"Requisi\xE7\xF5es agrupadas por agente"})):Et(t,{title:"Agentes ainda n\xE3o se identificam nas requisi\xE7\xF5es",description:je.totals.unattributed_requests>0?`${io(je.totals.unattributed_requests,"requisi\xE7\xE3o","requisi\xE7\xF5es")} no per\xEDodo ${je.totals.unattributed_requests===1?"chegou":"chegaram"} sem session_id "${Ba}<slug>". Assim que os agentes enviarem o cabe\xE7alho de sess\xE3o, o custo por agente aparece aqui.`:`Nenhuma requisi\xE7\xE3o identificada com session_id "${Ba}<slug>" neste per\xEDodo.`,hostUI:N}));return t.createElement("div",{className:"nm-shell-body","data-usage-tab":"true","data-usage-period":_},t.createElement("style",{"data-usage-tab-css":"true"},Vp),Fe,ve,Ne,t.createElement("div",{ref:D,className:"ut-below-fold","data-below-fold":"true","data-below-fold-visible":V?"true":"false","data-below-fold-loaded":w!=null&&w.belowFoldLoaded?"true":"false"},t.createElement("div",{className:"ut-grid2"},ta,sa),_t,Na))}}const Ko=Object.freeze({ok:"#3dd68c",warn:"#fbbf24",danger:"#f87171",info:"#60a5fa"}),Ei=`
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
`,eu="1.1",Dn="nexusmind_router",Fi=`${lr.replace(/\/+$/,"")}/v1`,Yp=new Set(["chat","image","video","audio","embedding","classifier"]),em=["minimal","low","medium","high"],tm=["xhigh","max"],tu=new Set(["off","minimal","low","medium","high","xhigh","max"]),am=/(?:^|[/_-])(veo|sora|kling|runway|video)(?:[/_.\d-]|$)/i,om=/(?:^|[/_-])(imagen|dall-?e|gpt-image|flux|stable-diffusion|midjourney|nano-banana|grok-imagine|image)(?:[/_.\d-]|$)/i,nm=/(?:^|[/_-])(tts|whisper|transcribe|transcription|speech|audio|lyria|music|chirp|voice)(?:[/_.\d-]|$)/i,rm=/(?:^|[/_-])(embed|embedding|embeddings|bge|e5)(?:[/_.\d-]|$)/i,im=/(?:^|[/_-])(safety-guard|guard|moderation|moderator|classifier|shieldgemma|llama-guard)(?:[/_.\d-]|$)/i,au=Object.freeze([{id:"tier/vip-iris",tier:"vip-iris",controlPlaneGroup:"group/vip-iris",contextWindow:131072,maxTokens:8192},{id:"tier/diretoria",tier:"diretoria",controlPlaneGroup:"group/vip-leadership",contextWindow:2e5,maxTokens:8192},{id:"tier/frontier",tier:"frontier",controlPlaneGroup:"group/frontier",contextWindow:1048576,maxTokens:65536},{id:"tier/reasoning",tier:"reasoning",controlPlaneGroup:"group/reasoning",contextWindow:1048576,maxTokens:65536},{id:"tier/code",tier:"code",controlPlaneGroup:"group/code",contextWindow:1048576,maxTokens:65536},{id:"tier/fast",tier:"fast",controlPlaneGroup:"group/fast",contextWindow:1048576,maxTokens:65536}]);function ou(a){const t=typeof a=="string"?{id:a}:a;if(typeof t?.type=="string"){const o=t.type.trim().toLowerCase();if(Yp.has(o))return o}const e=String(t?.id||"").trim().toLowerCase();return e?am.test(e)?"video":om.test(e)?"image":nm.test(e)?"audio":rm.test(e)?"embedding":im.test(e)?"classifier":"chat":"chat"}function Un(a){return a?!a.type||a.type==="chat":!1}function Oi(a,t){const e=String(a||t||"").trim().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/^nexusmind[\s_-]*/i,"").replace(/[^a-zA-Z0-9]+/g,"_").replace(/^_+|_+$/g,"").toUpperCase();if(!e)return["NEXUSMIND_API_KEY"];const o=`NEXUSMIND_${e}_API_KEY`;return o==="NEXUSMIND_API_KEY"?[o]:[o,"NEXUSMIND_API_KEY"]}function nu(a,t,e=ft){const o=String(t||"").trim().toLowerCase();let n=String(e||ft).replace(/\/+$/,"");if(n.endsWith("/v1")&&(n=n.slice(0,-3)),o===Dn)return{api:"openai-completions",baseUrl:Fi};if(o==="nexusmind_responses"||String(a||"").trim().toLowerCase()==="responses")return{api:"openai-responses",baseUrl:`${n}/v1`};const r=Rt(a,o);return r==="gemini"?{api:"google-generative-ai",baseUrl:`${n}/v1beta`}:r==="antigravity"?{api:"google-generative-ai",baseUrl:`${n}/antigravity/v1beta`}:r==="anthropic"?{api:"anthropic-messages",baseUrl:n}:r==="openai"?{api:"openai-responses",baseUrl:`${n}/v1`}:r==="grok"?{api:"openai-completions",baseUrl:`${n}/v1`}:{api:"openai-completions",baseUrl:`${n}/v1`}}function ru(a,t,e,o=ft){if(Rt(t,e)!=="antigravity")return null;let n=String(o||ft).replace(/\/+$/,"");return n.endsWith("/v1")&&(n=n.slice(0,-3)),String(a||"").trim().toLowerCase().includes("claude")?{api:"anthropic-messages",baseUrl:`${n}/antigravity`}:null}function iu(a){if(a.thinkingLevelMap&&typeof a.thinkingLevelMap=="object"&&!Array.isArray(a.thinkingLevelMap)){const n={};for(const[r,i]of Object.entries(a.thinkingLevelMap)){const s=String(r||"").trim().toLowerCase();tu.has(s)&&(i===null||typeof i=="string")&&(n[s]=i)}return Object.keys(n).length>0?n:void 0}const t=Array.isArray(a.reasoningEfforts)?a.reasoningEfforts:Array.isArray(a.thinkingLevels)?a.thinkingLevels:null;if(!t||t.length===0)return;const e=new Set(t.map(n=>String(n||"").trim().toLowerCase()).filter(n=>tu.has(n)));if(e.size===0)return;const o={};for(const n of em)o[n]=e.has(n)?n:null;for(const n of tm)e.has(n)&&(o[n]=n);return Object.keys(o).length>0?o:void 0}function lu(a){return Number(a.toFixed(6))}function Rn(a,t){if(typeof a!="number"||!Number.isFinite(a)||a<0)return;const e=typeof t=="number"&&Number.isFinite(t)&&t>0?t:1,o=a>0&&a<.01?a*1e6:a;return lu(o*e)}function su(a,t){const e=Rt(a,t),o=_r[e];return o?{ctx:o.defaultCtx,out:o.defaultOut}:{ctx:131072,out:8192}}function du(a,t){const e=typeof a=="string"?{id:a}:a,o=String(e?.id||"").trim();if(!o)return null;const n=String(e.display_name||e.name||o).trim()||o,r=ou(e),i={id:o,name:n,type:r};if(e.api&&e.baseUrl)i.api=e.api,i.baseUrl=e.baseUrl;else if(t!=null&&t.platform||t!=null&&t.providerId){const m=ru(o,t.platform,t.providerId,t.gatewayOrigin);m&&(i.api=m.api,i.baseUrl=m.baseUrl)}const s=typeof e.contextWindow=="number"?e.contextWindow:e.context_window,u=typeof e.maxTokens=="number"?e.maxTokens:e.max_tokens,l=t?.ensureChatLimits!==!1;if(typeof s=="number"&&Number.isFinite(s)&&s>0)i.contextWindow=Math.floor(s);else if(r==="chat"&&l){const m=su(t?.platform,t?.providerId),d=typeof t?.defaultCtx=="number"&&t.defaultCtx>0?t.defaultCtx:m.ctx;i.contextWindow=Math.floor(d)}if(typeof u=="number"&&Number.isFinite(u)&&u>0)i.maxTokens=Math.floor(u);else if(r==="chat"&&l){const m=su(t?.platform,t?.providerId),d=typeof t?.defaultOut=="number"&&t.defaultOut>0?t.defaultOut:m.out;i.maxTokens=Math.floor(d)}typeof e.reasoning=="boolean"?i.reasoning=e.reasoning:typeof e.supportsReasoningEffort=="boolean"&&(i.reasoning=e.supportsReasoningEffort);const c=iu(e);if(c&&(i.thinkingLevelMap=c,i.reasoning===void 0&&(i.reasoning=!0)),Array.isArray(e.input)){const m=e.input.filter(d=>d==="text"||d==="image");m.length>0&&(i.input=Array.from(new Set(m)))}if(e.cost&&typeof e.cost=="object"){const m={};for(const d of["input","output","cacheRead","cacheWrite"]){const g=e.cost[d];typeof g=="number"&&Number.isFinite(g)&&g>=0&&(m[d]=lu(g))}Object.keys(m).length>0&&(i.cost=m)}else if(t!=null&&t.pricing&&typeof t.pricing=="object"){const m=t.pricing,d=t?.rateMultiplier??1,g={},y=Rn(m.input_price,d),v=Rn(m.output_price,d),f=Rn(m.cache_read_price,d),x=Rn(m.cache_write_price,d);y!==void 0&&(g.input=y),v!==void 0&&(g.output=v),f!==void 0&&(g.cacheRead=f),x!==void 0&&(g.cacheWrite=x),Object.keys(g).length>0&&(i.cost=g),typeof m.image_input_price=="number"&&Number.isFinite(m.image_input_price)&&!i.input&&(i.input=["text","image"])}const p=t?.tier||e.tier;return p&&String(p).trim()&&(i.tier=String(p).trim()),i}function uu(a,t){const e=t&&typeof t.manualTierLadders=="object"&&t.manualTierLadders?t.manualTierLadders:{},o=a&&typeof a.tierFallbackGroups=="object"&&a.tierFallbackGroups?a.tierFallbackGroups:{};return au.map(n=>{const r=Array.isArray(e[n.controlPlaneGroup])?e[n.controlPlaneGroup]:null,i=Array.isArray(o[n.controlPlaneGroup])?o[n.controlPlaneGroup]:null,s=(r&&r.length>0?r:i||[]).find(u=>u&&typeof u.model=="string"&&u.model.trim());return{id:n.id,tier:n.tier,controlPlaneGroup:n.controlPlaneGroup,underlyingModel:s?String(s.model).trim():null,underlyingProvider:s&&s.provider?String(s.provider).trim():null,contextWindow:n.contextWindow,maxTokens:n.maxTokens}})}function cu(a,t=Fi){return{id:Dn,name:"NexusMind Local Router",api:"openai-completions",baseUrl:t,authEnvVars:["NEXUSMIND_ROUTER_API_KEY","NEXUSMIND_API_KEY"],models:a.map(e=>({id:e.id,name:e.underlyingModel?`${e.id} (${e.underlyingModel})`:e.id,type:"chat",contextWindow:e.contextWindow,maxTokens:e.maxTokens,tier:e.tier}))}}function pu(a){const t=[];for(const e of a.groups)!e.providerId||e.models.length===0||!e.models.some(o=>Un(o))||t.push({id:e.providerId,name:e.displayName||e.groupName||e.providerId,api:e.api,baseUrl:e.baseUrl,authEnvVars:Array.isArray(e.authEnvVars)&&e.authEnvVars.length>0?[...e.authEnvVars]:Oi(e.groupName,e.providerId),models:e.models.map(o=>({...o}))});return a.includeRouter&&Array.isArray(a.tiers)&&a.tiers.length>0&&t.push(cu(a.tiers,a.routerBaseUrl)),{version:eu,generatedAt:a.generatedAt||new Date().toISOString(),source:`nexusmind-buzz-plugin@${a.sourceVersion||"dev"}`,providers:t}}function lm(a,t={}){const e={};for(const o of a.providers||[]){if(!(o!=null&&o.id)||!Array.isArray(o.models)||o.models.length===0)continue;const n=o.models.filter(l=>Un(l));if(n.length===0)continue;const r=t[o.id]||{},i=r.engine==="anthropic"||o.api==="anthropic-messages"?"anthropic":"openai",s=r.api_key_env||(o.id===Dn?"OPENAI_API_KEY":i==="anthropic"?"ANTHROPIC_API_KEY":"OPENAI_API_KEY"),u=r.base_url||(o.api==="google-generative-ai"?st:o.baseUrl);e[o.id]={name:o.id,engine:i,display_name:r.display_name||o.name||o.id,description:r.description||`Provedor ${o.name||o.id} via NexusMind`,base_url:u,api_key_env:s,models:n.map(l=>{const c={name:l.id};return typeof l.contextWindow=="number"&&l.contextWindow>0&&(c.context_limit=l.contextWindow),typeof l.maxTokens=="number"&&l.maxTokens>0&&(c.max_tokens=l.maxTokens),c})}}return e}async function Li(a,t){const e=(t.now?t.now():new Date).toISOString(),o=String(t.gatewayOrigin||ft).replace(/\/+$/,""),n=`${String(t.gatewayOpenAiBaseUrl||`${o}/v1`).replace(/\/+$/,"")}/models`,r=t.localKeys||{},i=t.pricingByModel||{},s=new Set((t.disabledModels||[]).map(v=>String(v||"").trim())),u=t.timeoutMs??14e3,l=[],c={},p=new Map,m=await Promise.all((t.groups||[]).map(async v=>{var f;const{api:x,baseUrl:S}=nu(v.platformKey,v.id,o),h=Oi(v.groupName,v.id),N=(na(v.defaultKey)?v.defaultKey.trim():"")||(na(r[v.id])?r[v.id].trim():"");if(!N){const b=!!v.hasActiveKey,C=b?{code:"missing_local_secret",providerId:v.id,groupName:v.groupName,message:`chave ${v.groupName} sem segredo neste computador`}:{code:"missing_group_key",providerId:v.id,groupName:v.groupName,message:`grupo ${v.groupName} sem chave`};return l.push(C),c[v.id]=[],{providerId:v.id,groupId:v.groupId,groupName:v.groupName,displayName:v.displayName,platform:v.platformKey,api:x,baseUrl:S,authEnvVars:h,rateMultiplier:v.rateMultiplier,status:b?"missing_secret":"missing_key",warning:C,error:null,models:[],rawModelIds:[]}}if(typeof((f=a?.host)==null?void 0:f.request)!="function"){const b={code:"fetch_error",providerId:v.id,groupName:v.groupName,message:`host.request indispon\xEDvel ao consultar ${v.groupName}`};return l.push(b),c[v.id]=[],{providerId:v.id,groupId:v.groupId,groupName:v.groupName,displayName:v.displayName,platform:v.platformKey,api:x,baseUrl:S,authEnvVars:h,rateMultiplier:v.rateMultiplier,status:"error",warning:b,error:b.message,models:[],rawModelIds:[]}}try{const b=await a.host.request({url:n,method:"GET",headers:{Authorization:`Bearer ${N}`,Accept:"application/json","User-Agent":"BuzzDesktop/NexusMindCatalog"},timeoutMs:u});if(b.status<200||b.status>=300){const F={code:"fetch_error",providerId:v.id,groupName:v.groupName,message:`falha HTTP ${b.status} ao consultar modelos de ${v.groupName}`};return l.push(F),c[v.id]=[],{providerId:v.id,groupId:v.groupId,groupName:v.groupName,displayName:v.displayName,platform:v.platformKey,api:x,baseUrl:S,authEnvVars:h,rateMultiplier:v.rateMultiplier,status:"error",warning:F,error:F.message,models:[],rawModelIds:[]}}const C=b.body?JSON.parse(b.body):{},k=Array.isArray(C?.data)?C.data:[],A=new Set,z=[],_=[];for(const F of k){const R=String(F?.id||"").trim();if(!R||A.has(R)||(A.add(R),_.push(R),s.has(R)))continue;const I=i[R]||i[R.toLowerCase()]||null,T=du(F,{pricing:I,rateMultiplier:v.rateMultiplier,platform:v.platformKey,providerId:v.id,gatewayOrigin:o,defaultCtx:v.defaultCtx,defaultOut:v.defaultOut});T&&z.push(T);const E=p.get(R);E?E.groups.includes(v.id)||E.groups.push(v.id):p.set(R,{...F,id:R,type:T?.type||"chat",groups:[v.id],primaryGroup:v.id})}return c[v.id]=z.filter(F=>Un(F)).map(F=>F.id),{providerId:v.id,groupId:v.groupId,groupName:v.groupName,displayName:v.displayName,platform:v.platformKey,api:x,baseUrl:S,authEnvVars:h,rateMultiplier:v.rateMultiplier,status:"ok",warning:null,error:null,models:z,rawModelIds:_}}catch(b){const C=b!=null&&b.message?String(b.message):"erro de rede",k={code:"fetch_error",providerId:v.id,groupName:v.groupName,message:`erro ao consultar ${v.groupName}: ${C}`};return l.push(k),c[v.id]=[],{providerId:v.id,groupId:v.groupId,groupName:v.groupName,displayName:v.displayName,platform:v.platformKey,api:x,baseUrl:S,authEnvVars:h,rateMultiplier:v.rateMultiplier,status:"error",warning:k,error:C,models:[],rawModelIds:[]}}})),d=uu(t.controlPlane,t.routingPolicy),g=pu({groups:m,tiers:d,includeRouter:t.includeRouter!==!1,sourceVersion:t.sourceVersion,generatedAt:e}),y=Array.from(p.values()).sort((v,f)=>String(v.id||"").localeCompare(String(f.id||"")));return{generatedAt:e,groups:m,catalog:g,warnings:l,modelsByProvider:c,flatModels:y,tiers:d}}const Pi=null;function mu(a){var t;const e=a.limit!==void 0?a.limit:Pi,o=typeof e=="number"&&e>0?Math.max(1,e):null,n=a.usageByModel||{},r=a.liveProbes||{},i=Ea(),s=a.groups&&Object.keys(a.groups).length>0?a.groups:Ot(),u={};for(const[d,g]of Object.entries(r))(g?.status==="ok"||g?.status==="error")&&(u[d]={status:g.status,latency:g.latency,errorMsg:g.errorMsg});const l=ha({catalogModels:a.catalogModels||[],groups:s,usageByModel:n,usageSampleSize:a.usageSampleSize||0,liveProbes:u,tier:"geral",avoidFree:!i.forceFree,policy:i}),c=new Map,p=new Map;for(const d of l.models||[])d!=null&&d.model&&(c.set(d.model,typeof d.score=="number"?d.score:0),p.set(d.model,typeof d.calls=="number"?d.calls:0));const m={};for(const[d,g]of Object.entries(a.groupModelsMap)){const y=Array.from(new Set((g||[]).filter(Boolean))),v=(t=s[d])==null?void 0:t.defaultModel,f=y.map(x=>{var S;const h=x.toLowerCase(),N=u[x],b=p.get(x)??Number(((S=n[x])==null?void 0:S.calls)||0),C=tn(x,"tier2_balanced"),k=c.get(x)??C.capability+C.tierMatch,A=h.includes(":free")||h.includes("-free")||h.endsWith("free");let z=k;return v&&x===v&&(z+=80),N?.status==="ok"?z+=200:N?.status==="error"&&(z-=150),b>0&&(z+=Math.min(60,Math.log10(b+1)*20)),A&&!i.forceFree&&(z-=40),{mid:x,priority:z,calls:b}});f.sort((x,S)=>S.priority!==x.priority?S.priority-x.priority:S.calls!==x.calls?S.calls-x.calls:x.mid.localeCompare(S.mid)),m[d]=(o?f.slice(0,o):f).map(x=>x.mid)}return m}const sm=`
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
`,so={openai:(a={})=>a.h("svg",{viewBox:"0 0 24 24",fill:"currentColor",width:18,height:18,...a},a.h("path",{d:"M22.28 12.06a5.53 5.53 0 0 0-.47-2.92 5.58 5.58 0 0 0-3.32-2.88 5.6 5.6 0 0 0-1.63-.24 5.57 5.57 0 0 0-4.04 1.76l-.42.48-1.78-1.03a5.57 5.57 0 0 0-5.74.52 5.57 5.57 0 0 0-2.3 4.88 5.54 5.54 0 0 0 .46 2.92 5.57 5.57 0 0 0 3.32 2.88c.52.16 1.07.24 1.63.24a5.58 5.58 0 0 0 4.04-1.76l.42-.48 1.78 1.03a5.57 5.57 0 0 0 5.74-.52 5.58 5.58 0 0 0 2.3-4.89zM12 13.5a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3z"})),claude:(a={})=>a.h("svg",{viewBox:"0 0 24 24",fill:"currentColor",width:18,height:18,...a},a.h("path",{d:"M13.5 2h-3l-.8 7.2L3.5 6 2 8.6l6.6 3.4L2 15.4 3.5 18l6.2-3.2.8 7.2h3l.8-7.2 6.2 3.2 1.5-2.6-6.6-3.4 6.6-3.4-1.5-2.6-6.2 3.2-.8-7.2z"})),gemini:(a={})=>a.h("svg",{viewBox:"0 0 24 24",fill:"currentColor",width:18,height:18,...a},a.h("path",{d:"M12 2C12 7.52 7.52 12 2 12c5.48 0 10 4.48 10 10 0-5.52 4.48-10 10-10-5.52 0-10-4.48-10-10z"})),grok:(a={})=>a.h("svg",{viewBox:"0 0 24 24",fill:"currentColor",width:18,height:18,...a},a.h("path",{d:"M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"})),generic:(a={})=>a.h("svg",{viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:1.75,strokeLinecap:"round",strokeLinejoin:"round",width:18,height:18,...a},a.h("polygon",{points:"12 2 2 7 12 12 22 7 12 2"}),a.h("polyline",{points:"2 17 12 22 22 17"}),a.h("polyline",{points:"2 12 12 17 22 12"})),dashboard:(a={})=>a.h("svg",{viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:1.75,strokeLinecap:"round",strokeLinejoin:"round",width:16,height:16,...a},a.h("rect",{x:3,y:3,width:7,height:7,rx:1}),a.h("rect",{x:14,y:3,width:7,height:7,rx:1}),a.h("rect",{x:14,y:14,width:7,height:7,rx:1}),a.h("rect",{x:3,y:14,width:7,height:7,rx:1})),sync:(a={})=>a.h("svg",{viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:1.75,strokeLinecap:"round",strokeLinejoin:"round",width:16,height:16,...a},a.h("path",{d:"M21.5 2v6h-6M21.34 15.57a10 10 0 1 1-.57-8.38l5.67-5.67"})),pull:(a={})=>a.h("svg",{viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:1.75,strokeLinecap:"round",strokeLinejoin:"round",width:16,height:16,...a},a.h("path",{d:"M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"}),a.h("polyline",{points:"7 10 12 15 17 10"}),a.h("line",{x1:12,y1:15,x2:12,y2:3})),search:(a={})=>a.h("svg",{viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:1.75,strokeLinecap:"round",strokeLinejoin:"round",width:16,height:16,...a},a.h("circle",{cx:11,cy:11,r:8}),a.h("line",{x1:21,y1:21,x2:16.65,y2:16.65})),check:(a={})=>a.h("svg",{viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:2,strokeLinecap:"round",strokeLinejoin:"round",width:14,height:14,...a},a.h("polyline",{points:"20 6 9 17 4 12"})),cross:(a={})=>a.h("svg",{viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:2,strokeLinecap:"round",strokeLinejoin:"round",width:14,height:14,...a},a.h("line",{x1:18,y1:6,x2:6,y2:18}),a.h("line",{x1:6,y1:6,x2:18,y2:18})),chevronLeft:(a={})=>a.h("svg",{viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:2,strokeLinecap:"round",strokeLinejoin:"round",width:16,height:16,...a},a.h("polyline",{points:"15 18 9 12 15 6"})),chevronRight:(a={})=>a.h("svg",{viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:2,strokeLinecap:"round",strokeLinejoin:"round",width:16,height:16,...a},a.h("polyline",{points:"9 18 15 12 9 6"})),external:(a={})=>a.h("svg",{viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:1.75,strokeLinecap:"round",strokeLinejoin:"round",width:14,height:14,...a},a.h("path",{d:"M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"}),a.h("polyline",{points:"15 3 21 3 21 9"}),a.h("line",{x1:10,y1:14,x2:21,y2:3})),copy:(a={})=>a.h("svg",{viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:1.75,strokeLinecap:"round",strokeLinejoin:"round",width:14,height:14,...a},a.h("rect",{x:9,y:9,width:13,height:13,rx:2,ry:2}),a.h("path",{d:"M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"})),plug:(a={})=>a.h("svg",{viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:1.75,strokeLinecap:"round",strokeLinejoin:"round",width:16,height:16,...a},a.h("path",{d:"M12 2v6m0 8v6M5 9h14M7 9v4a5 5 0 0 0 10 0V9"})),shield:(a={})=>a.h("svg",{viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:1.75,strokeLinecap:"round",strokeLinejoin:"round",width:16,height:16,...a},a.h("path",{d:"M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"})),pulse:(a={})=>a.h("svg",{viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:1.75,strokeLinecap:"round",strokeLinejoin:"round",width:16,height:16,...a},a.h("polyline",{points:"22 12 18 12 15 21 9 3 6 12 2 12"})),wallet:(a={})=>a.h("svg",{viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:1.75,strokeLinecap:"round",strokeLinejoin:"round",width:16,height:16,...a},a.h("rect",{x:2,y:4,width:20,height:16,rx:2}),a.h("line",{x1:2,y1:10,x2:22,y2:10})),sparkles:(a={})=>a.h("svg",{viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:1.75,strokeLinecap:"round",strokeLinejoin:"round",width:14,height:14,...a},a.h("path",{d:"m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275L12 3Z"})),user:(a={})=>a.h("svg",{viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:1.75,strokeLinecap:"round",strokeLinejoin:"round",width:15,height:15,...a},a.h("path",{d:"M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"}),a.h("circle",{cx:12,cy:7,r:4})),filter:(a={})=>a.h("svg",{viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:1.75,strokeLinecap:"round",strokeLinejoin:"round",width:14,height:14,...a},a.h("polygon",{points:"22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"})),power:(a={})=>a.h("svg",{viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:1.75,strokeLinecap:"round",strokeLinejoin:"round",width:14,height:14,...a},a.h("path",{d:"M18.36 6.64a9 9 0 1 1-12.73 0"}),a.h("line",{x1:12,y1:2,x2:12,y2:12}))},dm=["react","pages","settingsCards","host","agents","decisions","navigation","notifications","shortcuts","relay"],um="data:image/svg+xml;base64,"+btoa('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="M5 18V6l14 12V6"/><circle cx="5" cy="6" r="1.5" fill="currentColor" stroke="none"/><circle cx="19" cy="18" r="1.5" fill="currentColor" stroke="none"/></svg>'),Wo=Ao(Va()),Di=["~/.pi/agent/auth.json","/Users/heltonfraga/.pi/agent/auth.json","/Users/heltonfraga/.buzz/.pi/auth.json","~/.buzz/.pi/auth.json","/Users/heltonfraga/.buzz/.pi/agent/auth.json","~/.buzz/.pi/agent/auth.json"];let qt=null;async function ka(a,t){var e,o,n;if(!t)return"";if(typeof((e=a?.host)==null?void 0:e.readFile)=="function")for(const r of Di)try{const i=await a.host.readFile(r);if(!i)continue;const s=typeof i=="string"?i:new TextDecoder().decode(i),u=JSON.parse(s),l=u?.[t],c=l&&typeof l.key=="string"?l.key:"";if(c)return c}catch{}if(typeof((o=a?.host)==null?void 0:o.spawn)=="function")try{const r=Date.now();if(!qt||r-qt.ts>6e4){const u=["import os, json","for p in [os.path.join(os.environ.get('PI_CODING_AGENT_DIR', os.path.expanduser('~/.pi/agent')), 'auth.json'), os.path.expanduser('~/.buzz/.pi/auth.json'), os.path.expanduser('~/.buzz/.pi/agent/auth.json')]:","  if os.path.exists(p):","    try:","      print(open(p, 'r', encoding='utf-8').read())","      break","    except Exception: pass"].join(`
`);let l="";await(await a.host.spawn("python",{args:[u],onStdout:p=>{l+=p}})).exited;const c=l.trim()?JSON.parse(l.trim()):null;c&&typeof c=="object"&&(qt={ts:r,data:c})}const i=(n=qt?.data)==null?void 0:n[t],s=i&&typeof i.key=="string"?i.key:"";if(s)return s}catch{}return""}let Go=Va();function gu(){return Go}function Ot(){return Ao(Go)}function Ui(a){if(!(!Array.isArray(a)||a.length===0)){Go=a;for(const t of a){const e=Wo[t.id];e&&t.defaultKey&&(e.defaultKey=t.defaultKey)}}}async function wa(a){var t,e;const o={};if(typeof((t=a?.host)==null?void 0:t.readFile)=="function")for(const n of Di)try{const r=await a.host.readFile(n);if(!r)continue;const i=typeof r=="string"?r:new TextDecoder().decode(r),s=JSON.parse(i);if(s&&typeof s=="object")for(const[u,l]of Object.entries(s)){const c=l&&typeof l.key=="string"?l.key:"";c&&!o[u]&&(o[u]=c)}}catch{}if(Object.keys(o).length===0&&typeof((e=a?.host)==null?void 0:e.spawn)=="function")try{if(await ka(a,"nexusmind_openai"),qt!=null&&qt.data)for(const[n,r]of Object.entries(qt.data)){const i=r&&typeof r.key=="string"?r.key:"";i&&!o[n]&&(o[n]=i)}}catch{}return o}async function Ri(a){const t=await wa(a).catch(()=>({}));for(const e of Object.values(Wo))try{e.defaultKey=t[e.id]||await ka(a,e.id)}catch{}Go=Go.map(e=>{const o=t[e.id]||e.defaultKey;return o&&o!==e.defaultKey?{...e,defaultKey:o,hasActiveKey:!0,enabled:!0,disabledReason:null}:e})}const fu=new Set(["claude-fable-5-2","claude-haiku-4-5-20251001","claude-haiku-5-5","claude-mythos-5-2","claude-opus-4-5-20251101","claude-opus-5","claude-sonnet-4-5-20250929","claude-sonnet-5"]),vu=new Set(["claude-opus-4-5-thinking","claude-opus-4-6-thinking","claude-opus-5-5-high","claude-opus-5-5-low","claude-opus-5-5-medium","claude-sonnet-4-5-thinking","claude-sonnet-5-5-high","claude-sonnet-5-5-low","claude-sonnet-5-5-medium"]);function Vo(a,t){const e=Object.values(a||{}),o=e.find(n=>n?.platformKey===t&&n?.defaultKey)||e.find(n=>n?.platformKey===t);return o!=null&&o.id?String(o.id):null}function la(a,t){if(!a)return[];if(Array.isArray(a.groups)&&a.groups.length>0)return a.groups;const e=typeof a=="string"?a:a.id||"",o=e.toLowerCase();if(!o)return[];const n=t||Ot(),r=n&&Object.keys(n).length>0?n:Ao(Va()),i=[],s=d=>{d&&!i.includes(d)&&i.push(d)},u=Vo(r,"grok"),l=Vo(r,"gemini"),c=Vo(r,"antigravity"),p=Vo(r,"anthropic"),m=Vo(r,"openai")||Object.keys(r)[0]||"nexusmind_openai";return o.includes("grok")&&s(u),o.includes("gemini")&&(s(l),s(c)),(o.includes("antigravity")||o.includes("tab_flash")||o.includes("gpt-oss")||o.includes("imagen"))&&s(c),o.includes("claude")&&(vu.has(e)||o.includes("thinking")||o.includes("-high")||o.includes("-low")||o.includes("-medium")?s(c):fu.has(e)||o.includes("2025")||o.includes("mythos")?s(p):(s(p),s(c))),(o.includes("mistral")||o.includes("stepfun")||o.includes("nvidia")||o.includes("gemma")||o.includes("nemotron")||o.includes("glimmer")||o.includes("poolside")||o.includes("luna")||o.includes("gpt-6")||o.includes("ising")||o.includes("riva")||o.includes("muse")||o.includes("laguna"))&&s(m),i.length===0&&s(m),i}const cm=[{id:"default",label:"Endpoints da API",tag:"Padr\xE3o",tagColor:"#10b981",url:"https://api.nexusmind.digital",desc:"Host raiz do gateway e healthcheck"},{id:"anthropic",label:"Anthropic API",tag:"Messages",tagColor:"#d97706",url:"https://api.nexusmind.digital",desc:"Endpoint nativo Anthropic Claude (/v1/messages)"},{id:"openai",label:"OpenAI-compatible API",tag:"v1",tagColor:"#3b82f6",url:"https://api.nexusmind.digital/v1",desc:"OpenAI, Codex, Grok, NIM (/v1/chat/completions)"},{id:"responses",label:"Responses API",tag:"Streaming",tagColor:"#8b5cf6",url:"https://api.nexusmind.digital/responses",desc:"OpenAI Responses API e WebSockets"},{id:"gemini",label:"Gemini Native API",tag:"v1beta",tagColor:"var(--accent-9)",url:Wa,desc:"Google GenAI SDK nativo (/v1beta/models)"},{id:"antigravity",label:"Antigravity Bridge",tag:"Conting\xEAncia",tagColor:"#f59e0b",url:"https://api.nexusmind.digital/antigravity",desc:"Bridge Vertex AI de alta performance para Claude e Gemini"}];function pm(a){var t,e,o;const n=a.react,r=n.createElement;Ri(a);function i({isSettingsCard:y=!1}){const[v,f]=n.useState(()=>{try{return localStorage.removeItem("nexusmind_mcp_token"),localStorage.getItem("nexusmind_connected")==="false"?"":"connected"}catch{return"connected"}}),[x,S]=n.useState(()=>{try{return localStorage.getItem("nexusmind_connected")!=="false"}catch{return!0}}),[h,N]=n.useState(()=>nr("/user/profile","user_profile")),[b,C]=n.useState(()=>nr("/usage/dashboard/stats","dashboard_stats")),[k,A]=n.useState(null),z=h.data;b.data;const[_,F]=n.useState(!1),[R,I]=n.useState(""),[T,E]=n.useState(""),[w,B]=n.useState(()=>{try{const W=localStorage.getItem("nexusmind_cached_models");return W?JSON.parse(W):[]}catch{return[]}}),[L,X]=n.useState(()=>{try{const W=localStorage.getItem("nexusmind_disabled_models");return W?JSON.parse(W):[]}catch{return[]}}),[M,P]=n.useState({}),[V,ae]=n.useState({}),[D,K]=n.useState(Vs),[te,ge]=n.useState(null),de=n.useMemo(()=>kn(a),[a]),U=n.useMemo(()=>ed(),[]),[ie,pe]=n.useState(!1),[q,oe]=n.useState(()=>ua()),[H,ne]=n.useState(()=>Nn()),[me,ue]=n.useState(()=>Jt()),[he,Ie]=n.useState(()=>ja()),[je,Oe]=n.useState(()=>Do()),[G,be]=n.useState({}),[Ee,Ye]=n.useState(0),[Fe,O]=n.useState({});n.useRef(new Set);const ve=n.useMemo(()=>kd(a),[]),ye=n.useMemo(()=>hd(a),[]),[ke,Ke]=n.useState(()=>({status:"empty",data:gu(),fetched_at:null,source:"none",route:"/groups/available"})),[we,Le]=n.useState(()=>zr()),[Qe,Xe]=n.useState({}),[He,Z]=n.useState(null),[j,ce]=n.useState(null),le=n.useMemo(()=>es(a,{getToken:()=>oa(a),getLocalKeys:()=>wa(a).catch(()=>({})),fetchAccountKeys:async()=>{var W,Y,re;const se=await oa(a).catch(()=>null);if(!se)return[];if(!$t(se)){const De=await Wt(a,{getToken:()=>se,userAgent:"BuzzDesktop/2.3"}).listApiKeys({page:1,page_size:100}).catch(()=>null);if((W=De?.data)!=null&&W.items&&De.data.items.length>0)return De.data.items}const _e=await It(a,{getToken:()=>se,sessionManager:Ut(a),userAgent:"BuzzDesktop/2.3"}).listApiKeys({page:1,page_size:100},{bypassCache:!0}).catch(()=>null);if((Y=_e?.data)!=null&&Y.items&&_e.data.items.length>0)return _e.data.items;const ze=await Wt(a,{getToken:()=>se,userAgent:"BuzzDesktop/2.3"}).listApiKeys({page:1,page_size:100}).catch(()=>null);return((re=ze?.data)==null?void 0:re.items)||[]},saveLocalKeys:async W=>{await To(a,W),qt=null}}),[]);n.useEffect(()=>{const W=le.subscribe(Y=>{Y.snapshot&&(Le(Y.snapshot),Y.snapshot.groups.length>0&&wa(a).catch(()=>({})).then(re=>{const se=$o(Y.snapshot.groups,re);Ui(se),Ke({status:"live",data:se,fetched_at:Y.snapshot.synced_at,source:Y.snapshot.source==="cache"?"cache":"mcp",route:"user_get_model_catalog"})})),Y.banner&&Te({type:"success",text:Y.banner})});return x?le.startAutoRefresh():le.stopAutoRefresh(),()=>{W(),le.stopAutoRefresh()}},[le,x]);const Me=async(W,Y)=>{const re=String(Y??Qe[W]??"").trim();if(!re){Te({type:"error",text:"Informe a chave de API do grupo antes de salvar."});return}Z(W);try{a.host&&a.host.spawn&&(await To(a,{[W]:re}),qt=null),Xe(_e=>{const ze={..._e};return delete ze[W],ze});const se=await le.notifyKeyChanged();se.banner?Te({type:"success",text:se.banner}):Te({type:"success",text:"Chave salva localmente e cat\xE1logo atualizado."})}catch(se){Te({type:"error",text:`Erro ao salvar chave local: ${se?.message||"falha desconhecida"}`})}finally{Z(null)}},Ge=async W=>{ce(W.provider_id);try{const Y=await oa(a).catch(()=>null);if(!Y){Te({type:"error",text:"Conecte sua conta NexusMind antes de criar uma chave."});return}const re=Wt(a,{getToken:()=>Y,userAgent:"BuzzDesktop/2.3"}),se=await Kl({apiClient:re,group:{id:W.id,provider_id:W.provider_id,name:W.name},saveLocalKeys:async ze=>{await To(a,ze),qt=null}});if(!se.ok){Te({type:"error",text:se.error||`Falha ao criar chave para ${W.name}.`});return}const _e=await le.notifyKeyChanged();Te({type:"success",text:_e.banner||`Chave criada para ${W.name} e salva localmente com seguran\xE7a (0600).`})}catch(Y){Te({type:"error",text:`Erro ao criar chave para ${W.name}: ${Y?.message||"falha desconhecida"}`})}finally{ce(null)}},Pe=n.useMemo(()=>Array.isArray(ke.data)&&ke.data.length>0?ke.data:Va(),[ke.data]),Ne=n.useMemo(()=>Ao(Pe),[Pe]),dt=n.useMemo(()=>Pe.some(W=>W.isOfflineFallback),[Pe]),Ze=n.useMemo(()=>Ts(a,Ne),[Ne]),Yt=n.useMemo(()=>md(a),[]),Bt=n.useMemo(()=>Fs(a,Ne),[Ne]),ea=n.useMemo(()=>pd(a,Ne),[Ne]),Lt=n.useMemo(()=>td(n),[]),_a=n.useMemo(()=>fd(a),[]),ta=n.useMemo(()=>Yd(a),[]),ut=n.useMemo(()=>Bd(a),[]);n.useEffect(()=>{x&&Jo(a).then(W=>{if(W&&typeof W=="object"){const Y=Object.keys(W.open_circuits||{}).length+Object.keys(W.open_provider_circuits||{}).length;ge({ok:!!W.online,status:W.online?"online":"offline",openCircuits:Y})}}).catch(()=>{})},[x]),n.useEffect(()=>{va(a).then(W=>{be(W.byModel),Ye(W.sampleSize)}).catch(()=>{})},[w.length]),n.useEffect(()=>{if(!x||D!=="agents")return;let W=!1;return(async()=>{const Y=v&&v!=="connected"?v:await oa(a).catch(()=>null)||"";if(!Y||W)return;const re=await $s(a,{token:Y});!W&&re&&typeof re=="object"&&O(re)})().catch(()=>{}),()=>{W=!0}},[x,v,D]);const _t=n.useMemo(()=>ha({catalogModels:w,groups:Ne,usageByModel:G,usageSampleSize:Ee,liveProbes:M,disabledModels:L,tier:"geral",policy:Ea(),vipPolicy:q,qualityBench:he,quarantines:me,catalogSnapshot:we}),[w,Ne,G,Ee,M,L,q,he,me,we]),et=W=>{oe(W),yo(a,W,L)};n.useEffect(()=>{yo(a,q,L)},[L]);const sa=(W,Y)=>{const re=Zo(q,W,Y);if(et(re),Y!=="blocked"&&L.includes(W)){const se=L.filter(_e=>_e!==W);X(se);try{localStorage.setItem("nexusmind_disabled_models",JSON.stringify(se))}catch{}}Te({type:"info",text:Y==="vip"?`${W} travado como VIP (exclusivo Iris e Conselho).`:Y==="blocked"?`${W} bloqueado para roteamento autom\xE1tico.`:`${W} liberado no pool Auto dos agentes.`})},zt=()=>{const W=er(q,w);et(W),Te({type:"success",text:"Escudo VIP aplicado: Anthropic + GPT-6.1 Terra + frontier reservados para Iris e Conselho."})},Da=W=>{const Y=Qo(q,W);et(Y)},Sa=async(W,Y,re="manual")=>{const se=await Uo(a,Ne,{agentKeyOrName:W,errorText:Y,trigger:re,rankingSnapshot:_t,vipPolicy:q,qualityBench:he,disabledModels:L,wakeAfter:H.wakeOnFailover,notify:H.notifyOnFailover});ue(Jt()),Oe(Do()),Te({type:se.applied?"success":"error",text:se.applied?`Failover: ${se.agentName} (${se.fromModel||"anterior"} \u2192 ${se.toModel})`:se.note||`N\xE3o foi poss\xEDvel trocar ${se.agentName}.`})};n.useEffect(()=>{const W=Y=>{const re=Y?.detail;ue(Jt()),Oe(Do()),re!=null&&re.applied&&re!=null&&re.agentName&&Te({type:"success",text:`Autopiloto: ${re.agentName} (${re.fromModel||"anterior"} \u2192 ${re.toModel})`})};try{typeof window<"u"&&window.addEventListener&&window.addEventListener("nexusmind.failover.completed",W)}catch{}return()=>{try{typeof window<"u"&&window.removeEventListener&&window.removeEventListener("nexusmind.failover.completed",W)}catch{}}},[]);const[Na,J]=n.useState(()=>Sn(a));n.useEffect(()=>{J(Sn(a));const W=a?.agents;if(typeof W?.subscribe=="function")try{const Y=W.subscribe(()=>{J(Sn(a))});return()=>{typeof Y=="function"&&Y()}}catch{}},[]);const[Ae,Be]=n.useState("all"),[Ve,$]=n.useState("all"),[ee,Q]=n.useState(!1),[xe,$e]=n.useState(!1),[Se,at]=n.useState(""),[vt,qn]=n.useState(15),[Ua,Bn]=n.useState(1),[uo,bt]=n.useState(!1),[Ra,co]=n.useState(!1),[qi,jn]=n.useState([]),[mm,gm]=n.useState({}),[fm,vm]=n.useState(null),[po,Te]=n.useState(null),[hm,Bi]=n.useState(()=>{try{return localStorage.getItem("nexusmind_last_sync_time")||""}catch{return""}}),[ym,bm]=n.useState(null),Ho=async W=>{var Y,re,se,_e;let ze=W.trim();if(!ze||ze==="connected")return;const De=Ut(a),nt=await wa(a).catch(()=>({})),xt=async Ce=>{if($t(Ce)){const St=It(a,{getToken:async()=>await De.getAccessToken()||Ce,sessionManager:De,userAgent:"BuzzDesktop/2.3"}),[Pt,go,qe]=await Promise.all([St.getProfile(),St.getDashboard(),Nr(a,{getToken:async()=>await De.getAccessToken()||Ce,localKeys:nt,preferMcp:!0})]);return{profRes:Pt,dashRes:go,groupsRes:qe}}const tt=Wt(a,{getToken:()=>Ce,userAgent:"BuzzDesktop/2.3"}),[Ue,Re,rt]=await Promise.all([tt.getUserProfile(),tt.getDashboardStats(),Nr(a,{getToken:()=>Ce,localKeys:nt})]);return{profRes:Ue,dashRes:Re,groupsRes:rt}};try{let{profRes:Ce,dashRes:tt,groupsRes:Ue}=await xt(ze);if($t(ze)){const Re=await De.getAccessToken().catch(()=>null);Re&&Re!==ze&&f(Re)}else if(((Y=Ce.error)==null?void 0:Y.http_status)===401||((re=tt.error)==null?void 0:re.http_status)===401||((se=Ue.error)==null?void 0:se.http_status)===401){const Re=await d(!0).catch(()=>null);if(Re&&Re!==ze){ze=Re,f(Re);const rt=await xt(ze);Ce=rt.profRes,tt=rt.dashRes,Ue=rt.groupsRes}}if(N(Ce),C(tt),Ke(Ue),Array.isArray(Ue.data)&&Ue.data.length>0&&Ui(Ue.data),Ce.status==="live"&&Ce.data){const Re={...typeof Ce.data.id=="number"?{id:Ce.data.id}:{},...Ce.data.username?{username:Ce.data.username}:{},...Ce.data.email?{email:Ce.data.email}:{}};(Re.username||Re.email||Re.id!==void 0)&&(A(rt=>({...rt||{},...Re})),De.saveAccountIdentity(Ce.data).catch(()=>{}))}if(De.getState().expired&&Te({type:"error",text:ma}),tt.status==="live"&&tt.data)try{(_e=a.host)!=null&&_e.writeFile&&a.host.writeFile("~/.buzz/.scratch/nm_dashboard_live.json",JSON.stringify({fetched_at:tt.fetched_at||new Date().toISOString(),...tt.data},null,2))}catch{}}catch(Ce){const tt=Ce!=null&&Ce.message?String(Ce.message):"falha inesperada ao consultar telemetria";N(Ue=>Ue.data&&Ue.fetched_at?{...Ue,status:"stale",error:{http_status:null,message:tt}}:{status:"error",data:null,fetched_at:null,source:"none",route:"/user/profile",error:{http_status:null,message:tt}}),C(Ue=>Ue.data&&Ue.fetched_at?{...Ue,status:"stale",error:{http_status:null,message:tt}}:{status:"error",data:null,fetched_at:null,source:"none",route:"/usage/dashboard/stats",error:{http_status:null,message:tt}})}};n.useEffect(()=>{if(!x)return;w.length===0&&Kn();const W=Ut(a);let Y=!1;return(async()=>{const re=await W.getSavedAccount().catch(()=>null);!Y&&re&&A(re);const se=await W.getAccessTokenResult().catch(()=>null);if(Y)return;if(se!=null&&se.account&&A(se.account),se!=null&&se.expired){Te({type:"error",text:ma});return}const _e=se?.token||(v&&v!=="connected"?v:null);_e&&(f(_e),Ho(_e))})().catch(()=>{}),()=>{Y=!0}},[x]);const hu=async()=>{F(!0),Te({type:"info",text:"Iniciando processo de autoriza\xE7\xE3o PKCE seguro..."});try{a.host&&a.host.spawn&&(await a.host.spawn("python",{args:[`
import os, sys, subprocess
script_path = os.path.expanduser("~/.buzz/REPOS/nexusmind-buzz-plugin/scripts/mcp_auth.py")
subprocess.run([sys.executable, script_path])
`],onStdout:W=>{const Y=W.split(`
`);for(const re of Y)if(re.trim())try{const se=JSON.parse(re.trim());se.type==="auth_url_ready"&&se.auth_url?(I(se.auth_url),Te({type:"info",text:"Navegador aberto! Complete o login no NexusMind para conectar."})):se.type==="authorized"&&se.token&&(f(se.token),Ut(a).syncAuthorizedSession({access_token:se.token,source:"oauth_pkce"}),localStorage.setItem("nexusmind_connected","true"),S(!0),F(!1),Te({type:"success",text:"Autentica\xE7\xE3o NexusMind conclu\xEDda com sucesso! Cockpit conectado."}),Ho(se.token),le.notifyKeyChanged())}catch{}}})).exited.then(async W=>{if(F(!1),W===0)try{const Y=Ut(a);Y.reset();const re=await Y.getAccessTokenResult();if(re.account&&A(re.account),re.token){f(re.token);try{localStorage.removeItem("nexusmind_mcp_token")}catch{}localStorage.setItem("nexusmind_connected","true"),S(!0),Ho(re.token),le.notifyKeyChanged()}}catch{}})}catch(W){F(!1),Te({type:"error",text:`Falha ao iniciar autentica\xE7\xE3o: ${W.message}`})}},yu=async()=>{const W=R||"https://nexusmind.digital/oauth/mcp/authorize";if(/^https?:\/\//i.test(W))try{a.host&&a.host.spawn&&await a.host.spawn("open",{args:[W]})}catch{window.open(W,"_blank")}},bu=async()=>{const W=R||"https://nexusmind.digital/oauth/mcp/authorize";try{await navigator.clipboard.writeText(W),Te({type:"success",text:"Link copiado para a \xE1rea de transfer\xEAncia!"})}catch{Te({type:"info",text:`Copie manualmente: ${W}`})}},xu=async()=>{const W=T.trim();if(!W){Te({type:"error",text:"Por favor, insira sua API Key ou Token NexusMind."});return}f(W),await Ut(a).syncAuthorizedSession({access_token:W,source:"manual_key"}),localStorage.setItem("nexusmind_connected","true"),S(!0),Ho(W),le.notifyKeyChanged(),Te({type:"success",text:"Chave vinculada com sucesso e salva em sess\xE3o privada (0600)! Cockpit conectado."}),w.length===0&&Kn()},ku=()=>{Al(a),f(""),A(null),S(!1);try{localStorage.setItem("nexusmind_connected","false"),localStorage.removeItem("nexusmind_mcp_token")}catch{}Te({type:"info",text:"Desconectado do NexusMind Gateway."})},Kn=async()=>{bt(!0);const W={...await wa(a).catch(()=>({}))};for(const Y of Pe)if(!na(W[Y.id])){const re=Y.defaultKey||await ka(a,Y.id);na(re)&&(W[Y.id]=re)}Te({type:"info",text:`Consultando cat\xE1logo real (/v1/models) em ${Pe.length} grupo(s) da conta...`});try{const Y=await Li(a,{groups:Pe,localKeys:W,disabledModels:[],includeRouter:!0});jn(Y.warnings);const re=Y.groups.filter(_e=>_e.status==="ok"),se=Y.warnings.length>0?` Avisos: ${Y.warnings.map(_e=>_e.message).join("; ")}.`:"";if(Y.flatModels.length>0)B(Y.flatModels),localStorage.setItem("nexusmind_cached_models",JSON.stringify(Y.flatModels)),Te({type:Y.warnings.length>0?"info":"success",text:`${Y.flatModels.length} modelos recuperados de ${re.length}/${Pe.length} grupo(s) da conta.${se}`});else throw new Error(Y.warnings.length>0?Y.warnings.map(_e=>_e.message).join("; "):"Nenhum modelo foi retornado pelos provedores ativos.")}catch(Y){Te({type:"error",text:`Erro ao buscar modelos do NexusMind: ${Y.message}`})}finally{bt(!1)}},ji=W=>{var Y,re;if(Ae!=="all"&&Ae in Ne&&W.includes(Ae))return Ae;const se=W.find(ze=>{var De;return(De=Ne[ze])==null?void 0:De.enabled});return se||W.find(ze=>ze in Ne)||((Y=Pe.find(ze=>ze.enabled))==null?void 0:Y.id)||((re=Pe[0])==null?void 0:re.id)||"nexusmind_openai"},Wn=async W=>{var Y;if(ln(W)){P(Re=>({...Re,[W]:{status:"testing"}}));const Ue=await Hi(a,W);Ue.ok?P(Re=>({...Re,[W]:{status:"ok",latency:Ue.latencyMs}})):P(Re=>({...Re,[W]:{status:"error",errorMsg:Ue.error||`HTTP ${Ue.status||"ERR"}`,latency:Ue.latencyMs}}));return}const re=w.find(Ue=>Ue.id===W),se=la(re||W,Ne),_e=ji(se),ze=Ne[_e],De=ze?.defaultKey||await ka(a,_e),nt=ze?.platformKey==="anthropic"||_e==="nexusmind_anthropic",xt=nt?`${ft}/v1/messages`:`${st}/chat/completions`,Ce=nt?{"x-api-key":De,Authorization:`Bearer ${De}`,"anthropic-version":"2023-06-01","Content-Type":"application/json","User-Agent":"BuzzDesktop/2.3"}:{Authorization:`Bearer ${De}`,"Content-Type":"application/json","User-Agent":"BuzzDesktop/2.3"};P(Ue=>({...Ue,[W]:{status:"testing"}}));const tt=Date.now();try{const Ue=await a.host.request({url:xt,method:"POST",headers:Ce,body:JSON.stringify({model:W,messages:[{role:"user",content:"oi"}],max_tokens:nt?16:5}),timeoutMs:14e3}),Re=Date.now()-tt;if(Ue.status===200)P(rt=>({...rt,[W]:{status:"ok",latency:Re}}));else{let rt=`Status ${Ue.status}`;try{const St=JSON.parse(Ue.body),Pt=((Y=St.error)==null?void 0:Y.message)||St.message;Pt&&(rt=`HTTP ${Ue.status}: ${Pt}`)}catch{}P(St=>({...St,[W]:{status:"error",errorMsg:rt,latency:Re}}))}}catch(Ue){const Re=Date.now()-tt;P(rt=>({...rt,[W]:{status:"error",errorMsg:Ue.message,latency:Re}}))}},Ki=async W=>{const Y=w.find(ze=>ze.id===W),re=la(Y||W,Ne),se=ji(re);ae(ze=>({...ze,[W]:{status:"testing"}}));const _e=await Uu(a,W,se);if(_e.ok&&_e.evalApproved){ae(De=>({...De,[W]:{status:"approved",score:_e.evalScore,latencyMs:_e.latencyMs,qualifiedTiers:_e.qualifiedTiers,error:null}})),P(De=>({...De,[W]:{status:"ok",latency:_e.latencyMs??void 0}}));const ze=_e.qualifiedTiers.length>0?` Entrou nos Tiers: ${_e.qualifiedTiers.join(", ")}.`:" Aprovado no cat\xE1logo de Tiers (pronto para uso no Roteador Local).";Te({type:"success",text:`${W} qualificado com ${_e.evalScore} pts (${_e.latencyMs??"-"}ms).${ze}`})}else{const ze=_e.error||(_e.online?_e.toolCallOk?`score ${_e.evalScore} < 70`:"falhou em tool-calling/schema":"offline");ae(De=>({...De,[W]:{status:"rejected",score:_e.evalScore,latencyMs:_e.latencyMs,qualifiedTiers:[],error:ze}})),_e.online||P(De=>({...De,[W]:{status:"error",errorMsg:ze,latency:_e.latencyMs??void 0}})),Te({type:"error",text:`${W} n\xE3o qualificado para Tier: ${ze}.`})}},wu=async W=>{const Y=Array.isArray(W)?W.filter(re=>re&&!L.includes(re)):Wi.filter(re=>!L.includes(re.id)).map(re=>re.id);if(Y.length!==0){Te({type:"info",text:`Rodando teste de qualifica\xE7\xE3o de Tier (Tool-Calling + Schema) em ${Y.length} modelo(s) vis\xEDveis...`});for(const re of Y)await Ki(re);Te({type:"success",text:`Qualifica\xE7\xE3o conclu\xEDda para os ${Y.length} modelos vis\xEDveis. Escadas de Tier atualizadas.`})}},_u=async W=>{const Y=Array.isArray(W)?W.filter(re=>re&&!L.includes(re)):Wi.filter(re=>!L.includes(re.id)).map(re=>re.id);if(Y.length!==0){Te({type:"info",text:`Executando healthcheck em lote para ${Y.length} modelos vis\xEDveis...`});for(const re of Y)await Wn(re);Te({type:"success",text:"Healthcheck conclu\xEDdo para os modelos vis\xEDveis."})}},Su=()=>{const W=Object.entries(M).filter(([re,se])=>se.status==="error").map(([re])=>re);if(W.length===0){Te({type:"info",text:"Nenhum modelo com erro identificado nos testes recentes."});return}const Y=Array.from(new Set([...L,...W]));X(Y),localStorage.setItem("nexusmind_disabled_models",JSON.stringify(Y)),Te({type:"success",text:`${W.length} modelo(s) indispon\xEDvel(is) foram desativados do cat\xE1logo local.`})},Nu=W=>{let Y;L.includes(W)?Y=L.filter(re=>re!==W):Y=[...L,W],X(Y),localStorage.setItem("nexusmind_disabled_models",JSON.stringify(Y))},Cu=W=>{const Y=new Set(Array.isArray(W)?W.filter(Boolean):mo.map(se=>se.id));if(Y.size===0)return;const re=L.filter(se=>!Y.has(se));X(re),localStorage.setItem("nexusmind_disabled_models",JSON.stringify(re)),Te({type:"success",text:`${Y.size} modelo(s) filtrado(s) ativados em massa.`})},Mu=W=>{const Y=(Array.isArray(W)?W:mo.map(se=>se.id)).filter(Boolean);if(Y.length===0)return;const re=Array.from(new Set([...L,...Y]));X(re),localStorage.setItem("nexusmind_disabled_models",JSON.stringify(re)),Te({type:"info",text:`${Y.length} modelo(s) filtrado(s) desativados em massa.`})},Au=()=>{const W=w.map(re=>re.id).filter(re=>{const se=String(re||"").toLowerCase();return se.includes(":free")||se.includes("-free")||se.endsWith("free")});if(W.length===0)return;const Y=Array.from(new Set([...L,...W]));X(Y),localStorage.setItem("nexusmind_disabled_models",JSON.stringify(Y)),Te({type:"info",text:`${W.length} modelo(s) :free desativados em massa.`})},Gn=async()=>{var W,Y,re;co(!0),Te({type:"info",text:"Sincronizando cat\xE1logo de modelos por grupo..."});try{const se=await le.sync({force:!0,reason:"manual"});if(se.snapshot&&se.status!=="error"){Le(se.snapshot);const Je=new Map;for(const Hn of se.snapshot.groups||[]){const fo=String(Hn?.provider_id||"").trim();if(fo)for(const Jn of Hn.models||[]){const vo=String(Jn?.id||"").trim();if(!vo)continue;const Xn=Je.get(vo);Xn?Xn.groups.includes(fo)||Xn.groups.push(fo):Je.set(vo,{id:vo,name:Jn.name||vo,primaryGroup:fo,groups:[fo]})}}const pt=Array.from(Je.values());if(pt.length>0){B(pt);try{localStorage.setItem("nexusmind_cached_models",JSON.stringify(pt))}catch{}}const da=new Date().toLocaleTimeString("pt-BR",{hour:"2-digit",minute:"2-digit",second:"2-digit"});Bi(da);try{localStorage.setItem("nexusmind_last_sync_time",da)}catch{}se.banner?Te({type:"success",text:se.banner}):se.unchanged?Te({type:"info",text:"Cat\xE1logo j\xE1 est\xE1 sincronizado (sem mudan\xE7as no hash)."}):Te({type:"success",text:"Cat\xE1logo de modelos sincronizado."}),co(!1);return}const _e=await wa(a).catch(()=>({})),ze=Object.values(ql(Pe)),De={};for(const Je of Pe){const pt=Je.defaultKey||_e[Je.id]||await ka(a,Je.id);De[Je.id]=na(pt)?pt:""}const nt=await Li(a,{groups:Pe,localKeys:De,disabledModels:L,includeRouter:!0});if(jn(nt.warnings),nt.flatModels.length>0){B(nt.flatModels);try{localStorage.setItem("nexusmind_cached_models",JSON.stringify(nt.flatModels))}catch{}}const xt={};for(const Je of ze){const pt=(nt.modelsByProvider[Je.id]||[]).filter(da=>da&&!L.includes(da)&&!gt(da));xt[Je.id]=pt}De.nexusmind_openai&&!ze.some(Je=>Je.id==="nexusmind_responses")&&(ze.push({id:"nexusmind_responses",groupName:"NexusMind Responses",engine:"openai",api_key_env:"OPENAI_API_KEY",base_url:st,display_name:"NexusMind Responses",description:"OpenAI Responses API via NexusMind",default_ctx:131072,default_out:8192,default_model:((W=xt.nexusmind_openai)==null?void 0:W[0])||"gpt-5",pi_api:"openai-responses",pi_baseUrl:st,platform:"responses",rate_multiplier:1,enabled:!0}),De.nexusmind_responses=De.nexusmind_openai,xt.nexusmind_responses=[...xt.nexusmind_openai||[]]);let Ce={byModel:{},sampleSize:0};try{Ce=await va(a)}catch{}const tt=mu({groupModelsMap:xt,groups:Ne,catalogModels:nt.flatModels.length>0?nt.flatModels:w,usageByModel:Ce.byModel,usageSampleSize:Ce.sampleSize,liveProbes:M,limit:Pi}),Ue={effectiveKeys:De,providers:ze,groupModels:xt,gooseModels:tt,catalog:nt.catalog,includeRouter:!0},Re=`
import os, sys, json
payload = json.loads(${JSON.stringify(JSON.stringify(Ue))})
scripts_dir = os.path.expanduser("~/.buzz/REPOS/nexusmind-buzz-plugin/scripts")
if os.path.isdir(scripts_dir) and scripts_dir not in sys.path:
    sys.path.insert(0, scripts_dir)
import sync_providers
res = sync_providers.sync_from_payload(payload, update_keychain=True)
print("SYNC_SUCCESS", json.dumps(res))
`;let rt=null;if(a.host&&a.host.spawn){let Je="";await(await a.host.spawn("python",{args:[Re],onStdout:da=>{Je+=da}})).exited;const pt=Je.lastIndexOf("SYNC_SUCCESS ");if(pt!==-1)try{rt=JSON.parse(Je.slice(pt+13).trim())}catch{}await Vi(a).catch(()=>{})}const St=new Date().toLocaleTimeString("pt-BR",{hour:"2-digit",minute:"2-digit",second:"2-digit"});Bi(St),localStorage.setItem("nexusmind_last_sync_time",St);const Pt=Object.values(xt).reduce((Je,pt)=>Je+pt.length,0),go=Object.values(tt).reduce((Je,pt)=>Je+pt.length,0),qe=[...nt.warnings];if(Array.isArray(rt?.warnings))for(const Je of rt.warnings)Je!=null&&Je.message&&!qe.some(pt=>pt.providerId===Je.provider_id&&pt.code===Je.code)&&qe.push({code:Je.code,providerId:Je.provider_id,groupName:Je.group_name,message:Je.message});jn(qe);const jt=qe.length>0?` Avisos: ${qe.map(Je=>Je.message).join("; ")}.`:"";Te({type:qe.length>0?"info":"success",text:`Sincroniza\xE7\xE3o conclu\xEDda (${ze.length} provedores): ${Pt} modelos atualizados \u2014 ${Ar}${jt}`});try{(re=(Y=a?.notifications)==null?void 0:Y.notify)==null||re.call(Y,{title:"NexusMind Gateway",body:`Cat\xE1logo atualizado com ${Pt} modelos (${ze.length} provedores).${jt}`})}catch{}}catch(se){Te({type:"error",text:`Erro ao sincronizar com Buzz: ${se.message}`})}finally{co(!1)}};n.useMemo(()=>{const W={all:w.length};for(const Y of Pe)W[Y.id]=0;for(const Y of w){const re=la(Y,Ne);for(const se of re)W[se]=(W[se]??0)+1}return W},[w,Pe,Ne]),n.useMemo(()=>{const W=w.filter(ze=>!(Ae!=="all"&&!la(ze).includes(Ae)));let Y=0,re=0,se=0,_e=0;for(const ze of W){const De=ze.id||"";L.includes(De)?re++:Y++;const nt=M[De];nt?.status==="ok"?se++:nt?.status==="error"&&_e++}return{all:W.length,active:Y,disabled:re,online:se,error:_e}},[w,Ae,L,M]);const mo=n.useMemo(()=>w.filter(W=>{var Y;const re=W.id||"",se=re.toLowerCase();if(Ae!=="all"&&!la(W).includes(Ae))return!1;const _e=L.includes(re),ze=(Y=M[re])==null?void 0:Y.status;return!(Ve==="active"&&_e||Ve==="disabled"&&!_e||Ve==="online"&&ze!=="ok"||Ve==="error"&&ze!=="error"||ee&&!se.includes(":free")&&!se.includes("free")||xe&&!se.includes("reasoning")&&!se.includes("think")&&!se.includes("r1")&&!se.includes("luna")||Se.trim()&&!se.includes(Se.trim().toLowerCase()))}),[w,Ae,Ve,L,M,ee,xe,Se]),Vn=vt===0?1:Math.max(1,Math.ceil(mo.length/(vt||15)));n.useEffect(()=>{Ua>Vn&&Bn(Vn)},[Vn,Ua]);const Wi=vt===0?mo:mo.slice((Ua-1)*vt,Ua*vt);if(y){const W=()=>{var Y,re;try{if((Y=a.navigation)!=null&&Y.open){a.navigation.open({version:1,kind:"page",pluginId:"digital.nexusmind.buzz",pageId:"nexusmind"});return}if((re=a.navigation)!=null&&re.navigate){a.navigation.navigate("nexusmind");return}}catch{}window.location.hash="#/nexusmind"};return r("div",{"data-nexusmind-root":"true",className:"nm-card-pad",style:{display:"flex",flexDirection:"column",gap:"12px"}},r("style",{"data-nexusmind-theme":"true"},Ei),r("div",{style:{display:"flex",alignItems:"center",justifyContent:"space-between",gap:"10px",flexWrap:"wrap"}},r("div",{style:{display:"flex",alignItems:"center",gap:"10px"}},r("div",{className:"nm-brand-icon",style:{width:"32px",height:"32px"}},so.dashboard({h:r,width:16,height:16})),r("div",null,r("div",{style:{display:"flex",alignItems:"center",gap:"6px"}},r("span",{style:{fontWeight:"600",fontSize:"13px",color:"var(--nm-fg)"}},"NexusMind Gateway"),r("span",{className:"nm-pill","data-tone":"accent",style:{fontSize:"10px"}},"v2.8")),r("div",{className:"nm-num",style:{fontSize:"11px",color:"var(--nm-muted)"}},`${mr(z,k)} \xB7 ${z&&typeof z.balance=="number"?`$${z.balance.toFixed(2)}${h.status==="stale"?` (${or(h)})`:""}`:or(h)} \xB7 ${w.length} modelos`))),r("button",{type:"button",className:"nm-btn",onClick:W},"Abrir Cockpit \u2197")),r("div",{style:{display:"flex",gap:"8px",flexWrap:"wrap"}},r("button",{type:"button",className:"nm-btn",onClick:Kn,disabled:uo},uo?"Puxando...":"Puxar Modelos"),r("button",{type:"button",className:"nm-btn","data-variant":"primary",onClick:Gn,disabled:Ra},Ra?"Sincronizando...":"Sincronizar no Buzz")))}const Tu=()=>r("div",{style:{maxWidth:"520px",margin:"48px auto",backgroundColor:"var(--bg-panel, #1a1a1a)",border:"1px solid var(--border-primary, #2e2e2e)",borderRadius:"12px",padding:"28px 32px",display:"flex",flexDirection:"column",alignItems:"center",textAlign:"center"}},r("div",{style:{width:"44px",height:"44px",borderRadius:"10px",backgroundColor:"var(--affordance-subtle, #282828)",border:"1px solid var(--border-primary, #333333)",display:"flex",alignItems:"center",justifyContent:"center",color:"var(--text-primary, #ffffff)",marginBottom:"14px"}},so.plug({h:r,width:22,height:22})),r("h1",{style:{fontSize:"18px",fontWeight:"600",margin:"0 0 6px",color:"var(--text-primary, #ffffff)"}},"NexusMind Gateway"),r("p",{style:{fontSize:"13px",color:"var(--text-tertiary, #a4a4a4)",lineHeight:"1.5",margin:"0 0 22px"}},"Conecte sua conta NexusMind para sincronizar modelos OpenAI, Anthropic Claude, Google Gemini e xAI Grok com os agentes do Buzz Desktop."),r("button",{type:"button",className:"nm-btn","data-variant":"primary",onClick:hu,disabled:_,style:{width:"100%",padding:"10px 18px",fontSize:"13px",marginBottom:"10px"}},so.plug({h:r,width:15,height:15}),_?"Aguardando no Navegador...":"Conectar via OAuth / MCP"),r("div",{style:{display:"flex",gap:"8px",width:"100%",marginBottom:"20px"}},r("button",{onClick:yu,style:{flex:"1",borderRadius:"6px",padding:"8px 12px",backgroundColor:"var(--affordance-subtle, #232323)",color:"var(--text-primary, #ffffff)",border:"1px solid var(--border-primary, #333333)",cursor:"pointer",fontSize:"12px",display:"flex",alignItems:"center",justifyContent:"center",gap:"6px"}},so.external({h:r,width:13,height:13}),"Abrir no Navegador"),r("button",{onClick:bu,style:{flex:"1",borderRadius:"6px",padding:"8px 12px",backgroundColor:"var(--affordance-subtle, #232323)",color:"var(--text-primary, #ffffff)",border:"1px solid var(--border-primary, #333333)",cursor:"pointer",fontSize:"12px",display:"flex",alignItems:"center",justifyContent:"center",gap:"6px"}},so.copy({h:r,width:13,height:13}),"Copiar Link")),r("div",{style:{width:"100%",height:"1px",backgroundColor:"var(--border-primary, #2e2e2e)",marginBottom:"16px"}}),r("div",{style:{width:"100%",textAlign:"left"}},r("label",{style:{fontSize:"11px",color:"var(--text-tertiary, #a4a4a4)",display:"block",marginBottom:"6px"}},"Ou conecte manualmente com API Key (sk-...) ou Token:"),r("div",{style:{display:"flex",gap:"8px"}},r("input",{type:"password",placeholder:"sk-... ou mcp_at_...",value:T,onChange:W=>E(W.target.value),style:{flex:"1",backgroundColor:"var(--surface-inset, #101010)",border:"1px solid var(--border-primary, #333333)",borderRadius:"6px",padding:"8px 12px",color:"var(--text-primary, #ffffff)",fontSize:"12px",outline:"none"}}),r("button",{type:"button",className:"nm-btn","data-variant":"primary",onClick:xu,style:{padding:"8px 14px"}},"Conectar"))));return r("div",{"data-nexusmind-root":"true",className:"nm-workspace"},r("style",{"data-nexusmind-theme":"true"},Ei),x?r("div",{className:"nm-container"},(()=>{const W=Ud(w,L,we),Y=Hs({activeModelsCount:W,agentsCount:Na,devShowcaseEnabled:U}),re=Ks({routerHealth:te,profileStatus:h.status,dashboardStatus:b.status,modelsCount:w.length}),se=async()=>{try{if(a.host&&a.host.spawn){await a.host.spawn("open",{args:[Cn]});return}}catch{}try{typeof window<"u"&&window.open&&window.open(Cn,"_blank")}catch{}},_e=mr(z,k),ze=r("div",{className:"nm-shell-actions"},r("span",{className:"nm-account",title:_e},_e,r("button",{type:"button",className:"nm-btn","data-variant":"ghost",onClick:ku,title:"Desconectar conta","aria-label":"Desconectar conta",style:{padding:"0 4px",fontSize:"11px"}},"\u2715")),r("button",{type:"button",className:"nm-btn",onClick:se,title:`Abrir recarga (${Cn})`},"Recarregar saldo"),r("button",{type:"button",className:"nm-btn","data-variant":"primary",onClick:Gn,disabled:Ra},so.sync({h:r,width:13,height:13}),Ra?"Sincronizando...":"Sincronizar modelos")),De=D==="models"?[]:(we?.groups||[]).filter(Ce=>!Ce.has_key),nt=po||De.length>0?r("div",{style:{display:"flex",flexDirection:"column",gap:"8px"}},po?r("div",{className:"nm-status-banner",role:"status","data-tone":po.type==="success"?"ok":po.type==="error"?"danger":"info"},r("span",null,po.text),r("button",{type:"button",className:"nm-status-banner-close",onClick:()=>Te(null),"aria-label":"Fechar mensagem"},"\u2715")):null,...De.map(Ce=>r("div",{key:`keyless-group-${Ce.id}`,className:"nm-status-banner",role:"status","data-tone":"info","data-keyless-banner":Ce.provider_id},r("span",null,`${Ce.name}: sem chave ativa na sua conta.`),r("button",{type:"button",className:"nm-btn","data-variant":"primary","data-create-key-btn":Ce.provider_id,disabled:j===Ce.provider_id,onClick:()=>void Ge(Ce),style:{padding:"4px 10px",fontSize:"12px"}},j===Ce.provider_id?"Criando chave...":`Criar chave para ${Ce.name}`)))):null,xt=D==="overview"?r(ve,{token:v!=="connected"?v:"",loadToken:()=>oa(a),catalogSnapshot:we}):D==="showcase"&&U?r(Lt,{hostUI:de}):D==="routing"?r(ye,{hostUI:de,quarantinesCount:Object.keys(me).length,rankingElement:r(Ze,{models:w,disabledModels:L,modelTests:M,onTestSingleModel:Wn,onNotify:Te,vipPolicy:q,onSetModelAccessMode:sa,onQuickProtectVips:zt,qualityBench:he,onUpdateQualityBench:Ie,quarantines:me,catalogSnapshot:we,hostUI:de}),routerElement:r(Yt,{models:w,activeGroups:Pe,onNotify:Te,hostUI:de}),autopilotElement:r(ea,{models:w,disabledModels:L,vipPolicy:q,onUpdateVipPolicy:et,autopilotCfg:H,onUpdateAutopilotCfg:Ce=>{ne(Ce),yp(Ce)},quarantines:me,onRefreshQuarantines:()=>ue(Jt()),qualityBench:he,onUpdateQualityBench:Ie,failoverLog:je,onRefreshFailoverLog:()=>Oe(Do()),rankingSnapshot:_t,onNotify:Te,hostUI:de})}):D==="usage"?r(ta,{token:v!=="connected"?v:"",loadToken:()=>oa(a),hostUI:de,onNotify:Ce=>Te({type:"info",text:Ce})}):D==="quality"?r(_a,{token:v!=="connected"?v:"",loadToken:()=>oa(a),qualityBench:he,onNotify:Te,onMeasureNow:async Ce=>{await Ri(a).catch(()=>{});const tt=await wa(a).catch(()=>({})),Ue=qe=>{const jt=qe&&Ne[qe]||Pe[0]||Wo.nexusmind_openai,Je=tt[jt.id]||jt.defaultKey||"";return{...jt,defaultKey:Je}};let Re=(_t?.models||[]).filter(qe=>!qe.isDisabled&&qe.model).slice(0,8).map(qe=>({model:qe.model,group:Ue(qe.group)}));if(Re.length===0&&Array.isArray(w)&&w.length>0&&(Re=w.filter(qe=>qe?.id&&!L.includes(qe.id)).slice(0,8).map(qe=>{const jt=la(qe,Ne);return{model:qe.id,group:Ue(jt[0])}})),Re.length===0&&(Re=Pe.filter(qe=>qe?.defaultModel).slice(0,8).map(qe=>({model:qe.defaultModel,group:Ue(qe.id)}))),Re.length===0){Te({type:"error",text:"Nenhum modelo ativo encontrado para medir. Sincronize o cat\xE1logo primeiro."});return}Ce(`Medindo 0/${Re.length}...`);const rt=await _o(a,Re,(qe,jt)=>Ce(`Medindo ${qe}/${jt}...`));Ie(rt);const St=Re.map(qe=>rt[qe.model]).filter(Boolean),Pt=St.filter(qe=>qe.online&&qe.toolCallOk).length,go=St.filter(qe=>qe.errorKind==="auth_error").length;Te({type:Pt>0?"success":"info",text:go>0?`Medi\xE7\xE3o conclu\xEDda (${Re.length} modelos): ${Pt} aprovados, ${go} sem chave local.`:`Medi\xE7\xE3o conclu\xEDda para ${Re.length} modelos (${Pt} aprovados).`})}}):D==="agents"?r(Bt,{models:w,disabledModels:L,modelTests:M,onNotify:Te,vipPolicy:q,onToggleVipAgent:Da,onFailoverAgent:Ce=>Sa(Ce,"Failover manual pela aba Agentes","manual"),agentUsageBySlug:Fe,hostUI:de,renderModelMark:(Ce,tt)=>lt(n,{model:Ce,groupId:tt,size:16,hostUI:de})}):r(ut,{models:w,disabledModels:L,activeGroups:Pe,activeGroupsMap:Ne,isOfflineGroups:dt,getModelGroups:la,modelTests:M,modelQualifications:V,qualityBench:he,quarantines:me,vipPolicy:q,usageByModelCache:G,loadingCatalog:uo,token:v!=="connected"?v:"",loadToken:()=>oa(a),hostUI:de,onToggleModel:Nu,onTestSingleModel:Wn,onQualifySingleModel:Ki,onSetModelAccessMode:sa,onEnableFilteredBulk:Cu,onDisableFilteredBulk:Mu,onDisableFreeBulk:Au,onBatchTestVisible:_u,onBatchQualifyVisible:wu,onQuickProtectVips:zt,onBatchDisableUnavailable:Su,onPullModels:Gn,catalogSnapshot:we,isConnected:x,onCreateGroupKey:Ge,creatingKeyGroup:j,onSaveGroupLocalSecret:(Ce,tt)=>Me(Ce,tt),savingLocalSecretGroup:He});return Gs(n,{title:"NexusMind",icon:"N",statusBadge:Ws(n,re),tabs:Y,activeTab:D,onTabChange:Ce=>K(Ce),tabVariant:"navigation",tabsStyle:"v3",navLabel:"Navega\xE7\xE3o do NexusMind",actions:ze,banner:nt,hostUI:de,children:xt})})()):r("div",{className:"nm-container"},Tu()))}a.pages.register({id:"nexusmind",title:"NexusMind Gateway",layout:"workspace",primary:!0,placement:"topbar",icon:um,component:function(){return r(i,{isSettingsCard:!1})}}),a.settingsCards&&a.settingsCards.register({id:"nexusmind-settings",title:"NexusMind Gateway",group:"AI Models & Gateways",component:function(){return r(i,{isSettingsCard:!0})}});const s=new Set,u=new Set,l=async(y,v,f,x)=>{const S=String(y||"").trim().toLowerCase();if(!(!S||u.has(S))){u.add(S);try{const h=Nn(),N=ua(),b=ja();let C=[],k=[];try{const F=localStorage.getItem("nexusmind_cached_models");F&&(C=JSON.parse(F));const R=localStorage.getItem("nexusmind_disabled_models");R&&(k=JSON.parse(R))}catch{}const A=await va(a).catch(()=>({byModel:{},sampleSize:0})),z=Ot(),_=ha({catalogModels:C,groups:z,usageByModel:A.byModel,usageSampleSize:A.sampleSize,disabledModels:k,tier:"geral",policy:Ea(),vipPolicy:N,qualityBench:b,quarantines:Jt()});await Uo(a,z,{agentKeyOrName:y,errorText:v,httpStatus:x,trigger:f,rankingSnapshot:_,vipPolicy:N,qualityBench:b,disabledModels:k,wakeAfter:h.wakeOnFailover,notify:h.notifyOnFailover})}catch(h){console.warn("[NEXUSMIND] Falha no failover em background:",h)}finally{u.delete(S)}}},c=y=>{const v=y?.detail||y||{},f=v.agentKey||v.agente||v.agentName||v.agent_pubkey;if(!f)return;const x=Number(v.httpStatus??v.status??v.statusCode),S=Number.isFinite(x)&&x>=100&&x<=599?x:void 0;l(String(f),String(v.error||v.reason||"orgfy.failover.requested"),"orgfy_event",S)};try{typeof window<"u"&&window.addEventListener&&window.addEventListener("orgfy.failover.requested",c);const y=a?.events||a?.bus;typeof y?.on=="function"&&y.on("orgfy.failover.requested",c)}catch{}let p=null;(()=>{p&&clearInterval(p);const y=Nn(),v=Math.max(5,y.pollIntervalSec||12)*1e3;p=setInterval(()=>{if(!Nn().enabled)return;const f=js(a);for(const x of f)s.has(x.signature)||(s.add(x.signature),l(x.agentKey,x.errorText,"watchdog"))},v),typeof p?.unref=="function"&&p.unref()})(),typeof a?.on=="function"&&a.on("dispose",()=>{p&&(clearInterval(p),p=null);try{typeof window<"u"&&window.removeEventListener&&window.removeEventListener("orgfy.failover.requested",c);const y=a?.events||a?.bus;typeof y?.off=="function"&&y.off("orgfy.failover.requested",c)}catch{}});const m=async(y,v,f=1e4)=>{var x;if(!((x=a?.host)!=null&&x.request))throw new Error("ctx.host.request indispon\xEDvel neste runtime do Buzz");const S=performance.now(),h=await a.host.request({url:y,method:"GET",headers:{Authorization:`Bearer ${v}`,Accept:"application/json","User-Agent":"BuzzDesktop/NexusMindPlugin"},timeoutMs:f}),N=Math.round(performance.now()-S);let b=null;try{b=h.body?JSON.parse(h.body):null}catch{b=null}return{status:h.status,body:h.body,json:b,latencyMs:N}},d=async(y=!1)=>{try{localStorage.removeItem("nexusmind_mcp_token")}catch{}return Ut(a).getAccessToken({force:y})},g=async()=>{const y=Ut(a);let v=await d(!1);if(!v)return{status:"unavailable",source:"unavailable",balanceUsd:null,currency:"USD",accountHolder:null,reason:y.getState().expired?ma:"Nenhum token OAuth/MCP da conta encontrado em ~/.buzz/.nexusmind_auth_session.json"};const f=async S=>{var h,N,b;const C=performance.now(),k=$t(S)?await It(a,{getToken:()=>S,sessionManager:y,storage:null,userAgent:"BuzzDesktop/NexusMindPlugin"}).getProfile():await Wt(a,{getToken:()=>S,storage:null,userAgent:"BuzzDesktop/NexusMindPlugin"}).getUserProfile(),A=Math.round(performance.now()-C);if(k.status==="live"&&k.data){const z=k.data,_=typeof z.balance=="number"?z.balance:null;return{status:_!==null?"active":"partial",source:k.source==="mcp"?"live_mcp":"live_api",httpStatus:200,latencyMs:A,balanceUsd:_,currency:"USD",accountHolder:z.username||z.email||null,role:z.role||null}}return{status:((h=k.error)==null?void 0:h.http_status)===401?"unauthorized":"error",httpStatus:((N=k.error)==null?void 0:N.http_status)??null,error:((b=k.error)==null?void 0:b.message)||"Erro ao consultar perfil"}};let x=await f(v);if(!$t(v)&&(!x||x.httpStatus===401)){const S=await d(!0);S&&S!==v&&(v=S,x=await f(v))}return x&&(x.status==="active"||x.status==="partial")?x:{status:"unavailable",source:"live_api_error",httpStatus:x?.httpStatus??null,balanceUsd:null,currency:"USD",accountHolder:null,error:x?.error||"Sess\xE3o expirada ou sem permiss\xE3o de leitura de saldo"}};if((t=a.decisions)!=null&&t.registerProvider)try{const y=a.decisions.registerProvider(ul(a,Ot()));a.on&&typeof y=="function"&&a.on("dispose",()=>{try{y()}catch{}}),console.log("[NEXUSMIND] DecisionProvider 'nexusmind-fast' registrado em ctx.decisions.")}catch(y){console.warn("[NEXUSMIND] Falha ao registrar DecisionProvider:",y)}if((e=a.agents)!=null&&e.addInstructions)try{a.agents.addInstructions({id:"nexusmind-gateway-v2",text:`NexusMind AI Gateway (Cortexx Platform) \u2014 Roteamento Unificado & Melhor Modelo por Tier:
Acesso din\xE2mico a todos os grupos de modelos LLM ativos na conta NexusMind (OpenAI, Claude, Gemini-Saldo, Antigravity, Grok e novos grupos) com roteamento inteligente, ping real e DecisionProvider nativo.
Ferramentas nativas do Gateway:
1. nexusmind_models({ group? }): Consulta modelos dispon\xEDveis em tempo real (/v1/models) via host bridge com lat\xEAncia real.
2. nexusmind_status(): Ping HTTP real nos grupos ativos da conta e consulta ao vivo de saldo/perfil (/api/v1/user/profile).
3. nexusmind_best_model({ tier?, exclude_models?, prefer_free?, avoid_free?, max_probes? }): Faz ping real em paralelo e elege o melhor modelo saud\xE1vel para o tier ('tier1_fast' | 'tier2_balanced' | 'tier3_frontier' | 'reasoning' | 'decision'), evitando modelos :free com rate limit por padr\xE3o.
4. nexusmind_apply_best_model({ agente, tier?, exclude_models?, prefer_free? }): Seleciona o melhor modelo saud\xE1vel para o tier e j\xE1 aplica diretamente no agente via ctx.agents.save().
5. nexusmind_model_ranking({ tier?, live_probe?, avoid_free?, limit? }): Retorna o ranking real de modelos combinando telemetria do Gateway (nm_usage.json) + ping ao vivo, e atualiza ~/.buzz/.scratch/nexusmind-model-ranking.json para todo o ecossistema.
Use nexusmind_model_ranking, nexusmind_best_model ou nexusmind_apply_best_model sempre que precisar garantir o melhor modelo online para um card ou recuperar de erro 429/502.`}),console.log("[NEXUSMIND] ctx.agents.addInstructions registrado com sucesso.")}catch(y){console.warn("[NEXUSMIND] Falha ao registrar addInstructions:",y)}if((o=a.agents)!=null&&o.addTool)try{a.agents.addTool({name:"nexusmind_models",description:"Lista todos os modelos de IA dispon\xEDveis em tempo real no gateway NexusMind via ctx.host.request, com provedores, grupos, lat\xEAncia real e endpoints.",inputSchema:{type:"object",properties:{group:{type:"string",description:"Filtrar por grupo din\xE2mico da conta (ex: 'nexusmind_openai', 'nexusmind_anthropic', 'nexusmind_gemini', 'nexusmind_antigravity', 'nexusmind_grok') ou 'all' (default: 'all')"}}},call:async(y,v,f)=>{const x=f?.group||"all",S=Ot(),h=Object.entries(S).filter(([_,F])=>x==="all"||_===x||F.platformKey===x),N={},b=new Map;await Promise.all(h.map(async([_,F])=>{var R,I,T,E;const w=performance.now(),B=F.defaultKey||await ka(a,F.id||_);if(!B){N[_]={status:"disabled",reason:F.disabledReason||"Sem chave ativa configurada"};return}try{const L=await m(`${st}/models`,B,1e4);if(L.status<200||L.status>=300){const M=((I=(R=L.json)==null?void 0:R.error)==null?void 0:I.message)||((T=L.json)==null?void 0:T.message)||`HTTP ${L.status}`;N[_]={status:"error",httpStatus:L.status,error:M,latencyMs:L.latencyMs};return}const X=Array.isArray((E=L.json)==null?void 0:E.data)?L.json.data:[];N[_]={status:"operational",httpStatus:L.status,latencyMs:L.latencyMs,totalModels:X.length};for(const M of X){const P=M?.id;if(!P)continue;const V=b.get(P);V?(V.groups.includes(_)||V.groups.push(_),V.latencyMs=Math.min(V.latencyMs,L.latencyMs)):b.set(P,{id:P,displayName:M.display_name||P,group:_,groups:[_],platform:F.platformKey,baseUrl:st,status:"active",latencyMs:L.latencyMs,createdAt:M.created_at??M.created??null})}}catch(L){const X=Math.round(performance.now()-w);N[_]={status:"error",httpStatus:null,error:L?.message||String(L),latencyMs:X}}}));const C=Array.from(b.values()).sort((_,F)=>_.id.localeCompare(F.id)),k=Object.values(N),A=k.some(_=>_.status==="error"),z=k.length===0||k.every(_=>_.status==="error");return JSON.stringify({gateway:"https://api.nexusmind.digital",transport:"ctx.host.request",protocol:"OpenAI-compatible /v1",fetchedAt:new Date().toISOString(),status:z?"error":A?"degraded":"operational",filter:x,totalGroups:h.length,groups:N,totalModels:C.length,models:C},null,2)}}),a.agents.addTool({name:"nexusmind_status",description:"Retorna a telemetria ao vivo do gateway NexusMind via ctx.host.request nos grupos ativos da conta e consulta real de saldo/quota na API do usu\xE1rio (sem valores hardcoded).",inputSchema:{type:"object",properties:{}},call:async(y,v)=>{const f=Ot(),x={};let S=0,h=0;const[,N]=await Promise.all([Promise.all(Object.entries(f).map(async([A,z])=>{var _,F,R,I;const T=performance.now(),E=z.defaultKey||await ka(a,z.id||A);if(!E){x[A]={groupName:z.groupName,platform:z.platformKey,status:"disabled",reason:z.disabledReason||"Sem chave ativa configurada"};return}try{const w=await m(`${st}/models`,E,1e4);if(w.status>=200&&w.status<300){const B=Array.isArray((_=w.json)==null?void 0:_.data)?w.json.data.length:0;x[A]={groupName:z.groupName,platform:z.platformKey,status:"operational",httpStatus:w.status,latencyMs:w.latencyMs,activeModels:B,defaultModel:z.defaultModel},S+=w.latencyMs,h++}else{const B=((R=(F=w.json)==null?void 0:F.error)==null?void 0:R.message)||((I=w.json)==null?void 0:I.message)||`HTTP ${w.status}`;x[A]={groupName:z.groupName,platform:z.platformKey,status:"error",httpStatus:w.status,error:B,latencyMs:w.latencyMs}}}catch(w){const B=Math.round(performance.now()-T);x[A]={groupName:z.groupName,platform:z.platformKey,status:"offline",httpStatus:null,error:w?.message||String(w),latencyMs:B}}})),g()]),b=h>0,C=h>0?Math.round(S/h):null,k=h===Object.keys(f).length?"operational":h>0?"degraded":"outage";return JSON.stringify({gateway:"https://api.nexusmind.digital",transport:"ctx.host.request",online:b,status:k,protocol:"OpenAI-compatible /v1",measuredAt:new Date().toISOString(),averageLatencyMs:C,activeGroupsCount:`${h}/${Object.keys(f).length}`,groups:x,syncedWithHarness:!0,quota:N},null,2)}}),a.agents.addTool({name:"nexusmind_best_model",description:"Faz ping real em paralelo nos melhores candidatos do NexusMind para o tier solicitado ('tier1_fast' | 'tier2_balanced' | 'tier3_frontier' | 'reasoning' | 'decision') e retorna o melhor modelo online (capacidade + menor lat\xEAncia), evitando modelos :free inst\xE1veis por padr\xE3o.",inputSchema:{type:"object",properties:{tier:{type:"string",enum:["tier1_fast","tier2_balanced","tier3_frontier","reasoning","decision"],description:"Tier desejado para a tarefa (default: 'tier2_balanced')"},exclude_models:{type:"array",items:{type:"string"},description:"Lista de modelos em erro/rate-limit a excluir do ranking"},prefer_free:{type:"boolean",description:"Se true, restringe a candidatos FREE (default: false)"},avoid_free:{type:"boolean",description:"Se true (padr\xE3o), evita modelos :free propensos a HTTP 429"},max_probes:{type:"number",description:"Quantidade m\xE1xima de modelos testados ao vivo (1..8, default: 5)"}}},call:async(y,v,f)=>{const x=await bo(a,Ot(),{tier:f?.tier,exclude_models:Array.isArray(f?.exclude_models)?f.exclude_models:void 0,prefer_free:!!(f!=null&&f.prefer_free),avoid_free:f?.avoid_free!==!1,max_probes:typeof f?.max_probes=="number"?f.max_probes:void 0});return JSON.stringify(x,null,2)}}),a.agents.addTool({name:"nexusmind_apply_best_model",description:"Elege ao vivo o melhor modelo saud\xE1vel no NexusMind para o tier solicitado e atualiza automaticamente a configura\xE7\xE3o do agente alvo no Buzz Desktop via ctx.agents.save().",inputSchema:{type:"object",properties:{agente:{type:"string",description:"Nome ou key do agente alvo no Buzz (ex: 'OrgFy Teo', 'OrgFy Val')"},tier:{type:"string",enum:["tier1_fast","tier2_balanced","tier3_frontier","reasoning","decision"],description:"Tier desejado (default: 'tier2_balanced')"},exclude_models:{type:"array",items:{type:"string"},description:"Modelos a excluir do ranking (ex: modelo com 429)"},prefer_free:{type:"boolean",description:"Se true, prioriza modelos FREE (default: false)"}},required:["agente"]},call:async(y,v,f)=>{const x=await ll(a,Ot(),{agente:String(f?.agente||""),tier:f?.tier,exclude_models:Array.isArray(f?.exclude_models)?f.exclude_models:void 0,prefer_free:!!(f!=null&&f.prefer_free)});return JSON.stringify(x,null,2)}}),a.agents.addTool({name:"nexusmind_model_ranking",description:"Retorna o ranking real de modelos do NexusMind Gateway combinando telemetria de uso real (nm_usage.json), lat\xEAncia, cache hit, custo e opcionalmente ping HTTP 200 ao vivo, persistindo o snapshot compartilhado em ~/.buzz/.scratch/nexusmind-model-ranking.json.",inputSchema:{type:"object",properties:{tier:{type:"string",enum:["geral","tier1_fast","tier2_balanced","tier3_frontier","reasoning","decision"],description:"Tier do ranking desejado (default: 'geral')"},live_probe:{type:"boolean",description:"Se true, faz ping HTTP 200 ao vivo nos top candidatos antes de ranquear (default: false)"},avoid_free:{type:"boolean",description:"Se true (padr\xE3o), penaliza modelos :free propensos a HTTP 429"},limit:{type:"number",description:"Quantidade de modelos retornados no ranking (default: 15)"}}},call:async(y,v,f)=>{const x=f?.tier||"geral",S=f?.avoid_free!==!1,h=Math.max(1,Math.min(50,Number(f?.limit||15))),N=await va(a),b={},C=Ot();if(f!=null&&f.live_probe){const _=await bo(a,C,{tier:x==="geral"?"tier2_balanced":x,avoid_free:S,max_probes:6});for(const F of _.ranking)b[F.model]={status:F.online?"ok":"error",latency:F.latencyMs??void 0,errorMsg:F.error}}let k=[];try{const _=localStorage.getItem("nexusmind_cached_models");_&&(k=JSON.parse(_))}catch{}const A=Ea(),z=ha({catalogModels:k,groups:C,usageByModel:N.byModel,usageSampleSize:N.sampleSize,liveProbes:b,tier:x,avoidFree:A.forceFree?!1:S,policy:A});return await Zr(a,z),JSON.stringify({...z,models:z.models.slice(0,h)},null,2)}}),a.agents.addTool({name:"nexusmind_failover_agent",description:"Executa failover inteligente com Circuit Breaker e prote\xE7\xE3o estrita VIP: coloca o modelo que falhou em quarentena (TTL por classe de erro) e troca o agente para o melhor candidato saud\xE1vel do pool apropriado (Auto para workers, cadeia VIP para Iris/Conselho).",inputSchema:{type:"object",properties:{agente:{type:"string",description:"Nome ou key do agente alvo no Buzz"},erro:{type:"string",description:"Mensagem de erro observada (ex: weekly limit, 404, malformed_function_call, stream ended)"},wake:{type:"boolean",description:"Se true, acorda o agente ap\xF3s aplicar o novo modelo (default: true)"}},required:["agente"]},call:async(y,v,f)=>{const x=await va(a);let S=[];try{const A=localStorage.getItem("nexusmind_cached_models");A&&(S=JSON.parse(A))}catch{}const h=ua(),N=ja(),b=Ot(),C=ha({catalogModels:S,groups:b,usageByModel:x.byModel,usageSampleSize:x.sampleSize,tier:"geral",policy:Ea(),vipPolicy:h,qualityBench:N,quarantines:Jt()}),k=await Uo(a,b,{agentKeyOrName:String(f?.agente||""),errorText:f!=null&&f.erro?String(f.erro):void 0,trigger:"tool",rankingSnapshot:C,vipPolicy:h,qualityBench:N,wakeAfter:f?.wake!==!1,notify:!0});return JSON.stringify(k,null,2)}}),a.agents.addTool({name:"nexusmind_quality_bench",description:"Roda sonda real de qualidade (Tool-Calling Fidelity + integridade de resposta + lat\xEAncia) nos modelos informados ou nos principais do cat\xE1logo, salvando o resultado em ~/.buzz/.scratch/nexusmind-quality-bench.json.",inputSchema:{type:"object",properties:{modelos:{type:"array",items:{type:"string"},description:"Lista opcional de modelos a testar"}}},call:async(y,v,f)=>{const x=Ot(),S=Object.values(x),h=x.nexusmind_openai||S[0]||Wo.nexusmind_openai,N=(Array.isArray(f?.modelos)&&f.modelos.length>0?f.modelos.map(String):S.filter(C=>C.enabled!==!1).map(C=>C.defaultModel)).slice(0,8).map(C=>({model:C,group:x[la(C)[0]]||h})),b=await _o(a,N);return JSON.stringify({tested:N.length,results:b},null,2)}}),a.agents.addTool({name:"nexusmind_vip_policy",description:"Consulta ou atualiza a pol\xEDtica de prote\xE7\xE3o VIP (3 estados: auto | vip | blocked) e agentes protegidos (OrgFy Iris, Conselho).",inputSchema:{type:"object",properties:{action:{type:"string",enum:["get","set_model_mode","toggle_vip_agent"],description:"A\xE7\xE3o (default: 'get')"},model:{type:"string",description:"ID do modelo quando action='set_model_mode'"},mode:{type:"string",enum:["auto","vip","blocked"],description:"Novo modo do modelo"},agent:{type:"string",description:"Nome do agente quando action='toggle_vip_agent'"}}},call:async(y,v,f)=>{let x=ua();return f?.action==="set_model_mode"&&f!=null&&f.model&&f!=null&&f.mode?(x=Zo(x,String(f.model),f.mode),await yo(a,x)):f?.action==="toggle_vip_agent"&&f!=null&&f.agent&&(x=Qo(x,String(f.agent)),await yo(a,x)),JSON.stringify(x,null,2)}}),a.agents.addTool({name:"nexusmind_router_status",description:"Consulta sa\xFAde, m\xE9tricas reais (taxa de sucesso, hops, lat\xEAncia p50, circuitos abertos) ou reseta os Circuit Breakers do Roteador Local NexusMind (porta 4199).",inputSchema:{type:"object",properties:{action:{type:"string",enum:["status","metrics","reset_circuits"],description:"A\xE7\xE3o desejada (default: 'status')"}}},call:async(y,v,f)=>{const x=String(f?.action||"status");if(x==="reset_circuits")return JSON.stringify(await Gi(a),null,2);if(x==="metrics")return JSON.stringify(await ho(a),null,2);const[S,h]=await Promise.all([Jo(a),ho(a)]);return JSON.stringify({health:S,metrics:h},null,2)}}),console.log("[NEXUSMIND] 9 agentTools + DecisionProvider registrados com sucesso no harness do Buzz.")}catch(y){console.warn("[NEXUSMIND] Falha ao registrar agentTools:",y)}}export{oo as ALL_USAGE_TREND_METRICS,fu as ANTHROPIC_ONLY_CLAUDE,vu as ANTIGRAVITY_ONLY_CLAUDE,Vt as BRAND_DISPLAY_NAMES,Wo as CANONICAL_GROUPS,Gl as CATALOG_POLL_INTERVAL_MS,eu as CATALOG_SCHEMA_VERSION,Wl as CATALOG_STALE_MS,as as CHANNEL_MONITOR_CACHE_PREFIX,ts as CHANNEL_MONITOR_DEFAULT_BASE_URL,os as CHANNEL_MONITOR_RANGES,en as DECISION_CONTEXT_MAX_CHARS,Cl as DEFAULT_ACCOUNT_LABEL,$n as DEFAULT_MODELS_FILTER_STATE,gi as DEFAULT_PAGE_SIZE,Nl as DEFAULT_TOKEN_LIFETIME_SEC,Vs as DEFAULT_WORKSPACE_SECTION,sd as FILTER_BAR_CSS,ad as FILTER_SEARCH_DEBOUNCE_MS,ft as GATEWAY_ANTHROPIC_BASE_URL,Wa as GATEWAY_GEMINI_NATIVE_BASE_URL,st as GATEWAY_OPENAI_BASE_URL,Pi as GOOSE_MAX_MODELS_PER_GROUP,sm as GOOSE_SECRETS_MERGE_PY,ti as HOST_UI_AUDIT,bn as ICON_ACTION_CSS,lr as LOCAL_ROUTER_BASE_URL,Fi as LOCAL_ROUTER_DEFAULT_BASE_URL,Dn as LOCAL_ROUTER_PROVIDER_ID,nc as MCP_EMPTY_HEALTH_MESSAGE,Mt as MCP_SESSION_EXPIRED_MESSAGE,Ha as MISSING_LOCAL_SECRET_WARNING,wd as MODELS_FILTERS_STORAGE_KEY,_d as MODELS_METRICS_CACHE_TTL_MS,Ad as MODELS_SORT_OPTIONS,ki as MODELS_TAB_BULK_ACTIONS,qd as MODELS_TAB_CSS,Mr as MODEL_CATALOG_STORAGE_KEY,an as NEXUSMIND_API_BASE_URL,Di as NEXUSMIND_AUTH_JSON_PATHS,ar as NEXUSMIND_CACHE_PREFIX,Tl as NEXUSMIND_MCP_API_URL,Vu as NEXUSMIND_MCP_ENDPOINT,Cn as NEXUSMIND_RECHARGE_URL,Ei as NEXUSMIND_THEME_CSS,_l as OAUTH_TOKEN_URL,Qr as OFFICIAL_ARTWORK,cm as OFFICIAL_ENDPOINTS,Zt as OVERVIEW_SEMANTIC_COLORS,yd as OVERVIEW_TAB_CSS,od as PAGE_SIZE_OPTIONS,Bl as PERSIST_GROUP_SECRETS_PY,Ar as PI_RESTART_NOTICE,_r as PLATFORM_PRESENTATION_MAP,Sl as PROACTIVE_REFRESH_MARGIN_SEC,Ms as ROUTING_RANKING_CSS,zn as ROUTING_SUBSECTIONS,Ko as SEMANTIC_HEX_ALLOWLIST,ma as SESSION_EXPIRED_MESSAGE,pr as SESSION_FILE_PATHS,Ba as SESSION_ID_PREFIX,pa as UNATTRIBUTED_AGENT,wi as USAGE_PERIOD_OPTIONS,Xi as VIP_TIER_GROUP_MAP,au as VIRTUAL_TIER_SPECS,Ao as accountGroupsToMap,Gr as aggregateMoneyDistribution,ko as aggregateUsageByAgent,Ol as aggregateUsageLogsByApiKey,Fl as aggregateUsageLogsByGroup,El as aggregateUsageLogsByModel,pm as apply,ll as applyBestModelToAgent,er as applyQuickVipPreset,el as applyVipLaddersToControlPlane,Rl as buildAccountGroupsFromApi,Oi as buildAuthEnvVars,Xr as buildCanonicalModelKey,us as buildChannelModelMatrixGrid,Za as buildChannelMonitorQuery,mn as buildDailyUsageCacheKey,ql as buildDynamicSyncProviders,lm as buildGooseProviderConfigs,Ql as buildGooseProvidersPayload,fs as buildGroupHealthRows,ha as buildModelRankingSnapshot,pu as buildPiCatalog,Zl as buildPiCatalogJson,du as buildRealPiCatalogModel,cu as buildRouterCatalogProvider,iu as buildThinkingLevelMapFromMetadata,Hs as buildV3ShellTabs,uu as buildVirtualTierEntries,rd as buildVisiblePageNumbers,yn as canonicalizeModelId,$o as catalogGroupsToAccountGroups,Ca as classifyGatewayError,Od as classifyModelCostBucket,ou as classifyModelType,Kp as clearModelsMetricsCache,Kr as computeAverageDailySpend,Wr as computeBalanceRunway,Jl as computeCatalogDiff,Ir as computeCatalogHash,Ci as computeCostBarValue,nd as computePagination,xo as computePercentile,Ln as computePeriodDelta,Ia as computeTodayDeltaVsAverage,Ud as countActiveCatalogModels,bi as countActiveSecondaryFacets,En as countAgentsByModelFromSnapshot,Sn as countBuzzAgentsFromSnapshot,vr as createAccountSessionManager,Kl as createAndPersistGroupKey,pd as createAutopilotFailoverTabComponent,Yl as createDefaultTargetWriter,td as createDevShowcaseTabComponent,nr as createInitialResourceState,md as createLocalRouterTabComponent,es as createModelCatalogService,Ts as createModelRankingTabComponent,Bd as createModelsTabComponent,Fs as createNexusMindAgentsTabComponent,Wt as createNexusMindApiClient,ul as createNexusMindDecisionProvider,It as createNexusMindMcpClient,kd as createOverviewTabComponent,fd as createQualityTabComponent,hd as createRoutingTabComponent,mi as createTrendAreaChartComponent,Ys as createTrendMultiplesChartComponent,Yd as createUsageTabComponent,Ks as deriveGatewayHealth,Mo as deriveProviderIdForGroup,Ya as detectHostBrandIcons,Cr as diffNewLocalSecrets,br as enumerateDateRange,Uo as executeAgentFailover,So as extractAccountIdentity,jl as extractActiveGroupSecrets,rr as extractAgentFromSessionId,wo as extractHttpStatusFromText,Xd as extractModelStats,it as extractNormalizedModelSlug,Jd as extractTrendPoints,Yi as extractVipLaddersFromControlPlane,Dr as fetchChannelMonitorBundle,ns as fetchChannelMonitorDimensions,ls as fetchChannelMonitorErrors,is as fetchChannelMonitorMatrix,Pr as fetchChannelMonitorModels,rs as fetchChannelMonitorSnapshot,$i as fetchUsageAboveFold,Ti as fetchUsageAboveFoldViaMcp,Ii as fetchUsageBelowFold,zi as fetchUsageBelowFoldViaMcp,Zp as fetchUsageTabBundle,Qp as fetchUsageTabBundleViaMcp,Ur as formatAvailabilityPct,$a as formatBlockErrorMessage,Xl as formatCatalogDiffBanner,vn as formatCompactTokensPtBr,za as formatCurrencyPtBr,nn as formatDataAge,Br as formatDayMonthLongPtBr,Rr as formatErrorRatePct,li as formatFailoverErrorDisplay,Ed as formatHiddenDisabledNotice,ia as formatIntegerPtBr,ht as formatLatencyMs,hn as formatLatencyPtBr,ds as formatMatrixChannelLabel,$d as formatModelCostPerMillionPtBr,Id as formatModelLatencyP50PtBr,zd as formatModelSpend30dPtBr,Td as formatModelUsageSubtext,Eo as formatPercentPtBr,uc as formatRateMultiplier,fn as formatRelativeAge,or as formatResourceStatusLabel,sr as formatTelemetryErrorCause,Ll as formatTruncationNotice,kt as formatUsageCostUsd,io as formatUsageCountPtBr,Wd as formatUsageDateTimeShort,Ni as formatUsageDurationMs,wt as formatUsageErrorTag,Qt as formatUsageNumber,Bo as formatUsagePeriodLabelPtBr,ro as formatUsagePluralWord,Ft as formatUsageTokens,ui as formatUsdPtBr,Ut as getAccountSessionManager,gu as getActiveAccountGroups,zr as getActiveCatalogSnapshot,Ot as getActiveGroupsMap,ws as getCachedOfficialBrandSvg,Li as getGroupCatalog,qa as getModelAccessMode,la as getModelGroups,xi as getModelsMetricsCacheEntry,Va as getOfflineFallbackGroups,Ta as getPlatformPresentation,Gt as getTodayDateKey,Vd as groupUsageErrorsByStatus,ra as groupsWithModels,Nd as hasActiveModelsFilters,Ri as hydrateCanonicalGroupKeys,At as inferCanonicalGroupForModel,dm as inject,Un as isChatCatalogModel,ed as isDevShowcaseEnabled,ln as isLocalRouterTierModel,on as isMcpToken,Ma as isMcpUnauthorizedError,na as isUsableApiKeySecret,vl as isUsageLogError,ca as isVipAgent,Nr as loadAccountGroups,$s as loadAgentUsage30dFromMcp,va as loadGatewayUsageByModel,Dl as loadLocalGroupHealth,vs as loadOverviewData,oa as loadPersistedAccountToken,id as loadPersistedFilters,Jt as loadQuarantines,ol as loadVipLaddersFromControlPlane,ua as loadVipPolicy,lo as mapResourceStateToDataAge,Hd as mergeApiKeysWithUsage,ss as mergeModelsWithQualityBench,Xa as modelsByGroup,to as nextTrendGradientId,Fr as normalizeMcpCatalogPayload,zl as normalizeMcpErrorMessage,Rt as normalizePlatformKey,jr as normalizeTrendPoints,yr as parseMcpToolResponse,tl as parseVipLadderInput,To as persistLocalGroupSecrets,Zr as persistModelRankingSnapshot,Bs as pickFailoverCandidate,Rd as prepareModelsList,Lr as priceOf,Rs as quarantineModel,fa as rateToPercent,wa as readAllLocalGroupKeys,$l as readCachedDailyUsageCurve,ps as readCachedOverviewSnapshot,Ai as readCachedUsageTabBundle,gr as readPrivateSessionFile,di as releaseQuarantine,Gs as renderAppShell,Zs as renderAreaChart,Mn as renderBarList,lt as renderBrandIcon,ei as renderDataAge,Et as renderEmptyState,dd as renderFilterBar,Ws as renderGatewayHealthPill,mt as renderIconAction,Yr as renderIconActionGroup,An as renderKpiTile,eo as renderMetricChip,ud as renderPaginationBar,vd as renderRoutingSubnav,ya as renderSkeleton,Xs as renderSparkline,Js as renderStatusBorder,Al as resetAccountSessionManager,mr as resolveAccountDisplayLabel,gd as resolveAggregateStatus,Fa as resolveBrandFromModelOrPlatform,ka as resolveGroupKey,kn as resolveHostUI,Kd as resolveLocalTimezone,ru as resolveModelApiOverride,Fd as resolveModelCostPerMillionUsd,Ld as resolveModelQualityInfo,Pd as resolveModelRowStatus,nu as resolvePiApiAndBaseUrl,Si as resolvePreviousUsagePeriodRange,xl as resolveQualityProbeEndpoint,Fn as resolveShortGroupLabel,no as resolveUsagePeriodRange,_o as runBatchQualityBench,cr as runModelQualityProbe,gn as runWithConcurrencyLimit,ot as sanitizeDisplayModelName,Sd as sanitizeModelsFilterState,ld as savePersistedFilters,nl as saveVipLadderToControlPlane,yo as saveVipPolicy,js as scanLiveAgentErrors,tn as scoreModelForTier,kr as seedCachedDailyUsageCurve,bo as selectBestModelByTier,mu as selectTopGooseModelsByGroup,Ui as setActiveAccountGroups,zo as setActiveCatalogSnapshot,Zo as setModelAccessMode,Md as setModelsMetricsCacheEntry,$t as shouldUseMcp,rl as sliceDecisionContext,Sr as slugifyGroupSegment,_i as toggleUsageTrendMetric,Qo as toggleVipAgent,cl as unwrapApiEnvelope,Vr as wrapHostContextForChannelMonitor,qr as writeCachedOverviewSnapshot,sn as writePrivateSessionData};
