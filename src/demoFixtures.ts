import { createDemoListings } from './demoListings.ts'
import type { State } from './store'

export function createDemoFixtures(epoch: number): Pick<State, 'items' | 'sales'> {
  return { items: createDemoListings(epoch), sales: [] }
}
