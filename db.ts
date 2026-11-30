import Dexie, { type Table } from 'dexie'

export type Income = { id?: number; source: 'barber'|'salary'|'other'; amount: number; date: string; note?: string; description?: string }
export type Expense = { id?: number; amount: number; category: string; date: string; note?: string; description?: string }
export type RentMove = { id?: number; amount: number; date: string; note?: string; kind: 'reserve'|'release'|'payment' }

class FinanceDB extends Dexie {
  incomes!: Table<Income, number>
  expenses!: Table<Expense, number>
  rent!: Table<RentMove, number>
  constructor() {
    super('la3beid-finance')
    this.version(1).stores({
      incomes: '++id, source, date',
      expenses: '++id, category, date',
      rent: '++id, kind, date'
    })
  }
}
export const db = new FinanceDB()
export const today = () => new Date().toISOString().slice(0,10)
export const monthKey = (d = today()) => d.slice(0,7)
export const money = (n: number) => new Intl.NumberFormat('ar-LY',{maximumFractionDigits:2}).format(n) + ' د.ل'
export async function totals() {
  const [incomes, expenses, rent] = await Promise.all([db.incomes.toArray(), db.expenses.toArray(), db.rent.toArray()])
  const income = incomes.reduce((s,x)=>s+x.amount,0)
  const spent = expenses.reduce((s,x)=>s+x.amount,0)
  const reserved = rent.reduce((s,x)=>s+(x.kind==='reserve'?x.amount:x.kind==='release'?-x.amount:-x.amount),0)
  const rentPaid = rent.filter(x=>x.kind==='payment').reduce((s,x)=>s+x.amount,0)
  return {income, spent, reserved: Math.max(0,reserved), rentPaid, available: income-spent-Math.max(0,reserved), total: income-spent}
}