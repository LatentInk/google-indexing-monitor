import {useEffect, type ButtonHTMLAttributes, type ReactNode} from 'react'
import {flexRender, getCoreRowModel, getPaginationRowModel, getSortedRowModel, useReactTable, type ColumnDef} from '@tanstack/react-table'
import {ChevronLeft, ChevronRight, ChevronsUpDown, Inbox} from 'lucide-react'
import {cva} from 'class-variance-authority'
import {Slot} from '@radix-ui/react-slot'
import {twMerge} from 'tailwind-merge'

const button = cva('button', {variants:{variant:{default:'primary',outline:'button-outline',ghost:'button-ghost'}},defaultVariants:{variant:'outline'}})
export function Button({variant,className,asChild,...props}:ButtonHTMLAttributes<HTMLButtonElement>&{variant?:'default'|'outline'|'ghost',asChild?:boolean}) {
  const Component=asChild?Slot:'button'
  return <Component className={twMerge(button({variant}),className)} {...props}/>
}
export function Badge({children}:{children:ReactNode}) {
  const color = ['Indexed','done','Connected'].includes(String(children)) ? 'green' : ['Not indexed','Error','failed'].includes(String(children)) ? 'red' : ['Excluded','partial','running'].includes(String(children)) ? 'amber' : 'gray'
  return <span className={'badge '+color}>{children}</span>
}
export function Empty({children}:{children:ReactNode}) {
  return <div className="empty"><Inbox size={24}/><span>{children}</span></div>
}
export function DataTable<T>({rows,columns,empty='No results found.',paginate=false,pageSizes}:{rows:T[],columns:ColumnDef<T>[],empty?:string,paginate?:boolean,pageSizes?:readonly number[]}) {
  const table=useReactTable({data:rows,columns,getCoreRowModel:getCoreRowModel(),getSortedRowModel:getSortedRowModel(),getPaginationRowModel:paginate?getPaginationRowModel():undefined,autoResetPageIndex:false,initialState:{pagination:{pageIndex:0,pageSize:pageSizes?.at(-1)??10}}})
  const {pageIndex,pageSize}=table.getState().pagination
  const lastPage=Math.max(0,Math.ceil(rows.length/pageSize)-1)
  useEffect(()=>{
    if(paginate&&pageIndex>lastPage)table.setPageIndex(lastPage)
  },[paginate,pageIndex,lastPage,table])
  return <><div className="table-scroll"><table><thead>{table.getHeaderGroups().map(group=><tr key={group.id}>{group.headers.map(header=><th key={header.id}>{header.column.getCanSort()?<button className="sort" onClick={header.column.getToggleSortingHandler()}>{flexRender(header.column.columnDef.header,header.getContext())}<ChevronsUpDown size={13}/></button>:flexRender(header.column.columnDef.header,header.getContext())}</th>)}</tr>)}</thead><tbody>{table.getRowModel().rows.map(row=><tr key={row.id}>{row.getVisibleCells().map(cell=><td key={cell.id}>{flexRender(cell.column.columnDef.cell,cell.getContext())}</td>)}</tr>)}</tbody></table></div>{!rows.length&&<Empty>{empty}</Empty>}{paginate&&rows.length>0&&<Pager page={Math.min(pageIndex,lastPage)} total={rows.length} size={pageSize} change={table.setPageIndex} sizes={pageSizes} changeSize={size=>{table.setPageSize(size);table.setPageIndex(0)}}/>}</>
}
export function Pager({page,total,size,change,sizes,changeSize}:{page:number,total:number,size:number,change:(n:number)=>void,sizes?:readonly number[],changeSize?:(n:number)=>void}) {
  return <div className="pager"><span>{total ? page*size+1 : 0}–{Math.min((page+1)*size,total)} of {total.toLocaleString()}</span><div className="actions">{sizes&&<label className="inline">Rows per page <select value={size} onChange={e=>changeSize?.(Number(e.target.value))}>{sizes.map(option=><option key={option}>{option}</option>)}</select></label>}<Button aria-label="Previous page" disabled={page===0} onClick={()=>change(page-1)}><ChevronLeft size={16}/></Button><Button aria-label="Next page" disabled={(page+1)*size>=total} onClick={()=>change(page+1)}><ChevronRight size={16}/></Button></div></div>
}
