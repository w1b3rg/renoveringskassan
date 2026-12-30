'use strict'
const $ = id => document.getElementById(id)
const paths = {
  sort:'M7 20V4L3 8M7 4L11 8M17 4V20L13 16M17 20L21 16',
  asc:'M12 20V4M6 10L12 4L18 10', desc:'M12 4V20M6 14L12 20L18 14',
  bank:'M2 9L12 3L22 9ZM5 12V18M12 12V18M19 12V18M3 21H21',
  move:'M3 8H21L16 3M21 16H3L8 21',
  home:'M3 10L12 3L21 10V21H15V14H9V21H3Z', download:'M12 3V15M7 10L12 15L17 10M4 15V20H20V15',
  upload:'M12 15V3M7 8L12 3L17 8M4 15V20H20V15', share:'M12 14V2M7 7L12 2L17 7M7 10H4V22H20V10H17',
  wallet:'M21 8H3V20H21ZM3 8V5L17 3V8M21 12H16V16H21', plus:'M4 12H20M12 4V20',
  search:'M17 10A7 7 0 1 1 3 10A7 7 0 1 1 17 10M15 15L21 21', edit:'M4 20L5 15L17 3L21 7L9 19ZM14 6L18 10',
  out:'M6 18L18 6M7 6H18V17', in:'M18 6L6 18M6 7V18H17', close:'M6 6L18 18M18 6L6 18',
  check:'M21 12A9 9 0 1 1 17 4M8 11L12 15L21 5', lock:'M5 10H19V21H5ZM8 10V7A4 4 0 0 1 16 7V10M12 15V17',
  book:'M4 4H20V21H4ZM8 4V21M11 9H17M11 13H15', left:'M15 6L9 12L15 18',right:'M9 6L15 12L9 18',
  calendar:'M3 5H21V21H3ZM7 3V7M17 3V7M3 10H21M8 15H10',
  trend:'M3 3V21H21M6 15L11 10L15 13L21 5', chart:'M5 20V12M12 20V4M19 20V8',
  pie:'M10 3A9 9 0 1 0 21 14H10ZM14 2V10H22A9 9 0 0 0 14 2Z'
}
const icon = k => '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+paths[k]+'"/></svg>'
document.querySelectorAll('[data-icon]').forEach(e => e.innerHTML=icon(e.dataset.icon))
document.querySelectorAll('[data-close]').forEach(b=>b.onclick=()=>b.closest('dialog').close())
function el(tag, text, cls){
  const node=document.createElement(tag)
  if(text!=null) node.textContent=text
  if(cls) node.className=cls
  return node
}
const key='renovering-1798316302029'
const money=n=>(n/100).toLocaleString('sv-SE',{minimumFractionDigits:n%100?2:0})+' kr'
function compact(n){
  if(n>=100000000)return (n/100000000).toLocaleString('sv-SE',{maximumFractionDigits:1})+' mn'
  return (n/100).toLocaleString('sv-SE',{maximumFractionDigits:n>=1000000?0:2})
}
const today=()=>new Date().toLocaleDateString('sv-SE')
const periodOf=d=>d?d.slice(0,7):'unknown'
const periodName=m=>m==='unknown'?'Utan datum':new Date(m+'-01T12:00:00Z').toLocaleDateString('sv-SE',{month:'long',year:'numeric'})
function centsOf(raw){
  const v=String(raw).replace(/\s/g,'').replace(',','.').replace('−','-')
  return /^-?\d{1,10}(\.\d{1,2})?$/.test(v)?Math.round(Number(v)*100):NaN
}
function validDate(d){
  return typeof d==='string' && (!d || (/^\d{4}-\d\d-\d\d$/.test(d) && !isNaN(Date.parse(d)) && new Date(d).toISOString().slice(0,10)===d))
}
// Rows start with the original three fields: signed öre, description and ISO date.
// Empty categories use a suggestion. The final flag marks an estimated date.
const categories=[
  ['Färg & ytskikt',/färg|tapet|målar|pensel|lack|spackel/i,'#247d64'],
  ['Byggmaterial',/bygg|bauhaus|bräd|virke|isolering|dörr|fönster|gips|kakel|betong/i,'#e49758'],
  ['Verktyg',/verktyg|borr|slip|såg|maskin|dammsug|skruvdrag|jula|biltema/i,'#7292cb'],
  ['El & VVS',/\bel\b|elektr|energi|pump|rör|vvs|värme|vatten/i,'#a988bd'],
  ['Mark & trädgård',/gräv|grus|jord|trädgård|plattor|dräner/i,'#95b858'],
  ['Hantverkare',/snick|hantverk|arbete|montering/i,'#41899d'],
  ['Fordon',/däck|service|bensin|diesel|bilrep/i,'#d46a62'],
  ['Inredning',/möbel|inred|soffa|gardin|ikea/i,'#be9a48'],
  ['Övrigt',/.*/,'#899990']
]
function suggest(t){return categories.find(([,pattern])=>pattern.test(t))[0]}
function groupOf([a,t,,c]){return a>0?'Insättning':c||suggest(t)}
function colorOf(name){
  const preset=categories.find(([label])=>label===name)
  if(preset)return preset[2]
  let hash=0
  for(const letter of name)hash=(hash*31+letter.charCodeAt(0))%360
  return 'hsl('+hash+' 40% 49%)'
}
function options(control,entries,value=''){
  control.replaceChildren(...entries.map(([v,label])=>new Option(label,v)))
  control.value=entries.some(([v])=>v===value)?value:''
}

// Each allocation is an array of signed öre in account order. A missing array
// denotes a legacy row awaiting assignment. An internal move nets to zero.
let accounts=['Konto 1','Konto 2','Konto 3']
let selectedAccount=-1, accountBalances=[], visibleRows=[]
const accountOptions=()=>accounts.map((name,i)=>[String(i),name])
const fieldAmount=value=>(Math.abs(value)/100).toFixed(2).replace('.',',').replace(/,00$/,'')
const sum=values=>values.reduce((n,value)=>n+value,0)
const pendingRows=()=>data.filter(r=>!r[5])
const missingDates=()=>data.filter(r=>!r[2]).length
const moveAmount=parts=>parts.find(v=>v>0)
const allocationNames=parts=>accounts.filter((_,i)=>parts[i])
function validNames(names){
  return Array.isArray(names)&&names.length>=3&&names.length<=16378&&
    names.every(n=>typeof n==='string'&&n.trim()===n&&n.length>0&&n.length<=36)&&
    new Set(names.map(n=>n.toLowerCase())).size===names.length
}
function validAllocation(amount,parts,names){
  if(!parts)return amount!==0
  if(!Array.isArray(parts)||parts.length!==names.length||!parts.every(Number.isSafeInteger)||sum(parts)!==amount)return false
  if(!amount)return parts.filter(Boolean).length===2
  return parts.every(v=>!v||Math.sign(v)===Math.sign(amount))
}
function accountLabel(parts,move){
  if(!parts)return 'Ej fördelat'
  if(move)return accounts[parts.findIndex(v=>v<0)]+' → '+accounts[parts.findIndex(v=>v>0)]
  return allocationNames(parts).join(' + ')
}
function renderAccounts(){
  const cards=$('accountCards')
  cards.replaceChildren()
  accountBalances=accounts.map((name,i)=>data.reduce((n,r)=>n+(r[5]?.[i]||0),0))
  const colors=[['#177355','#def2e5'],['#355d9d','#e4ecfc'],['#995716','#ffecd3'],['#744e8f','#f3e8fa']]
  accounts.forEach((name,i)=>{
    const card=el('button',null,'accountCard')
    const [accent,pale]=colors[i%colors.length]
    card.style.setProperty('--accent',accent)
    card.style.setProperty('--pale',pale)
    const title=el('span',null,'cardTitle'),symbol=el('span',null,'cardIcon')
    symbol.innerHTML=icon('bank')
    title.append(symbol,el('span',name,'cardName'))
    title.insertAdjacentHTML('beforeend',icon('right'))
    const n=accountBalances[i]
    card.append(title,el('strong',money(n),n<0?'negative':''))
    card.setAttribute('aria-pressed',String(selectedAccount===i))
    card.title='Visa grafer och transaktioner för '+name
    card.onclick=()=>selectAccount(selectedAccount===i?-1:i)
    cards.append(card)
  })
  const pending=pendingRows()
  $('pending').hidden=!pending.length
  $('pendingBalance').textContent='Ej fördelat · '+money(sum(pending.map(r=>r[0])))
  $('pendingText').textContent=pending.length+(pending.length===1?' rad ingår':' rader ingår')+' bara i totalsaldot. Välj konto för att få rätt kontosaldon.'
  $('scope').hidden=selectedAccount<0
  $('scopeText').textContent=selectedAccount<0?'':'Grafer och rader för '+accounts[selectedAccount]
}
function selectAccount(i){
  selectedAccount=i
  page=0
  clearFilters()
  render()
}
$('showAll').onclick=()=>selectAccount(-1)

function newName(name,index){
  const line=el('div',null,'accountName'),input=el('input')
  input.value=name
  input.maxLength=36
  input.required=true
  input.dataset.index=index
  input.setAttribute('aria-label','Kontonamn '+($('accountNames').children.length+1))
  const remove=el('button',null,'plain')
  remove.type='button'
  remove.innerHTML=icon('close')
  remove.setAttribute('aria-label','Ta bort '+name)
  remove.disabled=index>=0&&data.some(row=>row[5]?.[index])
  remove.onclick=()=>{
    if($('accountNames').children.length<=3)return alert('Behåll minst tre konton.')
    line.remove()
  }
  line.append(input,remove)
  $('accountNames').append(line)
  return input
}
$('manage').onclick=()=>{
  $('accountNames').replaceChildren()
  accounts.forEach(newName)
  $('accountDialog').showModal()
}
$('more').onclick=()=>{
  const existing=Array.from($('accountNames').querySelectorAll('input'),input=>input.value)
  let number=existing.length+1
  while(existing.includes('Konto '+number))number++
  const input=newName('Konto '+number,-1)
  input.focus()
  input.select()
}
$('accountForm').onsubmit=e=>{
  e.preventDefault()
  const fields=Array.from($('accountNames').querySelectorAll('input'))
  const names=fields.map(input=>input.value.trim())
  if(!validNames(names))return alert('Välj unika kontonamn med 1–36 tecken.')
  const next=data.map(row=>row[5]?[...row.slice(0,5),fields.map(f=>row[5][f.dataset.index]||0)]:row)
  save(next,'Konton sparade',{names,scope:fields.findIndex(f=>selectedAccount>=0&&Number(f.dataset.index)===selectedAccount)})
}

$('allocate').onclick=()=>{
  const pending=pendingRows()
  $('pendingRows').replaceChildren()
  data.forEach((row,i)=>{
    if(row[5])return
    const [a,t,d]=row
    const b=el('button'),text=el('span',t)
    text.append(el('small',d||'Utan datum'))
    b.append(text,el('b',money(a)))
    b.onclick=()=>{
      $('allocationDialog').close()
      openForm(i,{split:a>0})
    }
    $('pendingRows').append(b)
  })
  const choices=[]
  for(const [v,label] of [['-1','Alla ofördelade uttag'],['1','Alla ofördelade insättningar']]){
    const count=pending.filter(r=>Math.sign(r[0])===Number(v)).length
    if(count)choices.push([v,label+' ('+count+')'])
  }
  if(choices.length>1)choices.push(['0','Alla ofördelade rader ('+pending.length+')'])
  options($('batchType'),choices,choices[0][0])
  options($('batchAccount'),[['','Välj konto'],...accountOptions()])
  $('allocationDialog').showModal()
}
$('assignForm').onsubmit=e=>{
  e.preventDefault()
  const target=Number($('batchAccount').value),sign=Number($('batchType').value)
  let count=0
  const next=data.map(row=>{
    if(row[5]||(sign&&sign!==Math.sign(row[0])))return row
    count++
    return [...row.slice(0,3),row[3]||'',!!row[4],accounts.map((_,i)=>i===target?row[0]:0)]
  })
  if(confirm('Tilldela '+count+(count===1?' rad':' rader')+' till '+accounts[target]+'?'))
    save(next,'Rader tilldelade')
}

function prepareAccounts(row,preset){
  const parts=row?.[5],split=preset.split||(row?.[0]!==0&&parts?.filter(Boolean).length>1)
  const source=parts?parts.findIndex(v=>row[0]===0?v<0:v!==0):preset.account??selectedAccount
  const destination=row?.[0]===0?parts.findIndex(v=>v>0):-1
  const choices=[['','Välj konto'],...accountOptions(),['split','Dela mellan konton']]
  if(row&&!parts)choices.push(['pending','Ej fördelat'])
  const initial=split?'split':source>=0?String(source):row?'pending':''
  options($('account'),choices,initial)
  options($('target'),[['','Välj mottagarkonto'],...accountOptions()],String(destination))
  $('shares').replaceChildren()
  accounts.forEach((name,i)=>{
    const label=el('label',name,'splitLine'),input=el('input')
    input.inputMode='decimal'
    input.placeholder='0,00'
    input.maxLength=20
    input.value=parts?.[i]?fieldAmount(parts[i]):''
    label.append(input)
    $('shares').append(label)
  })
}
function shares(){
  return Array.from($('shares').querySelectorAll('input'),input=>input.value.trim()?centsOf(input.value):0)
}
$('even').onclick=()=>{
  const amount=centsOf($('amount').value)
  if(!(amount>0))return alert('Ange först ett belopp att fördela.')
  $('shares').querySelectorAll('input').forEach((input,i)=>{
    input.value=fieldAmount(Math.floor(amount/accounts.length)+(i<amount%accounts.length?1:0))
  })
  preview()
}
function partsFor(amount,kind){
  const chosen=$('account').value
  if(chosen==='pending'&&kind!==0)return null
  if(chosen==='split'&&kind!==0){
    const values=shares()
    if(values.some(v=>!Number.isFinite(v)||v<0))throw Error('Ange positiva belopp med högst två decimaler.')
    const delta=amount-sum(values)
    if(delta!==0)throw Error(delta>0?'Kvar att fördela · '+money(delta):'För mycket fördelat · '+money(-delta))
    return values.map(v=>kind*v)
  }
  if(!chosen||!accounts[chosen])throw Error('Välj konto.')
  const target=$('target').value
  if(!kind&&(!target||chosen===target))throw Error('Välj två olika konton.')
  return accounts.map((_,i)=>{
    if(i===Number(chosen))return amount*(kind||-1)
    return !kind&&i===Number(target)?amount:0
  })
}

let data=[], snapshot=null, editing, previousData=null
let balance=0, balances=[], months=new Map(), page=0, selectedPoint=0
function load(){
  try{
    snapshot=localStorage.getItem(key)
    const stored=JSON.parse(snapshot??'[]')
    const legacy=Array.isArray(stored)
    if(!legacy&&(stored.version!==2||!validNames(stored.accounts)))throw Error()
    const saved=legacy?stored:stored.rows
    const names=legacy?accounts:stored.accounts
    if(!Array.isArray(saved)||!saved.every(r=>Array.isArray(r)&&Number.isSafeInteger(r[0])&&typeof r[1]==='string'&&validDate(r[2])&&
       (r[3]==null||typeof r[3]==='string')&&validAllocation(r[0],r[5],names)))throw Error()
    accounts=names
    data=saved
  }catch{
    $('storageWarning').hidden=false
    $('storageWarning').textContent='Kunde inte läsa sparade rader. Lagring är avstängd för att skydda dina uppgifter. Kontrollera webbläsaren och ladda om sidan.'
  }
}
function save(next,message,{names=accounts,scope=selectedAccount,undoable=true}={}){
  if(!$('storageWarning').hidden)return alert($('storageWarning').textContent)
  if(!validNames(names)||next.some(row=>!validAllocation(row[0],row[5],names)))return alert('Ogiltig kontofördelning. Inget har sparats.')
  let inc=0,out=0
  for(const [a,,,,,parts] of next){
    if(!a){inc+=moveAmount(parts);out+=moveAmount(parts)}
    if(a>0)inc+=a
    else out-=a
  }
  if(!Number.isSafeInteger(inc)||!Number.isSafeInteger(out))return alert('För stora belopp för att summera med öresprecision.')
  const json=JSON.stringify({version:2,accounts:names,rows:next})
  try{
    if(localStorage.getItem(key)!==snapshot)return alert('Raderna har ändrats i en annan flik. Ladda om sidan innan du fortsätter.')
    localStorage.setItem(key,json)
  }catch{return alert('Kunde inte spara i webbläsaren. Ändringen genomfördes inte.')}
  previousData=undoable?{data,accounts,selectedAccount}:null
  accounts=names
  selectedAccount=scope
  snapshot=json
  data=next
  document.querySelectorAll('dialog[open]').forEach(dialog=>dialog.close())
  $('notice').hidden=!undoable
  $('message').textContent=message
  page=0
  clearFilters()
  render()
}
$('undo').onclick=()=>{if(previousData)save(previousData.data,'',{names:previousData.accounts,scope:previousData.selectedAccount,undoable:false})}
$('dismiss').onclick=()=>{previousData=null;$('notice').hidden=true}

function render(){
  let incoming=0, outgoing=0
  balance=0
  months=new Map()
  renderAccounts()
  visibleRows=[]
  data.forEach((row,index)=>{
    const a=selectedAccount<0?row[0]:row[5]?.[selectedAccount]
    if(selectedAccount>=0&&!a)return
    visibleRows.push({index,row:[a,...row.slice(1)],move:row[0]===0})
  })
  for(const [a] of data){
    balance+=a
    if(a>0)incoming+=a
    else outgoing-=a
  }
  let running=0
  balances=visibleRows.map(({row:[a,,d,,estimated],move})=>{
    running+=a
    const m=periodOf(d)
    if(!months.has(m))months.set(m,{inc:0,out:0,count:0,estimated:0})
    const stats=months.get(m)
    stats.count++
    if(estimated)stats.estimated++
    if(!move){
      if(a>0)stats.inc+=a
      else stats.out-=a
    }
    return running
  })
  selectedPoint=balances.length-1
  $('total').textContent=money(balance).slice(0,-2)
  $('total').append(el('small','kr'))
  $('bar').style.width=(incoming?Math.max(0,balance/incoming*100):0)+'%'
  $('remaining').hidden=!incoming||balance<0
  $('remaining').textContent=incoming?(balance/incoming).toLocaleString('sv-SE',{style:'percent',maximumFractionDigits:1})+' kvar':''
  $('incoming').textContent=money(incoming)
  $('outgoing').textContent=money(outgoing)
  const periods=[['','Alla månader'],...Array.from(months.keys()).sort().reverse().map(m=>[m,periodName(m)])]
  for(const id of ['month','categoryMonth'])options($(id),periods)
  const groups=[...new Set(visibleRows.filter(entry=>!entry.move&&entry.row[0]<0).map(entry=>groupOf(entry.row)))].sort((a,b)=>a.localeCompare(b,'sv'))
  options($('categoryFilter'),[['','Alla kategorier'],...groups.map(g=>[g,g])])
  const missing=missingDates()
  $('missing').hidden=!missing
  $('missingText').textContent=missing+(missing===1?' rad saknar datum.':' rader saknar datum.')
  showCharts()
  renderRows()
}
const sortOrder=$('sortOrder')
const sortKey=key+'-sort'
const byDescription=new Intl.Collator('sv-SE',{numeric:true,sensitivity:'base'})
function sortValue({row,move},field,direction){
  if(field==='type')return move?2:Number((row[0]<0)!==(direction==='out'))
  if(field==='amount')return move&&selectedAccount<0?moveAmount(row[5]):Math.abs(row[0])
  if(field==='date')return row[2]
  if(field==='description')return row[1]
}
function listOrder(){
  // Keep the original positions for running balances, charts and editing.
  const [field,direction]=sortOrder.value.split('-')
  const order=visibleRows.map((_,i)=>i).reverse()
  if(field==='registered')return order
  const values=visibleRows.map(entry=>sortValue(entry,field,direction))
  const sign=direction==='desc'?-1:1
  return order.sort((i,j)=>{
    const a=values[i],b=values[j]
    if(field==='date'&&(!a||!b))return Number(!a)-Number(!b)
    if(field==='description')return sign*byDescription.compare(a,b)
    return sign*(a<b?-1:a>b?1:0)
  })
}
const sortButtons=document.querySelectorAll('button[data-sort]')
function updateSortHeaders(){
  const [field,direction]=sortOrder.value.split('-')
  for(const button of sortButtons){
    const active=field===button.dataset.sort
    const header=button.closest('th')
    if(active)header.setAttribute('aria-sort',direction==='asc'?'ascending':'descending')
    else header.removeAttribute('aria-sort')
    button.querySelector('span').innerHTML=icon(active?direction:'sort')
  }
}
function changeSort(value){
  sortOrder.value=value
  try{localStorage.setItem(sortKey,value)}catch{/* Sorting also works without storage. */}
  updateSortHeaders()
  renderRows()
}
sortOrder.onchange=()=>changeSort(sortOrder.value)
for(const button of sortButtons){
  button.onclick=()=>{
    const field=button.dataset.sort
    const first=field==='description'?'asc':'desc'
    const next=sortOrder.value===field+'-'+first?(first==='asc'?'desc':'asc'):first
    changeSort(field+'-'+next)
  }
}
try{
  const saved=localStorage.getItem(sortKey)
  if([...sortOrder.options].some(option=>option.value===saved))sortOrder.value=saved
}catch{/* Use the default order. */}
updateSortHeaders()

function renderRows(){
  const fragment=document.createDocumentFragment()
  const month=$('month').value, filter=$('filter').value, cat=$('categoryFilter').value
  const q=$('query').value.trim().toLowerCase()
  let net=0, estimated=0
  for(const i of listOrder()){
    const {index,row,move}=visibleRows[i]
    const [a,t,d,,approx,parts]=row
    const group=move?'Mellan konton':groupOf(row)
    if((month&&periodOf(d)!==month)||(filter&&filter!==(move?'move':String(Math.sign(a))))||
       (cat&&(move||a>0||group!==cat))||!t.toLowerCase().includes(q))continue
    net+=a
    if(approx)estimated++
    const type=move?'move':a>0?'in':'out'
    const tr=el('tr',null,type)
    const first=tr.insertCell(),wrap=el('div',null,'line'),badge=el('span',null,'badge')
    badge.innerHTML=icon(type)
    const text=el('div')
    const label=el('small',group)
    if(a<0&&!move){
      const dot=el('span',null,'dot')
      dot.style.backgroundColor=colorOf(group)
      label.prepend(dot)
    }
    text.append(el('span',t),label,el('small',accountLabel(parts,move),'assignment'),el('small',(approx?'Ca ':'')+(d||'Utan datum'),'mobile'+(approx?' approx':'')))
    wrap.append(badge,text)
    first.append(wrap)
    const date=tr.insertCell()
    date.textContent=d||'—'
    if(approx)date.append(el('small','Uppskattat','approx'))
    const value=tr.insertCell()
    if(move&&selectedAccount<0){
      value.append(el('b',money(moveAmount(parts))),el('small','Flyttat'))
    }else value.append(el('b',(a>0?'+':'')+money(a)))
    tr.insertCell().textContent=money(balances[i])
    const edit=el('button')
    edit.ariaLabel='Redigera '+t
    edit.innerHTML=icon('edit')
    edit.onclick=()=>openForm(index)
    tr.insertCell().append(edit)
    fragment.append(tr)
  }
  const n=fragment.childElementCount
  $('rows').replaceChildren(fragment)
  $('count').textContent=n
  $('selection').hidden=!(q||month||filter||cat)
  $('selectionText').textContent=n+(n===1?' rad':' rader')+' · Netto '+money(net)+(estimated?' · '+estimated+' med uppskattat datum':'')
  $('empty').hidden=!!n
  const first=!visibleRows.length
  $('emptyTitle').textContent=!first?'Inga träffar':'Börja med ditt saldo'
  $('emptyText').textContent=!first?'Prova ett annat filter eller sökord.':'Registrera din första insättning eller importera din Excel-fil.'
  $('emptyAction').textContent=!first?'Rensa filter':'Ange startsaldo'
  $('emptyAction').onclick=()=>!first?resetList():openForm(data.length,{amount:0,description:'Startsaldo',deposit:true})
}
function clearFilters(){
  for(const id of ['query','filter','categoryFilter','month','categoryMonth'])$(id).value=''
}
function resetList(){clearFilters();renderRows();showCharts()}
$('reset').onclick=resetList
$('query').oninput=renderRows
$('filter').onchange=()=>{
  if($('filter').value!=='-1')$('categoryFilter').value=''
  renderRows();drawRing()
}
$('categoryFilter').onchange=()=>{
  if($('categoryFilter').value)$('filter').value=''
  renderRows();drawRing()
}
function changeMonth(m){
  $('month').value=$('categoryMonth').value=m
  renderRows();drawRing();drawMonths()
}
$('month').onchange=e=>changeMonth(e.target.value)
$('categoryMonth').onchange=e=>changeMonth(e.target.value)
function drill(m,cat=''){
  clearFilters()
  $('categoryFilter').value=cat
  changeMonth(m)
  $('transactions').scrollIntoView({block:'start'})
}

function openForm(index,preset={}){
  editing=index
  const row=data[index]
  const [a,t,d,cat,estimated]=row||[preset.amount||0,preset.description||'',today()]
  $('heading').textContent=row?'Redigera transaktion':'Ny transaktion'
  $('remove').hidden=!row
  const move=row&&a===0
  $('kind').value=move?0:a>0||preset.deposit?1:-1
  $('amount').value=move?fieldAmount(moveAmount(row[5])):a?fieldAmount(a):''
  prepareAccounts(row,preset)
  $('description').value=t
  $('date').value=d
  $('date').required=!row||!!d
  $('estimated').checked=!!estimated
  const all=new Set([...categories.map(([name])=>name),...data.map(r=>r[3]).filter(Boolean)])
  options($('category'),[['','Automatisk'],...Array.from(all,g=>['c:'+g,g]),['new','+ Egen kategori…']],cat?'c:'+cat:'')
  $('custom').value=''
  preview()
  $('modal').showModal()
  if(preset.split)$('shares').querySelector('input').focus()
  else $('amount').focus()
}
function preview(){
  const out=$('kind').value==='-1'
  $('categoryField').hidden=!out
  $('customField').hidden=!out||$('category').value!=='new'
  $('custom').required=!$('customField').hidden
  $('category').options[0].text='Automatisk · '+suggest($('description').value)
  const a=centsOf($('amount').value)
  const kind=Number($('kind').value)
  $('accountLabel').textContent=kind===1?'Till konto':'Från konto'
  for(const opt of $('account').options){
    if(['split','pending'].includes(opt.value))opt.disabled=!kind
  }
  if(!kind&&['split','pending'].includes($('account').value))$('account').value=''
  $('targetField').hidden=kind!==0
  $('target').required=kind===0
  $('splitField').hidden=$('account').value!=='split'
  $('remainder').hidden=true
  $('splitStatus').textContent=''
  $('balancePreview').textContent=''
  if(!(a>0))return
  let parts
  try{
    parts=partsFor(a,kind)
    $('splitStatus').textContent='Hela beloppet är fördelat.'
    $('splitStatus').className=''
  }catch(error){
    const status=$('splitField').hidden?$('balancePreview'):$('splitStatus')
    status.textContent=error.message
    if(status.id==='splitStatus'){
      status.className='negative'
      const values=shares()
      const rest=a-sum(values)
      const inputs=Array.from($('shares').querySelectorAll('input'))
      const blanks=inputs.filter(input=>!input.value.trim())
      if(rest>0&&values.every(v=>v>=0)&&blanks.length===1){
        const index=inputs.indexOf(blanks[0])
        $('remainder').textContent='Lägg resten på '+accounts[index]
        $('remainder').hidden=false
        $('remainder').onclick=()=>{
          inputs[index].value=fieldAmount(rest)
          preview()
        }
      }
    }
    return
  }
  const lines=[]
  accounts.forEach((name,i)=>{
    const before=data[editing]?.[5]?.[i]||0,after=parts?.[i]||0
    if(before||after)lines.push(name+' → '+money(accountBalances[i]-before+after))
  })
  lines.push('Totalt efteråt · '+money(balance-(data[editing]?.[0]||0)+kind*a))
  $('balancePreview').textContent=lines.join('\n')
}
$('kind').onchange=()=>{
  if($('kind').value==='0'&&!$('description').value.trim())$('description').value='Mellan egna konton'
  preview()
}
$('account').onchange=preview
$('entry').oninput=preview
$('date').onchange=()=>{$('estimated').checked=false}
$('entry').onsubmit=e=>{
  e.preventDefault()
  const amount=centsOf($('amount').value)
  const a=amount*Number($('kind').value)
  const t=$('description').value.trim(),d=$('date').value
  if(!(amount>0)||!t||!validDate(d))return alert('Ange ett positivt belopp med högst två decimaler, en beskrivning och ett giltigt datum.')
  let parts
  try{parts=partsFor(amount,Number($('kind').value))}
  catch(error){return alert(error.message)}
  const selection=$('category').value
  const c=a>=0?'':selection==='new'?$('custom').value.trim():selection.slice(2)
  if(a<0&&selection==='new'&&!c)return alert('Ange ett kategorinamn.')
  if(data.some(([v,name,day,,,other],i)=>i!==editing&&v===a&&day===d&&t.toLowerCase()===name.toLowerCase()&&JSON.stringify(parts)===JSON.stringify(other))&&
    !confirm('En annan rad har samma belopp, datum och beskrivning. Vill du spara ändå?'))return
  const next=data.slice()
  next[editing]=[a,t,d,c,!!d&&$('estimated').checked,parts]
  save(next,editing===data.length?'Transaktion tillagd':'Ändringar sparade',{scope:parts?.[selectedAccount]?selectedAccount:-1})
}
$('remove').onclick=()=>{if(confirm('Ta bort transaktionen?'))save(data.filter((_,i)=>i!==editing),'Transaktion borttagen')}
$('add').onclick=$('addRow').onclick=()=>openForm(data.length)

$('reconcile').onclick=()=>{
  options($('checkAccount'),[['-1','Alla konton'],...accountOptions()],String(selectedAccount))
  $('checkAccount').onchange()
  $('compare').showModal()
  $('bank').focus()
}
function checkBalance(){
  const target=Number($('checkAccount').value)
  return target<0?balance:accountBalances[target]
}
$('checkAccount').onchange=()=>{
  const pending=pendingRows().length
  $('reconcileHint').textContent=Number($('checkAccount').value)<0?
    'Jämför med summan av alla dina konton. Även ofördelade rader ingår.':
    pending?'Ofördelade rader ingår inte. Fördela dem innan du justerar saldot.':'Jämför med saldot för det valda kontot hos banken.'
  $('bookBalance').textContent=money(checkBalance())
  $('bank').value=''
  $('comparison').textContent='Ange det aktuella saldot för att se eventuell skillnad.'
  $('adjust').hidden=true
}
$('bank').oninput=()=>{
  const delta=centsOf($('bank').value)-checkBalance()
  const valid=Number.isFinite(delta)
  $('comparison').textContent=!valid?'Ange saldot med högst två decimaler.':!delta?'Saldot stämmer med banken.':
    'Bankens saldo är '+money(Math.abs(delta))+(delta>0?' högre.':' lägre.')+' Kontrollera om någon transaktion saknas innan du sparar.'
  $('adjust').hidden=!delta||Math.abs(delta)>999999999999||(Number($('checkAccount').value)>=0&&pendingRows().length>0)
  $('adjust').textContent=delta>0?'Förbered insättning':'Förbered uttag'
  $('adjust').onclick=()=>{
    $('compare').close()
    openForm(data.length,{amount:delta,description:'Saldojustering',account:Number($('checkAccount').value)})
  }
}
$('fillDates').onclick=()=>{
  const n=missingDates()
  $('startDay').value=data.find(([a,,d])=>a>0&&d)?.[2]||''
  $('endDay').value=today()
  $('spreadHelp').textContent=n+(n===1?' rad får startdatumet.':' rader får uppskattade datum.')+' Graferna för dessa månader visar då en uppskattning.'
  $('spread').showModal()
}
$('schedule').onsubmit=e=>{
  e.preventDefault()
  const start=Date.parse($('startDay').value),end=Date.parse($('endDay').value)
  if(!validDate($('startDay').value)||!validDate($('endDay').value))return alert('Välj giltiga datum.')
  if(start>end)return alert('Slutdatumet måste vara samma dag som eller efter startdatumet.')
  const n=missingDates()
  let i=0
  const days=(end-start)/86400000
  const next=data.map(row=>{
    if(row[2])return row
    const offset=Math.round(days*i++/Math.max(1,n-1))
    const updated=row.slice()
    updated[2]=new Date(start+offset*86400000).toISOString().slice(0,10)
    updated[4]=true
    return updated
  })
  save(next,'Uppskattade datum sparade')
}

// A balance point for each entry, in the same order used for the running balance in Excel.
const mobile=matchMedia('(max-width:800px)')
let view='trend'
function showCharts(){
  if(!mobile.matches&&view==='categories')view='trend'
  for(const button of document.querySelectorAll('[data-view]')){
    const name=button.dataset.view
    button.setAttribute('aria-pressed',String(name===view))
    $(name).hidden=name!==view&&(name!=='categories'||mobile.matches)
  }
  drawLine()
  drawMonths()
  drawRing()
}
document.querySelectorAll('[data-view]').forEach(button=>button.onclick=()=>{
  view=button.dataset.view
  showCharts()
})
mobile.addEventListener('change',showCharts)
function emptyGraphic(container,type,message){
  const empty=el('div',null,'chartEmpty')
  empty.innerHTML=icon(type)
  empty.append(el('span',message))
  container.replaceChildren(empty)
}
const plot=$('plot')
function drawLine(){
  const width=plot.clientWidth,height=plot.clientHeight
  if(!width||$('trend').hidden)return
  $('pointInfo').replaceChildren()
  plot.onpointerdown=plot.onpointermove=plot.onkeydown=null
  for(const attr of ['role','tabindex','aria-valuemin','aria-valuemax','aria-valuenow','aria-valuetext','aria-label'])plot.removeAttribute(attr)
  if(!balances.length){
    emptyGraphic(plot,'trend','Här ser du saldot efter varje transaktion.')
    return
  }
  let low=balances[0],high=low
  balances.forEach(v=>{low=Math.min(low,v);high=Math.max(high,v)})
  const span=high-low||Math.max(Math.abs(high)*0.1,100)
  const step=Math.max(1,10**Math.floor(Math.log10(span/3)))
  if(high===low){high+=Math.ceil(span/2);low-=Math.ceil(span/2)}
  low=Math.floor(low/step)*step
  high=Math.ceil(high/step)*step
  const axis=n=>high-low>=3000&&Math.abs(n)>=100000?(n/100000).toLocaleString('sv-SE',{maximumFractionDigits:2})+' tkr':money(n)
  const ticks=[...new Set(Array.from({length:4},(_,j)=>Math.round(low+(high-low)*j/3)))]
  const left=Math.max(...ticks.map(v=>axis(v).length))*6+9,right=width-9
  const bottom=height-10,top=10
  const x=i=>balances.length===1?(left+right)/2:left+(right-left)*i/(balances.length-1)
  const y=v=>bottom-(v-low)/(high-low)*(bottom-top)
  const points=balances.map((v,i)=>x(i).toFixed(2)+','+y(v).toFixed(2)).join(' ')
  const svg='<svg aria-hidden="true" viewBox="0 0 '+width+' '+height+'">'+
    '<defs><linearGradient id="tint" x1="0" x2="0" y1="0" y2="1"><stop stop-color="#35aa78" stop-opacity=".33"/><stop offset="1" stop-color="#60c785" stop-opacity=".025"/></linearGradient></defs>'+
    ticks.map(v=>'<text x="0" y="'+(y(v)+4)+'">'+axis(v)+'</text><path d="M'+left+' '+y(v)+'H'+right+'" stroke="#d8e3dd" stroke-dasharray="3 4" stroke-width="1"/>').join('')+
    (balances.length>1?'<polygon points="'+left+','+bottom+' '+points+' '+right+','+bottom+'" fill="url(#tint)"/>':'')+
    '<polyline points="'+points+'" stroke="#167955" stroke-width="2.8"/>'+
    '<line id="guide" stroke="#719986" stroke-dasharray="3 4" y1="'+top+'" y2="'+bottom+'"/>'+
    '<circle id="marker" r="5.5" fill="#187856" stroke="white" stroke-width="2"/></svg>'
  plot.innerHTML=svg
  plot.tabIndex=0
  plot.setAttribute('role','slider')
  plot.setAttribute('aria-label','Saldo i registreringsordning')
  plot.setAttribute('aria-valuemin',1)
  plot.setAttribute('aria-valuemax',balances.length)
  function select(index){
    selectedPoint=Math.max(0,Math.min(index,balances.length-1))
    const [a,t,d,,est]=visibleRows[selectedPoint].row,v=balances[selectedPoint]
    $('guide').setAttribute('x1',x(selectedPoint))
    $('guide').setAttribute('x2',x(selectedPoint))
    $('marker').setAttribute('cx',x(selectedPoint))
    $('marker').setAttribute('cy',y(v))
    const value=a?(a>0?'+':'')+money(a):'flyttat '+money(moveAmount(visibleRows[selectedPoint].row[5]))
    const detail=(est?'Ca ':'')+(d||'Utan datum')+' · '+t+' ('+value+')'
    const label=el('span',detail)
    label.title=detail
    $('pointInfo').replaceChildren(label,el('b',money(v)))
    plot.setAttribute('aria-valuenow',selectedPoint+1)
    plot.setAttribute('aria-valuetext',detail+', saldo '+money(v))
  }
  function selectAt(e){
    const fraction=(e.clientX-plot.getBoundingClientRect().left-left)/(right-left)
    select(Math.round(fraction*(balances.length-1)))
  }
  plot.onpointerdown=selectAt
  plot.onpointermove=e=>{if(e.pointerType==='mouse'||e.buttons)selectAt(e)}
  plot.onkeydown=e=>{
    const moves={ArrowLeft:selectedPoint-1,ArrowRight:selectedPoint+1,Home:0,End:balances.length-1}
    if(Object.hasOwn(moves,e.key)){e.preventDefault();select(moves[e.key])}
  }
  select(selectedPoint)
}
new ResizeObserver(drawLine).observe(plot)

function drawMonths(){
  if($('monthly').hidden)return
  const all=[...months.keys()].filter(m=>m!=='unknown'&&(months.get(m).inc||months.get(m).out)).sort()
  const size=mobile.matches?4:6
  const last=Math.max(0,Math.ceil(all.length/size)-1)
  page=Math.min(last,page)
  $('pages').hidden=!last
  $('previous').disabled=page===last
  $('next').disabled=!page
  const end=all.length-page*size
  const visible=all.slice(Math.max(0,end-size),end)
  const container=$('columns')
  container.replaceChildren()
  const unknown=months.get('unknown')
  $('undated').hidden=!unknown
  if(unknown)$('undated').textContent='Utanför grafen · '+unknown.count+' utan datum →'
  $('monthNote').textContent=''
  if(!visible.length)return emptyGraphic(container,'chart','Inga daterade insättningar eller uttag.')
  const max=Math.max(...visible.flatMap(m=>[months.get(m).inc,months.get(m).out]))
  for(const m of visible){
    const {inc,out,estimated}=months.get(m)
    const b=el('button')
    b.setAttribute('aria-pressed',String($('month').value===m))
    b.title=periodName(m)+' · Insatt '+money(inc)+' · Uttag '+money(out)+(estimated?' · Uppskattade datum':'')
    b.ariaLabel=b.title+'. Visa rader.'
    const bars=el('span',null,'group')
    for(const n of [inc,out]){
      const bar=el('i')
      bar.hidden=!n
      bar.style.height=n?Math.max(3,100*n/max)+'%':'0'
      bars.append(bar)
    }
    const label=new Date(m+'-01T12:00:00Z').toLocaleDateString('sv-SE',{month:'short'}).replace('.','')
    const stamp=el('span',(estimated?'≈ ':'')+label,'stamp')
    stamp.append(el('span',m.slice(0,4)))
    const amounts=el('small')
    if(inc)amounts.append(el('span',compact(inc),'income'))
    if(out)amounts.append(el('span',compact(out),'expense'))
    b.append(amounts,bars,stamp)
    b.onclick=()=>drill(m)
    container.append(b)
  }
  $('monthNote').textContent=visible.some(m=>months.get(m).estimated)?'≈ Innehåller uppskattade datum. Tryck för att se rader.':'Tryck på en månad för att se raderna.'
}
$('previous').onclick=()=>{page++;drawMonths()}
$('next').onclick=()=>{page--;drawMonths()}
$('undated').onclick=()=>drill('unknown')
let expanded=false
$('expand').onclick=()=>{expanded=!expanded;drawRing()}
function drawRing(){
  if($('categories').hidden)return
  const m=$('month').value, groups=new Map()
  let total=0
  for(const {row,move} of visibleRows){
    if(move||row[0]>=0||(m&&periodOf(row[2])!==m))continue
    const name=groupOf(row)
    groups.set(name,(groups.get(name)||0)-row[0])
    total-=row[0]
  }
  $('spent').textContent=money(total)
  const legend=$('legend')
  legend.replaceChildren()
  const stops=[]
  let angle=0
  for(const [name,value] of [...groups].sort((a,b)=>b[1]-a[1])){
    const color=colorOf(name),share=value/total*100
    stops.push(color+' '+angle+'% '+(angle+share)+'%')
    angle+=share
    const b=el('button'),dot=el('span',null,'dot')
    dot.style.backgroundColor=color
    b.append(dot,el('span',name,'name'),el('b',money(value)))
    b.setAttribute('aria-pressed',String($('categoryFilter').value===name))
    b.title=name+' · '+share.toLocaleString('sv-SE',{maximumFractionDigits:1})+' %'
    b.onclick=()=>drill(m,$('categoryFilter').value===name?'':name)
    legend.append(b)
  }
  $('ring').style.background=stops.length?'conic-gradient('+stops.join(',')+')':''
  if(!total)legend.append(el('p','Inga uttag under perioden.'))
  const show=mobile.matches?4:5
  $('expand').hidden=groups.size<=show
  $('expand').textContent=expanded?'Visa färre':'Visa alla ('+groups.size+')'
  Array.from(legend.children).forEach((item,i)=>item.hidden=!expanded&&i>=show)
  $('chartHint').textContent=total?'Tryck på en kategori för att se uttagen.':'Kategorier föreslås utifrån beskrivningen.'
}

// Account columns are signed amounts. Old files have none and remain unassigned.
const accountPrefix='Konto · '
const numberFormat='#,##0.00;[Red]-#,##0.00;0.00'
function styleHead(head){
  head.eachCell(c=>{
    c.fill={type:'pattern',pattern:'solid',fgColor:{argb:'FF154C39'}}
    c.font={bold:true,color:{argb:'FFFFFFFF'}}
  })
  head.height=24
}
const headers=['Datum','Beskrivning','Belopp (kr)','Saldo (kr)','Datumtyp','Kategori']
const mime='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
async function workbookFile(){
  const book=new ExcelJS.Workbook()
  const sheet=book.addWorksheet('Transaktioner',{views:[{state:'frozen',ySplit:1}]})
  styleHead(sheet.addRow([...headers,...accounts.map(name=>accountPrefix+name)]))
  const widths=[18,42,21,21,20,26,...accounts.map(n=>Math.max(20,n.length+13))]
  widths.forEach((w,i)=>sheet.getColumn(i+1).width=w)
  let running=0
  data.forEach((item,i)=>{
    const [a,t,d,,est,parts]=item
    running+=a
    const row=sheet.addRow([d?new Date(d+'T00:00:00Z'):null,t,a/100,
      {formula:'ROUND(SUM(C$2:C'+(i+2)+'),2)',result:running/100},
      d?(est?'Uppskattat':'Angivet'):'',a<0?groupOf(item):'',
      ...accounts.map((_,j)=>parts?.[j]?parts[j]/100:null)])
    row.height=19
    row.getCell(1).numFmt='yyyy-mm-dd'
    for(let j=1;j<=widths.length;j++){
      const c=row.getCell(j)
      if(j===3||j===4||j>6)c.numFmt=numberFormat
      if(i%2===0)c.fill={type:'pattern',pattern:'solid',fgColor:{argb:'FFEAF4EF'}}
    }
    if(est)row.getCell(5).font={color:{argb:'FF97511A'}}
  })
  const summary=book.addWorksheet('Kontosaldon',{views:[{state:'frozen',ySplit:1}]})
  styleHead(summary.addRow(['Konto','Saldo (kr)']))
  summary.getColumn(1).width=42
  summary.getColumn(2).width=24
  summary.getColumn(2).numFmt=numberFormat
  accounts.forEach((name,i)=>{
    const col=sheet.getColumn(i+7).letter
    summary.addRow([name,{formula:'ROUND(SUM(Transaktioner!'+col+':'+col+'),2)',result:accountBalances[i]/100}])
  })
  summary.addRow(['Ej fördelat',{formula:'ROUND(SUM(Transaktioner!C:C)-SUM(B2:B'+(accounts.length+1)+'),2)',result:(balance-sum(accountBalances))/100}])
  const total=summary.addRow(['Totalt saldo',{formula:'ROUND(SUM(Transaktioner!C:C),2)',result:balance/100}])
  total.font={bold:true}
  return new File([await book.xlsx.writeBuffer()],'Renoveringskassan.xlsx',{type:mime})
}
$('download').onclick=async()=>{
  try{
    const file=await workbookFile()
    const link=el('a')
    link.href=URL.createObjectURL(file)
    link.download=file.name
    document.body.append(link);link.click();link.remove()
    setTimeout(()=>URL.revokeObjectURL(link.href),60000)
  }catch{alert('Excel-exporten misslyckades. Ladda om sidan och försök igen.')}
}
if(navigator.share && navigator.canShare?.({files:[new File(['test'],'test.xlsx',{type:mime})]})){
  $('share').hidden=false
  $('share').onclick=async()=>{
    try{await navigator.share({files:[await workbookFile()]})}
    catch(e){if(e.name!=='AbortError')alert('Kunde inte dela. Prova Exportera Excel.')}
  }
}
$('upload').onclick=()=>$('fileInput').click()
$('fileInput').onchange=async e=>{
  const file=e.target.files[0]
  if(!file)return
  e.target.value=''
  try{
    if(file.size>5000000)throw Error('Filen får vara högst 5 MB.')
    const book=new ExcelJS.Workbook()
    await book.xlsx.load(await file.arrayBuffer())
    const sheet=book.getWorksheet('Transaktioner')||book.worksheets[0]
    if(!sheet||headers.slice(0,3).some((h,i)=>sheet.getRow(1).getCell(i+1).value!==h))
      throw Error('Använd kolumnerna Datum, Beskrivning och Belopp (kr) i samma ordning som i exporten.')
    const titles=sheet.getRow(1).values
    const typeIndex=titles.indexOf('Datumtyp'),categoryIndex=titles.indexOf('Kategori')
    const columns=[]
    titles.forEach((title,i)=>{
      if(typeof title==='string'&&title.startsWith(accountPrefix))columns.push(i)
    })
    const names=columns.length?columns.map(i=>titles[i].slice(accountPrefix.length).trim()):accounts
    if(!validNames(names))throw Error('Kontokolumnerna behöver minst tre unika namn med 1–36 tecken.')
    const next=[]
    let total=0
    sheet.eachRow((row,n)=>{
      if(n===1)return
      const cells=row.values
      let [,d,t,v]=cells
      const values=columns.map(i=>cells[i])
      if([d,t,v,...values].every(x=>x==null||x===''))return
      if(d instanceof Date)d=d.toISOString().slice(0,10)
      d=d??''
      if(!validDate(d))throw Error('Ogiltigt datum på rad '+n+'. Ange ÅÅÅÅ-MM-DD eller lämna tomt.')
      if(typeof t!=='string'||!t.trim()||t.length>160)throw Error('Kontrollera beskrivningen på rad '+n+'.')
      const cents=centsOf(v)
      if(!Number.isSafeInteger(cents))throw Error('Kontrollera beloppet på rad '+n+'. Ange uttag med minus.')
      const amounts=values.map(value=>value==null||value===''?0:centsOf(value))
      const parts=amounts.every(v=>v===0)?null:amounts
      if(!validAllocation(cents,parts,names))throw Error('Kontrollera kontofördelningen på rad '+n+'. Summan ska motsvara beloppet. För en intern flytt anges noll i Belopp och lika mycket i minus och plus på två konton.')
      total+=cents
      if(!Number.isSafeInteger(total))throw Error('För stort saldo.')
      const category=cells[categoryIndex]??'',type=cells[typeIndex]??''
      if(typeof category!=='string'||category.length>40)throw Error('Kontrollera kategorin på rad '+n+'.')
      if(!['','Angivet','Uppskattat'].includes(type))throw Error('Ange Angivet eller Uppskattat som datumtyp på rad '+n+'.')
      next.push([cents,t.trim(),d,cents<0?category.trim():'',!!d&&type==='Uppskattat',parts])
    })
    if(!next.length)throw Error('Filen saknar transaktioner.')
    const note=columns.length?'Kontolistan ersätts med '+names.length+' konton från filen.':'Filen saknar kontouppgifter. Raderna visas som Ej fördelat.'
    const warning=data.length?'\n\nDetta ersätter alla '+data.length+' lokala rader. Avbryt och exportera först om du vill behålla en kopia.':''
    if(confirm('Importera '+next.length+' rader med saldo '+money(total)+'?\n'+note+warning))
      save(next,'Excel-fil importerad',{names,scope:-1})
  }catch(e){alert(e.message+'\nIngen import genomfördes.')}
}
load()
render()
