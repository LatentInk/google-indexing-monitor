import {useCallback,useEffect,useRef,useState,type ReactNode,type FormEvent} from 'react'
import {createRoot} from 'react-dom/client'
import * as Dialog from '@radix-ui/react-dialog'
import {Activity,ArrowUpRight,BarChart3,Check,ChevronRight,CircleAlert,Clock3,Database,FileText,Globe,History,Layers,ListChecks,Menu,RefreshCw,Search,Settings as SettingsIcon,X} from 'lucide-react'
import {Bar,BarChart,CartesianGrid,Cell,Pie,PieChart,ResponsiveContainer,Tooltip,XAxis,YAxis} from 'recharts'
import type {ColumnDef} from '@tanstack/react-table'
import {Badge,Button,DataTable,Empty,Pager} from './ui'
import './style.css'

type Counts=Record<string,number>
type Property={id:number,name:string,permission:string,active:boolean,synced:string|null,inspected:string|null,counts:Counts}
type Page={id:number,property_id:number,url:string,kind:string,status:string,coverage:string|null,crawl:string|null,inspected:string|null,canonical:string|null,error:string|null,source:string|null,inspection_link:string|null}
type Inspection={id:number,stamp:string,previous:string,status:string,error:string|null,url?:string,result?:Result}
type Result={inspectionResult?:{inspectionResultLink?:string,indexStatusResult?:Record<string,string|string[]|null>}}
type Detail=Page&{property:string,result:Result|null,history:Inspection[]}
type Job={id:number,property_id:number,created:string,state:string,kind:string,message:string|null,counts:Counts}
type Review={id:number,page:Page,reason:string,notes:string,requested:string|null}
type Sitemap={id:number,url:string,info:Record<string,string|number|boolean>,error:string|null,fetched:string|null}
type Preferences={timezone:string,theme:string,site_minute:number,site_day:number,project_minute:number,project_day:number,retention:number,discover:number,new:number,recheck:number,sync:number}
type Settings={mode:string,configured:boolean,connected:boolean,write:boolean,error:string|null,preferences:Preferences,health:{checked?:string,error?:string},schedules:Record<string,{last?:string,next?:string,error?:string}>}
const statusNames=['Indexed','Not indexed','Excluded','Uninspected','Unknown','Error']
const colors=['#23936b','#df6268','#e1a544','#c3cdda','#8293a9','#a93549']
const nav=[['overview','Overview',BarChart3],['domains','Domains',Globe],['urls','All URLs',Layers],['queue','Inspection Queue',ListChecks],['sitemaps','Sitemaps',FileText],['history','Inspection History',History],['settings','Settings',SettingsIcon]] as const
const initialHash=()=>location.hash.slice(1)||'overview'

async function api<T>(url:string,body?:unknown,download?:string):Promise<T> {
  const response=await fetch('/api'+url,body===undefined?undefined:{method:'POST',headers:{'Content-Type':'application/json','X-Monitor':'1'},body:JSON.stringify(body)})
  if(!response.ok){
    const json=await response.json().catch(()=>null)
    throw new Error(typeof json?.detail==='string'?json.detail:json?.detail?.map((e:{msg:string})=>e.msg).join(', ')||'Request failed ('+response.status+').')
  }
  if(download){
    const href=URL.createObjectURL(await response.blob())
    const link=document.createElement('a'); link.href=href; link.download=download; link.click()
    setTimeout(()=>URL.revokeObjectURL(href),1000)
    return undefined as T
  }
  return response.json()
}
function useData<T>(url:string,version:number,interval=0){
  const [value,setValue]=useState<T>(); const [error,setError]=useState('')
  const lastUrl=useRef(url)
  useEffect(()=>{
    let active=true, pending=false
    if(!interval||lastUrl.current!==url)setValue(undefined)
    lastUrl.current=url
    setError('')
    const load=async()=>{
      if(pending)return
      pending=true
      try{const next=await api<T>(url);if(active){setValue(next);setError('')}}
      catch(e){if(active)setError(String((e as Error).message))}
      finally{pending=false}
    }
    void load()
    const timer=interval?setInterval(load,interval):undefined
    return ()=>{active=false;clearInterval(timer)}
  },[url,version,interval])
  return {value,error}
}
function Load({error}:{error:string}){return error?<div className="notice error" role="alert">{error}</div>:<div className="skeleton" aria-label="Loading" aria-busy="true"/>}
function title(name:string){return name.replace(/^sc-domain:/,'').replace(/^https?:\/\//,'').replace(/\/$/,'')}
function count(counts:Counts){return Object.values(counts).reduce((a,b)=>a+b,0)}
function gsc(property:string,inspectionLink?:string|null){return inspectionLink||'https://search.google.com/search-console?resource_id='+encodeURIComponent(property)}
function External({href,children}:{href:string,children:ReactNode}){return <a className="external" href={href} target="_blank" rel="noopener noreferrer">{children}<ArrowUpRight size={14}/></a>}
function Heading({eyebrow,heading,subtitle,children}:{eyebrow:string,heading:string,subtitle:string,children?:ReactNode}){
  return <div className="heading"><div><div className="eyebrow">{eyebrow}</div><h1>{heading}</h1><p>{subtitle}</p></div><div className="actions">{children}</div></div>
}
function Card({heading,subtitle,children,actions}:{heading:string,subtitle?:string,children:ReactNode,actions?:ReactNode}){
  return <section className="card"><div className="card-head"><div><h2>{heading}</h2>{subtitle&&<p>{subtitle}</p>}</div>{actions}</div>{children}</section>
}
type Context={props:Property[],version:number,date:(s?:string|null)=>string,act:(work:()=>Promise<unknown>,message:string)=>Promise<void>,detail:(id:number)=>void}
function Metric({label,value,icon,color='gray'}:{label:string,value:string|number,icon:ReactNode,color?:string}){
  return <div className="metric"><div className={'metric-icon '+color}>{icon}</div><div className="metric-label">{label}</div><strong>{typeof value==='number'?value.toLocaleString():value}</strong></div>
}
function Metrics({counts,properties,last}:{counts:Counts,properties?:number,last?:string}){
  return <div className="metrics">{properties!==undefined&&<Metric label="Connected properties" value={properties} icon={<Globe size={17}/>}/>}<Metric label="Discovered URLs" value={count(counts)} icon={<Layers size={17}/>}/><Metric label="Indexed" value={counts.Indexed||0} icon={<Check size={17}/>} color="green"/><Metric label="Not indexed" value={counts['Not indexed']||0} icon={<CircleAlert size={17}/>} color="red"/><Metric label="Uninspected" value={counts.Uninspected||0} icon={<Clock3 size={17}/>}/>{properties===undefined&&<Metric label="Unknown / excluded" value={(counts.Unknown||0)+(counts.Excluded||0)} icon={<Search size={17}/>} color="amber"/>}<Metric label="Inspection errors" value={counts.Error||0} icon={<Activity size={17}/>} color="amber"/>{last!==undefined&&<Metric label="Last sync" value={last} icon={<RefreshCw size={17}/>}/>}</div>
}
function PropertyTable({ctx,overview}:{ctx:Context,overview:boolean}){
  const [q,setQ]=useState('');const [type,setType]=useState('');const [active,setActive]=useState('')
  const filtered=ctx.props.filter(p=>p.name.toLowerCase().includes(q.toLowerCase())&&(!type||(p.name.startsWith('sc-domain:')?'domain':'prefix')===type)&&(!active||String(p.active)===active))
  const columns:ColumnDef<Property>[]=[
    {accessorFn:p=>title(p.name),header:'Domain / property',cell:({row:{original:p}})=><div className="property-name"><span className="domain-icon"><Globe size={16}/></span><div><a href={'#domain/'+p.id}>{title(p.name)}</a><small>{p.name.startsWith('sc-domain:')?'Domain property':'URL-prefix property'} · {p.permission.replace(/^site/,'')}{!p.active?' · Access unavailable':''}</small></div></div>},
    {accessorFn:p=>count(p.counts),header:'Discovered'},
    {accessorFn:p=>p.counts.Indexed||0,header:'Indexed',cell:({getValue})=><span className="green-text">{Number(getValue())}</span>},
    {accessorFn:p=>p.counts['Not indexed']||0,header:'Not indexed',cell:({getValue})=><span className="red-text">{Number(getValue())}</span>},
    {accessorFn:p=>p.counts.Uninspected||0,header:'Uninspected'},
    {accessorKey:'inspected',header:'Last inspection',cell:({row})=>ctx.date(row.original.inspected)},
    {id:'open',header:'',cell:({row})=><a className="button button-outline nowrap" href={'#domain/'+row.original.id}>Open dashboard <ChevronRight size={14}/></a>}
  ]
  const totals:Counts={};for(const prop of ctx.props)for(const [key,value] of Object.entries(prop.counts))totals[key]=(totals[key]||0)+value
  const last=ctx.props.map(p=>p.synced||'').sort().at(-1)
  return <><Heading eyebrow="SEARCH CONSOLE WORKSPACE" heading={overview?'Overview':'Domains'} subtitle={overview?'Monitor how Google sees the URLs you have discovered.':'Browse the Search Console properties available in this workspace.'}><Button onClick={()=>void ctx.act(()=>api('/sync',{}),'Properties refreshed.')}><RefreshCw size={16}/>Refresh properties</Button></Heading>
    {overview&&<Metrics counts={totals} properties={ctx.props.filter(p=>p.active).length} last={ctx.date(last)}/>}
    <Card heading="Search Console properties" subtitle="Counts reflect URLs recorded in this workspace." actions={<Badge>{filtered.length+' properties'}</Badge>}>
    <div className="toolbar"><label className="search"><Search size={16}/><input aria-label="Search properties" placeholder="Search properties…" value={q} onChange={e=>setQ(e.target.value)}/></label><select aria-label="Property type" value={type} onChange={e=>setType(e.target.value)}><option value="">All property types</option><option value="domain">Domain</option><option value="prefix">URL prefix</option></select><select aria-label="Property access" value={active} onChange={e=>setActive(e.target.value)}><option value="">All access levels</option><option value="true">Available</option><option value="false">Unavailable</option></select></div>
    <DataTable rows={filtered} columns={columns} paginate pageSizes={[10,25,50]} empty={ctx.props.length?'No properties match your filters.':'Connect Google Search Console in Settings to load properties.'}/></Card></>
}
function Distribution({counts}:{counts:Counts}){
  const data=statusNames.map((name,i)=>({name,value:counts[name]||0,color:colors[i]}))
  return <Card heading="Indexing distribution" subtitle="Latest recorded status for discovered URLs">{count(counts)?<div className="distribution"><div className="donut"><ResponsiveContainer><PieChart><Pie data={data} dataKey="value" innerRadius="64%" outerRadius="90%" stroke="none" isAnimationActive={false}>{data.map(d=><Cell key={d.name} fill={d.color}/>)}</Pie><Tooltip/></PieChart></ResponsiveContainer><div className="donut-label"><strong>{count(counts).toLocaleString()}</strong><small>Total URLs</small></div></div><div className="legend">{data.map(d=><div key={d.name}><i style={{background:d.color}}/>{d.name}<b>{d.value.toLocaleString()}</b></div>)}</div></div>:<Empty>Discover or import URLs to see status distribution.</Empty>}</Card>
}
function URLTable({ctx,prop}:{ctx:Context,prop?:Property}){
  const [q,setQ]=useState('');const [status,setStatus]=useState('');const [pid,setPid]=useState('')
  const [kind,setKind]=useState('')
  const [page,setPage]=useState(0);const [sort,setSort]=useState('url');const [desc,setDesc]=useState(false)
  const [picked,setPicked]=useState<Record<number,string>>({})
  const [importOpen,setImport]=useState(false);const [csv,setCsv]=useState(false);const [input,setInput]=useState('')
  const [stale,setStale]=useState(30)
  const property=prop?.id||Number(pid)||undefined
  const query=new URLSearchParams({q,sort,desc:String(desc),skip:String(page*25)})
  if(property)query.set('pid',String(property));if(status)query.set('status',status)
  if(kind)query.set('kind',kind)
  const data=useData<{total:number,types:string[],rows:Page[]}>('/pages?'+query,ctx.version,5000)
  const [availableTypes,setAvailableTypes]=useState<string[]>([])
  useEffect(()=>{
    if(data.value)setAvailableTypes(data.value.types)
  },[data.value])
  const rows=data.value?.rows||[]
  const ids=Object.keys(picked).map(Number)
  const all=!!rows.length&&rows.every(row=>picked[row.id])
  function toggle(items:Page[],checked:boolean){setPicked(previous=>{const next={...previous};for(const row of items){if(checked)next[row.id]=row.url;else delete next[row.id]}return next})}
  function inspect(mode:string){void ctx.act(()=>api('/inspect'+(property?'?pid='+property:''),{ids,mode,stale}),'Inspection queued. Track progress in Inspection Queue.')}
  function sortable(label:string,key:string){return <button className="sort" onClick={()=>{setPage(0);setDesc(sort===key?!desc:false);setSort(key)}}>{label}{sort===key?(desc?' ↓':' ↑'):' ↕'}</button>}
  const columns:ColumnDef<Page>[]=[
    {id:'select',header:()=> <input type="checkbox" aria-label="Select current page" checked={all} onChange={e=>toggle(rows,e.target.checked)}/>,cell:({row:{original:r}})=><input type="checkbox" aria-label={'Select '+r.url} checked={!!picked[r.id]} onChange={e=>toggle([r],e.target.checked)}/>},
    {id:'url',header:()=>sortable('Page URL','url'),cell:({row:{original:r}})=><button className="link url" onClick={()=>ctx.detail(r.id)} title={r.url}>{r.url}</button>},
    {id:'kind',header:()=>sortable('Type','kind'),cell:({row})=>row.original.kind},
    {id:'status',header:()=>sortable('Index status','status'),cell:({row})=><Badge>{row.original.status}</Badge>},
    {accessorKey:'coverage',header:'Coverage',enableSorting:false,cell:({row})=>row.original.coverage||'—'},
    {id:'crawl',header:'Last crawl',cell:({row})=>ctx.date(row.original.crawl)},
    {id:'inspected',header:()=>sortable('Last inspection','inspected'),cell:({row})=>ctx.date(row.original.inspected)},
    {accessorKey:'canonical',header:'Canonical',enableSorting:false,cell:({row})=>row.original.canonical||'—'},
    {id:'action',header:'Action',cell:({row})=><div className="actions nowrap"><Button onClick={()=>ctx.detail(row.original.id)}>Details</Button>{prop&&<Button onClick={()=>void ctx.act(()=>api('/reviews',{ids:[row.original.id]}),'Added to manual review.')}>Add to review</Button>}</div>}
  ]
  return <><Card heading={prop?'Discovered URLs':'URL inventory'} subtitle="Filter and select URLs for inspection, export, or manual review." actions={property?<Button onClick={()=>setImport(!importOpen)}>Import URLs</Button>:undefined}>
  <div className="toolbar"><label className="search"><Search size={16}/><input aria-label="Search URLs" placeholder="Search URLs…" value={q} onChange={e=>{setQ(e.target.value);setPage(0)}}/></label>
  {!prop&&<select aria-label="Filter by property" value={pid} onChange={e=>{setPid(e.target.value);setKind('');setAvailableTypes([]);setPage(0);setPicked({});setImport(false)}}><option value="">All properties</option>{ctx.props.map(p=><option key={p.id} value={p.id}>{title(p.name)}</option>)}</select>}
  <select aria-label="URL type" value={kind} onChange={e=>{setKind(e.target.value);setPage(0);setPicked({})}}>
    <option value="">All URL types</option>
    {availableTypes.map(type=><option key={type}>{type}</option>)}
  </select>
  <select aria-label="Index status" value={status} onChange={e=>{setStatus(e.target.value);setPage(0)}}><option value="">All statuses</option>{statusNames.map(s=><option key={s}>{s}</option>)}</select></div>
  {importOpen&&<form className="form inset" onSubmit={e=>{e.preventDefault();void ctx.act(async()=>{const result=await api<{added:number,duplicates:number,rejected:number}>('/properties/'+property+'/import',{text:input,csv});setImport(false);setInput('');return result},'Import complete.')}}><label><input type="checkbox" checked={csv} onChange={e=>setCsv(e.target.checked)}/> CSV format</label>{csv&&<input aria-label="CSV file" type="file" accept=".csv,text/csv" onChange={e=>{const file=e.target.files?.[0];if(file)void file.text().then(setInput)}}/>}<textarea aria-label="URL import text" required placeholder={csv?'url, …':'One full URL per line'} value={input} onChange={e=>setInput(e.target.value)}/><Button variant="default">Import into property</Button></form>}
  <div className="toolbar compact"><Button onClick={()=>inspect('Uninspected')}>Inspect all uninspected</Button><Button onClick={()=>inspect('Not indexed')}>Recheck not indexed</Button><label className="inline">Stale after <input className="small-input" type="number" min="1" max="3650" value={stale} onChange={e=>setStale(Number(e.target.value))}/> days</label><Button onClick={()=>inspect('stale')}>Recheck stale</Button></div>
  {!!ids.length&&<div className="toolbar selection"><b>{ids.length} selected</b><Button variant="default" onClick={()=>inspect('selected')}>Inspect selected</Button><Button onClick={()=>void ctx.act(()=>api('/reviews',{ids}),'Added to manual review.')}>Add to manual review</Button><Button onClick={()=>void ctx.act(()=>api('/export',{ids},'selected-urls.csv'),'CSV exported.')}>Export CSV</Button><Button onClick={()=>void ctx.act(()=>navigator.clipboard.writeText(Object.values(picked).join('\n')),'URLs copied.')}>Copy URLs</Button><Button variant="ghost" onClick={()=>setPicked({})}>Clear</Button></div>}
  {data.value?<><DataTable rows={rows} columns={columns}/><Pager page={page} total={data.value.total} size={25} change={setPage}/></>:<Load error={data.error}/>}</Card></>
}
function Domain({ctx,prop}:{ctx:Context,prop:Property}){
  return <><Heading eyebrow="PROPERTY DASHBOARD" heading={title(prop.name)} subtitle={(prop.name.startsWith('sc-domain:')?'Domain property':'URL-prefix property')+' · Last sync '+ctx.date(prop.synced)}><a className="button" href={'#queue/review/'+prop.id}>Manual review</a><Button onClick={()=>void ctx.act(()=>api('/sync',{}),'Properties refreshed.')}><RefreshCw size={15}/>Refresh</Button><Button onClick={()=>void ctx.act(()=>api('/properties/'+prop.id+'/discover',{}),'Sitemap discovery queued.')}>Discover URLs</Button><Button variant="default" onClick={()=>void ctx.act(()=>api('/inspect?pid='+prop.id,{mode:'all'}),'Property inspection queued.')}>Inspect URLs</Button></Heading><Metrics counts={prop.counts}/><Distribution counts={prop.counts}/><URLTable ctx={ctx} prop={prop}/></>
}
function Drawer({ctx,id,close}:{ctx:Context,id:number,close:()=>void}){
  const data=useData<Detail>('/pages/'+id,ctx.version)

  const p=data.value
  const info=p?.result?.inspectionResult?.indexStatusResult||{}
  const [reason,setReason]=useState('Needs manual review')
  const fields=[['Verdict','verdict'],['Coverage','coverageState'],['Robots.txt','robotsTxtState'],['Page fetch','pageFetchState'],['Google canonical','googleCanonical'],['Declared canonical','userCanonical'],['Last crawl','lastCrawlTime'],['Crawled as','crawledAs'],['Sitemaps','sitemap'],['Referring URLs','referringUrls']]
  return <Dialog.Root open onOpenChange={open=>{if(!open)close()}}><Dialog.Portal><Dialog.Overlay className="overlay"/><Dialog.Content className="drawer" aria-describedby={undefined}><div className="card-head"><Dialog.Title asChild><h2>URL inspection details</h2></Dialog.Title><Dialog.Close asChild><Button aria-label="Close details"><X size={18}/></Button></Dialog.Close></div><div className="drawer-body">{p?<><Badge>{p.status}</Badge><h3 className="wrap">{p.url}</h3>{p.error&&<div className="notice error">{p.error}</div>}<div className="actions"><Button variant="default" onClick={()=>void ctx.act(()=>api('/inspect',{ids:[p.id]}),'Inspection queued.')}>Inspect URL</Button><Button onClick={()=>void ctx.act(()=>navigator.clipboard.writeText(p.url),'URL copied.')}>Copy URL</Button><Button onClick={()=>void ctx.act(()=>api('/reviews',{ids:[p.id],reason}),'Added to manual review.')}>Add to manual review</Button><External href={p.url}>Open live URL</External><External href={gsc(p.property,p.inspection_link)}>Open Search Console</External></div><label className="inline review-reason">Review reason <input value={reason} maxLength={500} onChange={e=>setReason(e.target.value)}/></label><dl>{fields.map(([label,key])=><div key={key}><dt>{label}</dt><dd>{key==='lastCrawlTime'?ctx.date(p.crawl):Array.isArray(info[key])?(info[key] as string[]).join(', '):info[key]||'—'}</dd></div>)}</dl><details><summary>Raw API response</summary><pre>{JSON.stringify(p.result,null,2)}</pre></details><h3>Inspection history</h3>{p.history.length?p.history.map(h=><div className="history-item" key={h.id}><span>{ctx.date(h.stamp)}</span><span>{h.previous} → <Badge>{h.status}</Badge></span>{h.error&&<span>{h.error}</span>}</div>):<Empty>No inspections recorded.</Empty>}</>:<Load error={data.error}/>}</div></Dialog.Content></Dialog.Portal></Dialog.Root>
}


function Queue({ctx,reviewProperty}:{ctx:Context,reviewProperty?:number}){
  const [tab,setTab]=useState(reviewProperty?'review':'jobs')
  const jobs=useData<Job[]>('/jobs',ctx.version,1800)
  const reviews=useData<Review[]>('/reviews',ctx.version)
  const property=(id:number)=>ctx.props.find(p=>p.id===id)?.name||''
  return <><Heading eyebrow="WORKSPACE OPERATIONS" heading="Inspection Queue" subtitle="Track background operations and prepare URLs for manual review."/><div className="tabs"><Button variant={tab==='jobs'?'default':'outline'} onClick={()=>setTab('jobs')}>Background jobs</Button><Button variant={tab==='review'?'default':'outline'} onClick={()=>setTab('review')}>Manual indexing review</Button></div>
    {tab==='jobs'?<Card heading="Background jobs" subtitle="Inspections and sitemap discoveries continue while the local server runs.">{jobs.value?<DataTable rows={jobs.value} paginate columns={[
      {accessorKey:'id',header:'Job'},
      {id:'property',header:'Property',cell:({row})=>title(property(row.original.property_id))},
      {accessorKey:'kind',header:'Operation'},
      {accessorKey:'state',header:'Status',cell:({row})=><Badge>{row.original.state}</Badge>},
      {id:'progress',header:'Progress',cell:({row:{original:j}})=>j.kind==='inspect'?<div>{(j.counts.done||0)+(j.counts.failed||0)} / {count(j.counts)} processed<br/><small>{j.counts.done||0} succeeded · {j.counts.failed||0} failed</small></div>:'—'},
      {accessorKey:'created',header:'Created',cell:({row})=>ctx.date(row.original.created)},
      {accessorKey:'message',header:'Details',cell:({row})=>row.original.message||'—'},
      {id:'action',header:'Action',cell:({row:{original:j}})=>['queued','running','cancelled','failed','partial'].includes(j.state)?<Button onClick={()=>void ctx.act(()=>api('/jobs/'+j.id+'/'+(['queued','running'].includes(j.state)?'cancel':'resume'),{}),'Job updated.')}>{['queued','running'].includes(j.state)?'Cancel':'Resume'}</Button>:null}
    ]}/>:<Load error={jobs.error}/>}</Card>:<Card heading="Manual indexing review" subtitle="The request date is entered by you after using Search Console.">{reviews.value?<DataTable rows={reviewProperty?reviews.value.filter(r=>r.page.property_id===reviewProperty):reviews.value} paginate columns={[
      {id:'url',header:'URL',cell:({row:{original:r}})=><button className="link url" onClick={()=>ctx.detail(r.page.id)}>{r.page.url}</button>},
      {id:'property',header:'Property',cell:({row})=>title(property(row.original.page.property_id))},
      {id:'status',header:'Status',cell:({row})=><Badge>{row.original.page.status}</Badge>},
      {accessorKey:'reason',header:'Reason'},
      {accessorKey:'requested',header:'Manually requested',cell:({row})=>ctx.date(row.original.requested)},
      {id:'notes',header:'Notes',cell:({row:{original:r}})=><form className="actions nowrap" onSubmit={e=>{e.preventDefault();const notes=new FormData(e.currentTarget).get('notes');void ctx.act(()=>api('/reviews/'+r.id,{notes}),'Notes saved.')}}><input name="notes" aria-label="Review notes" defaultValue={r.notes} maxLength={10000}/><Button>Save</Button></form>},
      {id:'actions',header:'Actions',cell:({row:{original:r}})=><div className="actions"><External href={gsc(property(r.page.property_id),r.page.inspection_link)}>Search Console</External><Button disabled={!!r.requested} onClick={()=>void ctx.act(()=>api('/reviews/'+r.id,{requested:true}),'Manual request date recorded.')}>Mark manually requested</Button><Button onClick={()=>void ctx.act(()=>api('/inspect',{ids:[r.page.id]}),'Recheck queued.')}>Recheck</Button></div>}
    ]} empty="Select URLs in your inventory to add them to manual review."/>:<Load error={reviews.error}/>}</Card>}</>
}
function Sitemaps({ctx,settings}:{ctx:Context,settings:Settings}){
  const [selected,setSelected]=useState<number>();const pid=selected||ctx.props[0]?.id
  const [url,setUrl]=useState('');const [submit,setSubmit]=useState(false);const [picked,setPicked]=useState<string[]>([])
  const data=useData<Sitemap[]>('/sitemaps/'+(pid||0),ctx.version)
  return <><Heading eyebrow="URL DISCOVERY" heading="Sitemaps" subtitle="Manage sitemap sources and discover URLs for inspection."/>
    <Card heading="Sitemap sources" subtitle="A submitted sitemap helps Google discover URLs. Indexing status is tracked separately.">
      <div className="toolbar"><select aria-label="Sitemap property" value={pid||''} onChange={e=>{setSelected(Number(e.target.value));setPicked([])}}>{!pid&&<option value="">No properties</option>}{ctx.props.map(p=><option key={p.id} value={p.id}>{title(p.name)}</option>)}</select><Button disabled={!pid} onClick={()=>void ctx.act(()=>api('/sitemaps/'+pid+'/refresh',{}),'Submitted sitemap information refreshed.')}><RefreshCw size={15}/>Refresh submitted</Button><Button disabled={!pid||!picked.length} onClick={()=>void ctx.act(()=>api('/properties/'+pid+'/discover',{urls:picked}),'Discovery queued.')}>Discover selected</Button></div>
      {!!pid&&<form className="toolbar" onSubmit={e=>{e.preventDefault();void ctx.act(async()=>{await api('/sitemaps/'+pid,{url,submit});setUrl('')},submit?'Sitemap submitted to Search Console.':'Sitemap source saved.')}}><input className="grow" type="url" required aria-label="Sitemap URL" placeholder="https://example.com/sitemap.xml" value={url} onChange={e=>setUrl(e.target.value)}/><label className="inline"><input type="checkbox" disabled={!settings.write} checked={submit} onChange={e=>setSubmit(e.target.checked)}/> Submit to Google</label><Button variant="default">Add sitemap</Button></form>}
      {!pid?<Empty>Connect Google Search Console to load sitemap sources.</Empty>:data.value?<DataTable rows={data.value} paginate columns={[
        {id:'pick',header:'Select',cell:({row:{original:r}})=><input type="checkbox" aria-label={'Select '+r.url} checked={picked.includes(r.url)} onChange={e=>setPicked(e.target.checked?[...picked,r.url]:picked.filter(v=>v!==r.url))}/>},
        {accessorKey:'url',header:'Sitemap URL',cell:({row})=><span className="wrap">{row.original.url}</span>},
        {id:'submitted',header:'Submitted',cell:({row:{original:r}})=>ctx.date(String(r.info.lastSubmitted||r.info.submittedFromMonitor||''))},
        {id:'downloaded',header:'Google last read',cell:({row})=>ctx.date(String(row.original.info.lastDownloaded||''))},
        {id:'errors',header:'Google issues',cell:({row:{original:r}})=>r.info.path?<span>{r.info.errors||0} errors · {r.info.warnings||0} warnings{r.info.isPending?' · Pending':''}</span>:'—'},
        {accessorKey:'fetched',header:'Local discovery',cell:({row:{original:r}})=>r.error||ctx.date(r.fetched)}
      ]}/>:<Load error={data.error}/>}</Card></>
}
function HistoryView({ctx}:{ctx:Context}){
  const [pid,setPid]=useState('');const [start,setStart]=useState('');const [end,setEnd]=useState('');const [page,setPage]=useState(0)
  const params=new URLSearchParams({start,end,skip:String(page*50)});if(pid)params.set('pid',pid)
  const data=useData<{total:number,rows:Inspection[],series:{date:string,count:number}[]}>('/history?'+params,ctx.version)
  return <><Heading eyebrow="INDEXING TRENDS" heading="Inspection History" subtitle="Review recorded inspections and changes in indexing status."/><Card heading="Newly indexed URLs" subtitle="Distinct URLs that moved from not indexed to indexed per UTC day.">
    <div className="toolbar"><select aria-label="Property" value={pid} onChange={e=>{setPid(e.target.value);setPage(0)}}><option value="">All properties</option>{ctx.props.map(p=><option key={p.id} value={p.id}>{title(p.name)}</option>)}</select><label className="inline">From <input aria-label="Start date" type="date" value={start} onChange={e=>{setStart(e.target.value);setPage(0)}}/></label><label className="inline">To <input aria-label="End date" type="date" value={end} onChange={e=>{setEnd(e.target.value);setPage(0)}}/></label></div>
    {data.value?(data.value.series.length?<div className="chart"><ResponsiveContainer><BarChart data={data.value.series}><CartesianGrid vertical={false} strokeDasharray="4 4"/><XAxis dataKey="date" fontSize={11}/><YAxis allowDecimals={false} fontSize={11}/><Tooltip/><Bar name="Newly indexed" dataKey="count" fill="#23936b" radius={[4,4,0,0]} isAnimationActive={false}/></BarChart></ResponsiveContainer></div>:<Empty>No recorded transitions in this date range.</Empty>):<Load error={data.error}/>}</Card>
    <Card heading="Recorded inspections">{data.value?<><DataTable rows={data.value.rows} columns={[
      {accessorKey:'stamp',header:'Inspected',enableSorting:false,cell:({row})=>ctx.date(row.original.stamp)},
      {accessorKey:'url',header:'URL',enableSorting:false,cell:({row})=><span className="wrap">{row.original.url}</span>},
      {accessorKey:'previous',header:'Previous',enableSorting:false,cell:({row})=><Badge>{row.original.previous}</Badge>},
      {accessorKey:'status',header:'Current',enableSorting:false,cell:({row})=><Badge>{row.original.status}</Badge>},
      {id:'crawl',header:'Last crawl',cell:({row})=>ctx.date(String(row.original.result?.inspectionResult?.indexStatusResult?.lastCrawlTime||''))},
      {accessorKey:'error',header:'Error',enableSorting:false,cell:({row})=>row.original.error||'—'}
    ]}/><Pager page={page} size={50} total={data.value.total} change={setPage}/></>:<Load error={data.error}/>}</Card></>
}
function SettingsView({ctx,settings}:{ctx:Context,settings:Settings}){
  const [form,setForm]=useState(settings.preferences)
  const demo=settings.mode==='demo'
  const connect=(write:boolean)=>void ctx.act(async()=>{const data=await api<{url:string}>('/oauth/start?write='+write,{});location.assign(data.url)},'Opening Google authorization.')
  const save=(e:FormEvent)=>{e.preventDefault();void ctx.act(()=>api('/settings',form),'Settings saved.')}
  const numberFields=[['site_minute','Site requests per minute',1,600],['site_day','Site requests per 24 hours',1,2000],['project_minute','Project requests per minute',1,15000],['project_day','Project requests per 24 hours',1,10000000],['retention','History retention days (0 keeps all)',0,3650]] as const
  const scheduleFields=[['discover','Discover sitemap URLs'],['new','Inspect new URLs'],['recheck','Recheck not indexed'],['sync','Refresh properties']] as const
  return <><Heading eyebrow="WORKSPACE CONFIGURATION" heading="Settings" subtitle="Manage Google access, quotas, schedules, and local data."/>
    <Card heading="Google Search Console" actions={<Badge>{settings.connected?'Connected':demo?'Demo mode':'Disconnected'}</Badge>} subtitle={demo?'Demo records are stored in a separate database. Set APP_MODE=live and restart to connect Google.':settings.configured?'Read-only access is sufficient for discovery and inspections. Sitemap submission requires write consent.':'Configure Google OAuth credentials and TOKEN_KEY in .env.'}><div className="inset"><p>API health · {settings.error||settings.health.error||(demo?'Simulated in demo mode':settings.health.checked?'Reachable at '+ctx.date(settings.health.checked):settings.connected?'Ready to check':'Waiting for authorization')}</p><div className="actions"><Button variant="default" disabled={demo||!settings.configured} onClick={()=>connect(false)}>{settings.connected?'Reconnect read-only':'Connect Google account'}</Button><Button disabled={demo||!settings.configured} onClick={()=>connect(true)}>Enable sitemap write access</Button><Button disabled={!settings.connected} onClick={()=>void ctx.act(()=>api('/health',{}),'Search Console API is reachable.')}>Check API health</Button><Button disabled={demo||!settings.connected&&!settings.error} onClick={()=>void ctx.act(()=>api('/oauth/disconnect',{}),'Google account disconnected.')}>Disconnect</Button></div></div></Card>
    <form onSubmit={save}><Card heading="Preferences and API limits"><div className="fields inset"><label>Timezone<input required value={form.timezone} onChange={e=>setForm({...form,timezone:e.target.value})}/></label><label>Theme<select value={form.theme} onChange={e=>setForm({...form,theme:e.target.value})}><option value="light">Light</option><option value="dark">Dark</option><option value="system">System</option></select></label>{numberFields.map(([key,label,min,max])=><label key={key}>{label}<input required type="number" min={min} max={max} value={form[key]} onChange={e=>setForm({...form,[key]:Number(e.target.value)})}/></label>)}</div></Card>
    <Card heading="Schedules" subtitle="Intervals are in minutes. Set 0 to disable. Scheduled operations run while the backend is running."><div className="fields inset">{scheduleFields.map(([key,label])=><label key={key}>{label}<input required type="number" min={0} max={525600} value={form[key]} onChange={e=>setForm({...form,[key]:Number(e.target.value)})}/><small>Last successful run {ctx.date(settings.schedules[key]?.last)} · Next {settings.preferences[key]?ctx.date(settings.schedules[key]?.next):'Disabled'}</small>{settings.schedules[key]?.error&&<small className="red-text">{settings.schedules[key].error}</small>}</label>)}</div><div className="inset"><Button variant="default">Save settings</Button></div></Card></form>
    <Card heading="Data and backups" subtitle="Export the URL inventory or download a snapshot of the current workspace database."><div className="actions inset"><Button onClick={()=>void ctx.act(()=>api('/export',{},'urls.csv'),'CSV exported.')}>Export URLs</Button><Button onClick={()=>void ctx.act(()=>api('/backup',undefined,settings.mode+'-backup.sqlite3'),'Database backup downloaded.')}><Database size={15}/>Download backup</Button></div></Card></>
}
function App(){
  const [route,setRoute]=useState(initialHash);const [collapsed,setCollapsed]=useState(false)
  const [version,refresh]=useState(0);const [detail,setDetail]=useState<number>()
  const [notice,setNotice]=useState<{text:string,error:boolean}|null>(()=>{const text=new URLSearchParams(location.search).get('oauth');return text?{text,error:!text.startsWith('Google connection authorized')}:null})
  const [working,setWorking]=useState(false)
  const settings=useData<Settings>('/settings',version,15000)
  const props=useData<Property[]>('/properties',version,5000)
  useEffect(()=>{const handler=()=>{setRoute(initialHash());setDetail(undefined);window.scrollTo(0,0)};window.addEventListener('hashchange',handler);return()=>window.removeEventListener('hashchange',handler)},[])
  useEffect(()=>{const theme=settings.value?.preferences.theme||'light';document.documentElement.dataset.theme=theme},[settings.value?.preferences.theme])
  const act=useCallback(async(work:()=>Promise<unknown>,message:string)=>{
    setWorking(true)
    try{const result=await work();const summary=result&&typeof result==='object'&&'added' in result?result as {added:number,duplicates:number,rejected:number}:null;setNotice({text:summary?`${summary.added} added · ${summary.duplicates} duplicates · ${summary.rejected} rejected.`:message,error:false});refresh(v=>v+1)}
    catch(error){setNotice({text:(error as Error).message,error:true});refresh(v=>v+1)}
    finally{setWorking(false)}
  },[])
  const date=(s?:string|null)=>s&&Number.isFinite(Date.parse(s))?new Intl.DateTimeFormat(undefined,{dateStyle:'medium',timeStyle:'short',timeZone:settings.value?.preferences.timezone||'UTC'}).format(new Date(s)):'—'
  const ctx={props:props.value||[],version,date,act,detail:setDetail}
  const prop=ctx.props.find(p=>p.id===Number(route.split('/')[1]))
  let content:ReactNode
  if(!settings.value||!props.value)content=<Load error={settings.error||props.error}/>
  else if(route.startsWith('domain/'))content=prop?<Domain key={prop.id} prop={prop} ctx={ctx}/>:<Empty>Property not found.</Empty>
  else if(route==='urls')content=<><Heading eyebrow="SEARCH CONSOLE WORKSPACE" heading="All URLs" subtitle="Browse the inventory across Search Console properties."/><URLTable ctx={ctx}/></>
  else if(route==='queue'||route.startsWith('queue/review/'))content=<Queue key={route} ctx={ctx} reviewProperty={Number(route.split('/')[2])||undefined}/>
  else if(route==='sitemaps')content=<Sitemaps ctx={ctx} settings={settings.value}/>
  else if(route==='history')content=<HistoryView ctx={ctx}/>
  else if(route==='settings')content=<SettingsView ctx={ctx} settings={settings.value}/>
  else content=<PropertyTable key={route} ctx={ctx} overview={route!=='domains'}/>
  return <div className={'shell'+(collapsed?' collapsed':'')}><aside className="sidebar"><a href="#overview" className="brand"><span className="brand-icon"><Activity size={21}/></span><span className="nav-label">Indexing Monitor<small>Search Console workspace</small></span></a><div className="nav-caption nav-label">WORKSPACE</div><nav>{nav.map(([key,label,Icon])=><a href={'#'+key} key={key} title={label} aria-current={route===key||key==='domains'&&route.startsWith('domain/')||key==='queue'&&route.startsWith('queue/')?'page':undefined}><Icon size={18}/><span className="nav-label">{label}</span></a>)}</nav><div className="sidebar-footer"><span className="status-dot"/><span className="nav-label">{settings.value?.mode==='demo'?'Demo workspace':'Local workspace'}</span></div></aside><div className="workspace"><header className="topbar"><div className="actions"><Button variant="ghost" aria-label="Toggle sidebar" aria-expanded={!collapsed} onClick={()=>setCollapsed(!collapsed)}><Menu size={19}/></Button><span className="separator"/><span>Workspace</span><ChevronRight size={13}/><b>{route.startsWith('domain/')?'Property':nav.find(([key])=>key===route.split('/')[0])?.[1]||'Overview'}</b></div><Badge>{settings.value?.mode==='demo'?'Demo data':settings.value?.connected?'Connected':'Local'}</Badge></header><main>{settings.value?.mode==='demo'&&<div className="demo-banner"><span><Activity size={15}/> Demo workspace</span><span>Example domains, URLs, and inspection history.</span></div>}{notice&&<div className={'notice'+(notice.error?' error':'')} role={notice.error?'alert':'status'}>{notice.text}<button aria-label="Dismiss message" onClick={()=>setNotice(null)}><X size={16}/></button></div>}{working&&<div className="working" role="status">Working…</div>}{content}</main></div>{detail&&<Drawer id={detail} ctx={ctx} close={()=>setDetail(undefined)}/>}</div>
}
createRoot(document.getElementById('root')!).render(<App/>)

