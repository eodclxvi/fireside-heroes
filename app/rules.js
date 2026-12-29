// Rules engine. No page code here, so it can be tested on its own.
(root=>{
const S=root.SRD,TR=['agility','strength','finesse','instinct','presence','knowledge'];
const by=l=>Object.fromEntries(l.map(x=>[x.n,x]));
const CLS=by(S.classes),ANC=by(S.ancestries),COM=by(S.communities),CARD=by(S.cards),WEP=by(S.weapons),ARM=by(S.armor),STANCE=by(S.stances);
const tier=l=>l>=8?4:l>=5?3:l>=2?2:1,RNG=['Melee','Very Close','Close','Far','Very Far'],DIE=['d6','d8','d10','d12'];
const subOf=(c,s)=>CLS[c]?.subs.find(x=>x.n===s);
// advancement: slots per tier, tiers where it exists, how many of the two picks it costs
const ADV={
 traits:{n:'Raise two traits by 1',s:3,from:2,c:1},hp:{n:'Add a Hit Point slot',s:2,from:2,c:1},stress:{n:'Add a Stress slot',s:2,from:2,c:1},
 exp:{n:'Raise two Experiences by 1',s:1,from:2,c:1},card:{n:'Take an extra domain card',s:1,from:2,c:1},evasion:{n:'Raise Evasion by 1',s:1,from:2,c:1},
 combo:{n:'Raise your Combo Die one step',s:1,from:2,c:1,cls:'Brawler'},
 sub:{n:'Upgrade your subclass',s:1,from:3,c:1},prof:{n:'Raise Proficiency by 1',s:1,from:3,c:2},multi:{n:'Multiclass',s:1,from:3,c:2}};
const TRAIN={
 Intelligent:{s:3,t:'+1 to one companion Experience'},'Light in the Dark':{s:1,t:'Adds a Hope slot for your character'},
 'Creature Comfort':{s:1,t:'Once per rest, a quiet moment together gains you a Hope, or you both clear a Stress'},
 Armored:{s:1,t:'When your companion takes damage, you can mark one of your Armor Slots instead of their Stress'},
 Vicious:{s:3,t:'Raises damage die or range by one step'},Resilient:{s:3,t:'Adds a Stress slot for your companion'},
 Bonded:{s:1,t:'When you mark your last Hit Point, roll a d6 for each unmarked companion Stress slot and mark them. If any show a 6, clear your last Hit Point and return to the scene'},
 Aware:{s:3,t:'+2 to companion Evasion'}};
const blankComp=()=>({name:'',kind:'',attack:'',type:'physical',exps:[{n:'',b:2},{n:'',b:2}],ups:[]});
const uid=()=>'h'+Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const fresh=()=>({v:1,id:uid(),name:'',pronouns:'',level:1,cls:'',sub:'',subTier:1,multi:null,anc:'',anc2:'',ancName:'',com:'',
 traits:{agility:0,strength:0,finesse:0,instinct:0,presence:0,knowledge:0},traitMarks:[],exps:[{n:'',b:2},{n:'',b:2}],purpose:-1,
 add:{hp:0,stress:0,evasion:0,prof:0,combo:0,card:0},adv:{},cards:[],vitality:[],
 gear:{primary:'',secondary:'',stowed:['',''],armor:''},items:['Torch','50 feet of rope','Basic supplies'],gold:{handfuls:1,bags:0,chests:0},
 notes:{},stances:[],companion:null,story:{look:'',bg:['','',''],cn:['','',''],notes:''},scene:'forest',bonus:{evasion:0,armor:0,major:0,severe:0,hp:0,stress:0},
 marks:{hp:0,stress:0,armor:0,hope:2,cstress:0,focus:0,favor:3},history:[],done:false});
const defTraits=sc=>{const o=Object.fromEntries(TR.map(t=>[t,0])),first=sc||'agility',rest=['agility','finesse','instinct','presence','strength','knowledge'].filter(t=>t!==first);
 o[first]=2;o[rest[0]]=1;o[rest[1]]=1;o[rest[4]]=-1;return o};
const swapTrait=(ch,t,v)=>{const old=ch.traits[t];if(old===v)return;const o=TR.find(x=>x!==t&&ch.traits[x]===v);if(o)ch.traits[o]=old;ch.traits[t]=v};
const loadout=ch=>ch.cards.filter(c=>!c.v),has=(ch,n)=>loadout(ch).some(c=>c.n===n);
const armorOf=ch=>ARM[ch.gear.armor];
const maxLoad=ch=>/^Attuned/.test(armorOf(ch)?.t||'')?4:5;
const heritage=ch=>{const a=ANC[ch.anc],b=ANC[ch.anc2];return!a?[]:b?[{...a.f[0],s:a.n},{...b.f[1],s:b.n}]:a.f.map(f=>({...f,s:a.n}))};
const subFeats=ch=>{const o=[],lab=['Foundation','Specialization','Mastery'];const s=subOf(ch.cls,ch.sub);
 if(s)for(let i=0;i<ch.subTier;i++)s.f[i].forEach(f=>o.push({...f,s:`${s.n}, ${lab[i].toLowerCase()}`}));
 const m=ch.multi&&subOf(ch.multi.cls,ch.multi.sub);if(m)m.f[0].forEach(f=>o.push({...f,s:`${m.n}, multiclass`}));return o};
const classFeats=ch=>{const c=CLS[ch.cls],o=c?c.f.map(f=>({...f,s:c.n})):[];if(ch.multi&&CLS[ch.multi.cls])CLS[ch.multi.cls].f.forEach(f=>o.push({...f,s:`${ch.multi.cls}, multiclass`}));return o};
const feat=(ch,n)=>[...heritage(ch),...subFeats(ch),...classFeats(ch)].some(f=>f.n===n);
// unconditional bonuses written on gear, such as "Heavy: -1 to Evasion"
const gearMods=t=>{const o={};for(const m of (t||'').matchAll(/(?:^|: |; )([+\u2212-]\d+)(?: bonus)?(?: to)?(?: your)? (Evasion|Armor Score|damage thresholds|Agility|Strength|Finesse|Instinct|Presence|Knowledge)(?=$|[;,.])/g)){const k=m[2].toLowerCase();o[k]=(o[k]||0)+Number(m[1].replace('\u2212','-'))}if(/\u22121 to all character traits and Evasion/.test(t||''))for(const k of[...TR,'evasion'])o[k]=-1;return o};
const calc=ch=>{
 const c=CLS[ch.cls],lv=ch.level,T=tier(lv),A=armorOf(ch),P=WEP[ch.gear.primary],Q=WEP[ch.gear.secondary],why={},add=(k,v,w)=>{if(v){(why[k]??=[]).push([w,v]);return v}return 0};
 const tr={...ch.traits},mods=[];for(const g of[A,P,Q])if(g)mods.push([g.n,gearMods(g.t)]);
 for(const[n,m]of mods)for(const t of TR)if(m[t])tr[t]+=add(t,m[t],n);
 const dom=d=>loadout(ch).filter(x=>CARD[x.n]?.d===d).length;
 if(has(ch,'Bone-Touched')&&dom('Bone')>=4)tr.agility+=add('agility',1,'Bone-Touched');
 const prof=Math.min(6,1+(lv>=2)+(lv>=5)+(lv>=8)+ch.add.prof),scs=[subOf(ch.cls,ch.sub)?.sc,ch.multi&&subOf(ch.multi.cls,ch.multi.sub)?.sc].filter(Boolean),sc=scs.length?scs.reduce((a,b)=>tr[b]>tr[a]?b:a):null;
 let ev=add('evasion',c?.ev||0,ch.cls);ev+=add('evasion',ch.add.evasion,'Level ups');
 if(feat(ch,'Nimble'))ev+=add('evasion',1,'Nimble');if(feat(ch,'Fleeting Shadow'))ev+=add('evasion',1,'Fleeting Shadow');
 if(feat(ch,'I Am the Weapon')&&!P&&!Q)ev+=add('evasion',1,'I Am the Weapon');
 if(has(ch,'Untouchable'))ev+=add('evasion',Math.max(0,Math.ceil(tr.agility/2)),'Untouchable');
 if(feat(ch,'Conjure Shield')&&ch.marks.hope>=2)ev+=add('evasion',prof,'Conjure Shield, with 2 or more Hope');
 for(const[n,m]of mods)ev+=add('evasion',m.evasion,n);ev+=add('evasion',ch.bonus.evasion,'Your adjustment');
 // armor
 let base=null,ar=0;if(A){base=A.b;ar=add('armor',A.s,A.n)}else if(has(ch,'Bare Bones')){base=[[9,19],[11,24],[13,31],[15,38]][T-1];ar=add('armor',3+tr.strength,'Bare Bones')}
 for(const[n,m]of mods)ar+=add('armor',m['armor score'],n);
 if(A&&/^Magnificent/.test(A.t))ar+=add('armor',tr.presence,'Presence');
 if(feat(ch,'Stoneskin'))ar+=add('armor',1,'Stoneskin');if(A&&has(ch,'Armorer'))ar+=add('armor',1,'Armorer');
 if(has(ch,'Valor-Touched')&&dom('Valor')>=4)ar+=add('armor',1,'Valor-Touched');ar+=add('armor',ch.bonus.armor,'Your adjustment');ar=Math.max(0,Math.min(12,ar));
 // thresholds
 const both=(v,w)=>{maj+=add('major',v,w);sev+=add('severe',v,w)};let maj=0,sev=0;
 if(base){maj=add('major',base[0],A?A.n:'Bare Bones');sev=add('severe',base[1],A?A.n:'Bare Bones');both(lv,'Level')}else{maj=add('major',lv,'Level, no armor');sev=add('severe',2*lv,'Level, no armor')}
 for(const[n,m]of mods)both(m['damage thresholds'],n);
 if(A&&/^Enchanted/.test(A.t)&&sc)both(tr[sc],'Spellcast trait');if(A&&/^Splintering/.test(A.t))both(Math.max(0,ar-ch.marks.armor),'Unmarked armor slots');if(A&&/^Attuned/.test(A.t))both(T,'Tier');
 if(A&&/^Reinforced/.test(A.t)&&ar&&ch.marks.armor>=ar)both(2,'Reinforced');
 if(feat(ch,'Stoneskin'))both(1,'Stoneskin');if(feat(ch,'Shell'))both(prof,'Shell');if(A&&has(ch,'Fortified Armor'))both(2,'Fortified Armor');
 for(const[n,v]of[['Unwavering',1],['Unrelenting',2],['Undaunted',3]])if(feat(ch,n))both(v,n);
 if(ch.vitality.includes('thresholds')&&ch.cards.some(x=>x.n==='Vitality'))both(2,'Vitality');if(has(ch,'Eldritch Flesh'))both(ch.marks.stress,'Eldritch Flesh');
 if(feat(ch,'Rugged'))sev+=add('severe',3,'Rugged');if(feat(ch,'Ascendant'))sev+=add('severe',4,'Ascendant');if(has(ch,'Rise Up'))sev+=add('severe',prof,'Rise Up');
 if(has(ch,'Splendor-Touched')&&dom('Splendor')>=4)sev+=add('severe',3,'Splendor-Touched');if(has(ch,'Blade-Touched')&&dom('Blade')>=4)sev+=add('severe',4,'Blade-Touched');
 maj+=add('major',ch.bonus.major,'Your adjustment');sev+=add('severe',ch.bonus.severe,'Your adjustment');
 const vit=k=>+(ch.vitality.includes(k)&&ch.cards.some(x=>x.n==='Vitality'));
 const hp=Math.min(12,(c?.hp||0)+ch.add.hp+feat(ch,'Endurance')+feat(ch,'Battlemage')+vit('hp')+ch.bonus.hp),stress=Math.min(12,6+ch.add.stress+feat(ch,'High Stamina')+feat(ch,'At Ease')+vit('stress')+ch.bonus.stress);
 const ups=ch.companion?.ups||[],n=k=>ups.filter(u=>u.k===k).length;
 const comp=ch.companion&&{ev:10+2*n('Aware'),stress:3+n('Resilient'),die:DIE[Math.min(3,ups.filter(u=>u.k==='Vicious'&&u.x!=='range').length)],range:RNG[Math.min(4,ups.filter(u=>u.k==='Vicious'&&u.x==='range').length)],exps:ch.companion.exps.map((e,i)=>({n:e.n,b:e.b+ups.filter(u=>u.k==='Intelligent'&&+u.x===i).length}))};
 return{tier:T,tr,prof,sc,scs,ev,armor:ar,maj,sev:Math.max(sev,maj),hp,stress,hope:6+n('Light in the Dark'),comp,why,load:maxLoad(ch),
  exps:ch.exps.map((e,i)=>({n:e.n,b:e.b+(feat(ch,'Purposeful Design')&&ch.purpose===i?1:0)})),focus:feat(ch,'Stance Fighter')?6:0,favor:feat(ch,'Favor')?6:0,
  combo:['d4','d6','d8','d10'][ch.add.combo]}};
// how many of each pick the character should have
const quota=ch=>{const lvM=ch.multi?ch.level-ch.multi.at:0,q={};
 q.cards=2+(ch.level-1)+ch.add.card+['Prepared','Accomplished','Brilliant'].filter(n=>feat(ch,n)).length;
 const own=ch.sub==='Beastbound',m=ch.multi?.sub==='Beastbound';q.train=own?(ch.level-1)+(ch.subTier>=2?1:0)+(ch.subTier>=3?2:0):m?lvM:0;
 q.stances=ch.sub==='Martial Artist'?1+ch.level:ch.multi?.sub==='Martial Artist'?2+lvM:0;
 q.exps=2+(ch.level>=2)+(ch.level>=5)+(ch.level>=8);return q};
const domains=ch=>{const o=(CLS[ch.cls]?.dom||[]).map(d=>({d,max:ch.level}));if(ch.multi)o.push({d:ch.multi.dom,max:Math.ceil(ch.level/2)});return o};
const cardOk=(ch,n)=>{const c=CARD[n];return!!c&&domains(ch).some(x=>x.d===c.d&&c.l<=x.max)};
const canUse=(ch,w)=>!w||w.ti<=tier(ch.level)&&(w.ty!=='mag'||!!calc(ch).sc);
const hands=ch=>(WEP[ch.gear.primary]?.h||0)+(WEP[ch.gear.secondary]?.h||0);
const noBurden=ch=>feat(ch,'Combat Training');
const slotsUsed=(ch,k,t)=>ch.adv[`${k}${t}`]||0;
const slots=(ch,k,t)=>{const a=ADV[k];if(t<a.from||a.cls&&a.cls!==ch.cls&&a.cls!==ch.multi?.cls)return 0;
 if(k==='sub'){if(ch.subTier>=3||slotsUsed(ch,'multi',t))return 0}
 if(k==='multi'){if(ch.multi||slotsUsed(ch,'sub',t))return 0}
 if(k==='prof'&&calc(ch).prof>=6)return 0;return Math.max(0,a.s-slotsUsed(ch,k,t))};
// draft: {adv:[{k,t}],traits:[],exps:[],exp:'',cexp:'',multi:{cls,dom,sub}}
const levelErrors=(ch,L)=>{const e=[],nl=ch.level+1,T=tier(nl),up=[2,5,8].includes(nl),n=k=>L.adv.filter(a=>a.k===k).length,cost=L.adv.reduce((s,a)=>s+ADV[a.k].c,0);
 if(nl>10)return['Level 10 is the highest level'];
 if(up&&!L.exp?.trim())e.push('Name your new Experience');if(up&&ch.companion&&!L.cexp?.trim())e.push(`Name ${ch.companion.name||'your companion'}’s new Experience`);
 if(cost!==2)e.push(cost<2?`Choose ${2-cost} more advancement${cost?'':'s'}`:'That is more than two advancements');
 const cnt={};for(const a of L.adv){const k=a.k+a.t;cnt[k]=(cnt[k]||0)+1;if(a.t>T||cnt[k]>slots({...ch,level:nl},a.k,a.t))e.push(`No slots left for “${ADV[a.k].n}” in tier ${a.t}`)}
 if(L.adv.some(a=>a.k==='sub'&&L.adv.some(b=>b.k==='multi'&&b.t===a.t)))e.push('Pick either the subclass upgrade or multiclass');
 const marks=nl===5||nl===8?[]:ch.traitMarks,tp=L.traits||[];
 if(tp.length!==2*n('traits')||new Set(tp).size!==tp.length||tp.some(t=>marks.includes(t)||!TR.includes(t)))e.push(`Choose ${2*n('traits')} different unmarked traits`);
 const xp=L.exps||[];if(xp.length!==2*n('exp')||xp.some((x,i)=>i%2&&x===xp[i-1]))e.push(`Choose two different Experiences for each raise`);
 if(n('multi')&&!(L.multi&&CLS[L.multi.cls]&&L.multi.cls!==ch.cls&&CLS[L.multi.cls].dom.includes(L.multi.dom)&&subOf(L.multi.cls,L.multi.sub)))e.push('Choose the new class, domain and subclass');
 return e};
const levelUp=(ch,L)=>{if(levelErrors(ch,L).length)throw Error('Level up is not complete');
 const n=structuredClone(ch);n.history=[...ch.history,JSON.stringify({...ch,history:[]})];n.level++;const nl=n.level,add=k=>{n.add[k]++};
 if(nl===5||nl===8)n.traitMarks=[];
 if([2,5,8].includes(nl)){n.exps.push({n:L.exp.trim(),b:2});if(n.companion)n.companion.exps.push({n:L.cexp.trim(),b:2})}
 for(const a of L.adv){n.adv[a.k+a.t]=(n.adv[a.k+a.t]||0)+1;if(['hp','stress','evasion','prof','combo','card'].includes(a.k))add(a.k);if(a.k==='sub')n.subTier++;
  if(a.k==='multi'){n.multi={...L.multi,at:nl};if(L.multi.sub==='Beastbound'&&!n.companion){n.companion=blankComp();while(n.companion.exps.length<n.exps.length)n.companion.exps.push({n:'',b:2})}}}
 for(const t of L.traits||[]){n.traits[t]++;n.traitMarks.push(t)}
 for(const i of L.exps||[])n.exps[i].b++;return n};
const undoLevel=ch=>{const h=ch.history;if(!h.length)return ch;const p=clean(JSON.parse(h[h.length-1]));p.history=h.slice(0,-1);p.id=ch.id;p.name=ch.name;p.marks={...ch.marks};return p};
const missing=ch=>{const m=[],q=quota(ch),blank=a=>a.some(e=>!e.n.trim());
 if(!ch.name.trim())m.push(['Name','class']);if(!ch.cls)m.push(['Class','class']);else if(!ch.sub)m.push(['Subclass','class']);
 if(!ch.anc)m.push(['Ancestry','heritage']);if(!ch.com)m.push(['Community','heritage']);
 if(!ch.gear.primary&&!feat(ch,'I Am the Weapon'))m.push(['A primary weapon','gear']);if(!ch.gear.armor&&!has(ch,'Bare Bones'))m.push(['Armor','gear']);
 if(blank(ch.exps))m.push(['Experiences','experiences']);if(feat(ch,'Purposeful Design')&&!(ch.purpose>=0))m.push(['Your Purposeful Design Experience','experiences']);
 if(ch.companion&&(!ch.companion.name||!ch.companion.kind||blank(ch.companion.exps)))m.push(['Companion details','experiences']);
 if(ch.stances.length<q.stances)m.push([`${q.stances-ch.stances.length} martial stance${q.stances-ch.stances.length>1?'s':''}`,'experiences']);
 if((ch.companion?.ups.length||0)<q.train)m.push([`${q.train-ch.companion.ups.length} companion training pick${q.train-ch.companion.ups.length>1?'s':''}`,'experiences']);
 if(ch.cards.length<q.cards)m.push([`${q.cards-ch.cards.length} domain card${q.cards-ch.cards.length>1?'s':''}`,'cards']);
 if(ch.cards.some(c=>c.n==='Vitality')&&ch.vitality.length<2)m.push(['Two Vitality benefits','cards']);return m};
const warnings=ch=>{const w=[],q=quota(ch),d=calc(ch),P=WEP[ch.gear.primary],Q=WEP[ch.gear.secondary];
 if(hands(ch)>2&&!noBurden(ch))w.push(`${P.n} and ${Q.n} need ${hands(ch)} hands. You have two.`);
 for(const g of[P,Q,...ch.gear.stowed.map(n=>WEP[n])])if(g?.ty==='mag'&&!d.sc)w.push(`${g.n} deals magic damage, which needs a Spellcast trait.`);
 for(const g of[P,Q,armorOf(ch),...ch.gear.stowed.map(n=>WEP[n])])if(g&&g.ti>d.tier)w.push(`${g.n} is tier ${g.ti}. You can equip up to tier ${d.tier}.`);
 if(ch.level===1&&ch.gear.stowed.some(Boolean))w.push('A stowed weapon at level 1 is extra starting gear, so ask your GM.');
 if(ch.cards.length>q.cards)w.push(`You have ${ch.cards.length} domain cards. Level ${ch.level} normally has ${q.cards}.`);
 if(loadout(ch).length>d.load)w.push(`Your loadout holds ${d.load} cards. Move ${loadout(ch).length-d.load} to the vault.`);
 for(const c of ch.cards)if(!cardOk(ch,c.n))w.push(`${c.n} is not available to this character.`);return w};
// rebuild an imported character from known fields only
const clean=r=>{if(!r||typeof r!=='object'||r.v!==1||!(typeof r.cls==='string'&&Object.hasOwn(CLS,r.cls))&&r.cls!=='')throw Error('This is not a character from this app.');
 const f=fresh(),str=(x,m=200)=>typeof x==='string'?x.slice(0,m):'',int=(x,a,b,d=0)=>Number.isFinite(+x)&&x!==null?Math.max(a,Math.min(b,Math.trunc(+x))):d,arr=x=>Array.isArray(x)?x:[],pick=(x,m)=>typeof x==='string'&&Object.hasOwn(m,x)?x:'';
 const ex=a=>arr(a).slice(0,8).map(e=>({n:str(e?.n,80),b:int(e?.b,0,12,2)}));
 const o={...f,id:/^[\w-]{3,40}$/.test(r.id)?r.id:f.id,name:str(r.name,60),pronouns:str(r.pronouns,40),level:int(r.level,1,10,1),cls:r.cls,sub:subOf(r.cls,r.sub)?r.sub:'',subTier:int(r.subTier,1,3,1),
 anc:pick(r.anc,ANC),anc2:pick(r.anc2,ANC),ancName:str(r.ancName,40),com:pick(r.com,COM),scene:str(r.scene,20)||'forest',purpose:int(r.purpose,-1,7,-1),done:!!r.done};
 for(const t of TR)o.traits[t]=int(r.traits?.[t],-5,10);o.traitMarks=arr(r.traitMarks).filter(t=>TR.includes(t));
 o.exps=ex(r.exps);while(o.exps.length<2)o.exps.push({n:'',b:2});
 for(const k in o.add)o.add[k]=int(r.add?.[k],0,k==='combo'?3:12);for(const k in ADV)for(const t of[2,3,4]){const v=int(r.adv?.[k+t],0,3);if(v)o.adv[k+t]=v}
 if(r.multi&&Object.hasOwn(CLS,String(r.multi.cls))&&subOf(r.multi.cls,r.multi.sub)&&CLS[r.multi.cls].dom.includes(r.multi.dom))o.multi={cls:r.multi.cls,sub:r.multi.sub,dom:r.multi.dom,at:int(r.multi.at,5,10,5)};
 const seen=new Set;o.cards=arr(r.cards).filter(c=>c&&pick(c.n,CARD)&&!seen.has(c.n)&&seen.add(c.n)).map(c=>({n:c.n,v:!!c.v}));o.vitality=arr(r.vitality).filter(x=>['stress','hp','thresholds'].includes(x)).slice(0,2);
 const g=r.gear||{};o.gear={primary:pick(g.primary,WEP),secondary:pick(g.secondary,WEP),stowed:[0,1].map(i=>pick(arr(g.stowed)[i],WEP)),armor:pick(g.armor,ARM)};
 o.items=arr(r.items).map(x=>str(x,120)).filter(Boolean).slice(0,60);for(const k in o.gold)o.gold[k]=int(r.gold?.[k],0,k==='chests'?1:10);
 for(const k of Object.keys(r.notes||{}).slice(0,20))if(Object.hasOwn(CHOICES,k))o.notes[k]=str(r.notes[k],200);
 o.stances=arr(r.stances).filter(x=>pick(x,STANCE));
 if(r.companion){const c=r.companion;o.companion={name:str(c.name,40),kind:str(c.kind,80),attack:str(c.attack,40),type:c.type==='magic'?'magic':'physical',exps:ex(c.exps),ups:arr(c.ups).filter(u=>u&&Object.hasOwn(TRAIN,u.k)).slice(0,20).map(u=>({k:u.k,x:str(String(u.x??''),10)}))}}
 o.story={look:str(r.story?.look,2000),bg:[0,1,2].map(i=>str(r.story?.bg?.[i],1500)),cn:[0,1,2].map(i=>str(r.story?.cn?.[i],1500)),notes:str(r.story?.notes,8000)};
 for(const k in o.bonus)o.bonus[k]=int(r.bonus?.[k],-20,20);for(const k in o.marks)o.marks[k]=int(r.marks?.[k],0,20,f.marks[k]);
 o.history=arr(r.history).filter(h=>typeof h==='string').slice(-9);return o};
// features that ask the player to write something down
const CHOICES={'Elemental Breath':'Your breath’s element','Elementalist':'Your element: air, earth, fire, lightning or water','Dedicated':'Three sayings or values you were raised with','Patron’s Pact':'Your patron’s name and sphere of influence','Strange Patterns':'Your number, 1 to 12','I Am the Weapon':'Trait for Brawler’s Strike','Purposeful Design':'Who made you, and why'};
root.R={S,TR,CLS,ANC,COM,CARD,WEP,ARM,STANCE,ADV,TRAIN,CHOICES,RNG,tier,subOf,fresh,blankComp,uid,defTraits,swapTrait,loadout,maxLoad,heritage,subFeats,classFeats,feat,gearMods,calc,quota,domains,cardOk,hands,noBurden,slots,slotsUsed,levelErrors,levelUp,undoLevel,missing,warnings,clean};
})(typeof window==='undefined'?globalThis:window);
