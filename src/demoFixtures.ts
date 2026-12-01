import { createDemoListings } from './demoListings.ts'
import { createDemoSales } from './demoSales.ts'
import type { State } from './store'

export function createDemoFixtures(epoch: number): Pick<State, 'items' | 'sales'> {
  const history = createDemoSales(epoch)
  return { items: [...createDemoListings(epoch), ...history.items], sales: history.sales }
}
