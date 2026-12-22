export interface StoreProduct {
  id: number;
  name: string;
  category: string;
  priceZar: number;
  originalPriceZar?: number;
}

export const storeProducts: StoreProduct[] = [
  {
    id: 1,
    name: "Ma Se Kind Classic Tee",
    category: "tshirts",
    priceZar: 290,
  },
  {
    id: 2,
    name: "Ma Se Kind Classic Hoodie",
    category: "hoodies",
    priceZar: 390,
  },
  {
    id: 3,
    name: "Ma Se Kind Classic Cap",
    category: "caps",
    priceZar: 150,
  },
  {
    id: 4,
    name: "MSK Kiddie Tee",
    category: "tshirts",
    priceZar: 190,
  },
  {
    id: 5,
    name: "Sweater Collection",
    category: "limited",
    priceZar: 249,
    originalPriceZar: 299,
  },
  {
    id: 6,
    name: "Founder's Edition Tee",
    category: "limited",
    priceZar: 499,
  },
];
