import type { Game, Item, Role, State } from './store';

export function createListingPath(game: Game, role: Role): string {
  const wizard = '/dashboard/inventory/add?game=' + game;
  return role === 'guest' ? '/account?next=' + encodeURIComponent(wizard) : wizard;
}

export function publishItem(state: State, id: string, price: number, mode: Item['mode'], slotLimit = 5): State {
  const item = state.items.find(entry => entry.id === id);
  if (state.role === 'guest' || item?.owner !== state.role || item.status !== 'inventory') return state;
  if (state.items.filter(i => i.owner === state.role && i.status === 'listed').length >= slotLimit) return state;
  if (!Number.isFinite(price) || price < 0 || (!price && mode !== 'trade')) return state;
  return { ...state, items: state.items.map(entry => entry.id === id ? { ...entry, price, mode, postedAt: new Date().toISOString(), status: 'listed' } : entry) };
}

export function recordSale(state: State, ids: string[], price: number, kind: 'single' | 'base'): State {
  const sold = state.items.filter(item => ids.includes(item.id));
  if (state.role === 'guest' || !ids.length || ids.length !== sold.length || (kind === 'single' && ids.length !== 1)) return state;
  if (!Number.isFinite(price) || price <= 0 || sold.some(item => item.owner !== state.role || item.status === 'sold' || item.game !== sold[0].game)) return state;
  const sale = { id: crypto.randomUUID(), owner: state.role, itemId: sold[0].id, itemIds: ids, kind, price, date: new Date().toISOString() };
  return { ...state, items: state.items.map(item => ids.includes(item.id) ? { ...item, status: 'sold' } : item), sales: [sale, ...state.sales] };
}
