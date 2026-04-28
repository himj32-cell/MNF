export const PRICE_PACKAGES = [
  { id: 'woochu_1', count: 1, price: 2500 },
  { id: 'woochu_5', count: 5, price: 9900 },
  { id: 'woochu_10', count: 10, price: 17900 },
  { id: 'woochu_20', count: 20, price: 29900 },
];

// Helper to get coin count by package id
export const getCoinsById = (id) => {
  const pkg = PRICE_PACKAGES.find((p) => p.id === id);
  return pkg ? pkg.count : 0;
};
