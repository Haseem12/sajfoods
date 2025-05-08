
import type { Product, Customer, Sale, Invoice, SaleItem, LedgerAccount, PriceTier } from '@/types';
import { defaultCompanyDetails, ledgerAccountTypes } from '@/types'; // Import ledgerAccountTypes
import { parseAccountCodeDetails } from '@/lib/utils';

const today = new Date();
const oneWeekAgo = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 7);
const twoWeeksAgo = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 14);
const oneMonthAgo = new Date(today.getFullYear(), today.getMonth() -1, today.getDate());


export const mockProducts: Product[] = [
  {
    id: 'prod_1',
    name: 'Classic Vanilla Yogurt',
    description: 'Rich and creamy vanilla flavored yogurt.',
    price: 1700.00, // Default/Standard price
    priceTiers: [
      { priceLevel: 'EX', price: 1500.00 },
      { priceLevel: 'RETAILER', price: 1600.00 },
      { priceLevel: 'DISTRI', price: 1400.00 },
    ],
    category: 'Greek Yogurt',
    sku: 'VAN001',
    stock: 150,
    imageUrl: 'https://picsum.photos/seed/vanilla/200/200',
    createdAt: twoWeeksAgo,
    updatedAt: oneWeekAgo,
  },
  {
    id: 'prod_2',
    name: 'Strawberry Bliss Yogurt',
    description: 'Sweet strawberries blended into smooth yogurt.',
    price: 2000.00, // Default/Standard price
    priceTiers: [
      { priceLevel: 'EX', price: 1800.00 },
      { priceLevel: 'RETAILER', price: 1900.00 },
      { priceLevel: 'DISTRI', price: 1700.00 },
    ],
    category: 'Fruit Yogurt',
    sku: 'STR002',
    stock: 200,
    imageUrl: 'https://picsum.photos/seed/strawberry/200/200',
    createdAt: twoWeeksAgo,
    updatedAt: today,
  },
  {
    id: 'prod_3',
    name: 'Plain Natural Yogurt',
    description: 'Unsweetened, natural yogurt, perfect for toppings.',
    price: 1400.00, // Default/Standard price
    priceTiers: [
      { priceLevel: 'EX', price: 1200.00 },
      { priceLevel: 'RETAILER', price: 1300.00 },
      { priceLevel: 'DISTRI', price: 1100.00 },
    ],
    category: 'Plain Yogurt',
    sku: 'PLN003',
    stock: 120,
    imageUrl: 'https://picsum.photos/seed/plain/200/200',
    createdAt: oneWeekAgo,
    updatedAt: oneWeekAgo,
  },
  {
    id: 'prod_4',
    name: 'Blueberry Burst Drinking Yogurt',
    description: 'Refreshing blueberry flavored drinking yogurt.',
    price: 1100.00, // Default/Standard price
    priceTiers: [
      { priceLevel: 'EX', price: 950.00 },
      { priceLevel: 'RETAILER', price: 1000.00 },
      { priceLevel: 'DISTRI', price: 900.00 },
    ],
    category: 'Drinking Yogurt',
    sku: 'BLU004',
    stock: 300,
    createdAt: today,
    updatedAt: today,
  },
];

// Mock customers now can be directly from LedgerAccounts or a simplified version
// For simplicity, let's assume invoices will select from LedgerAccounts directly.
// The existing mockCustomers can be kept for other potential uses or phased out for invoicing.
export const mockCustomers: Customer[] = [
  {
    id: 'cust_1', // This ID could map to a LedgerAccount ID if needed
    name: 'Alice Wonderland (Retail)',
    email: 'alice@example.com',
    phone: '555-0101',
    address: '123 Rabbit Hole Lane',
    createdAt: twoWeeksAgo,
  },
  {
    id: 'cust_2',
    name: 'Bob The Builder (Distributor)',
    email: 'bob@example.com',
    phone: '555-0102',
    address: '456 Fixit Ave',
    createdAt: oneWeekAgo,
  },
];


const saleItems1: SaleItem[] = [
  { productId: 'prod_1', productName: 'Classic Vanilla Yogurt', quantity: 2, unitPrice: 1600.00, totalPrice: 3200.00 }, // Assuming RETAILER price for ledger_2
  { productId: 'prod_2', productName: 'Strawberry Bliss Yogurt', quantity: 1, unitPrice: 1900.00, totalPrice: 1900.00 }, // Assuming RETAILER price for ledger_2
];

const saleItems2: SaleItem[] = [
  { productId: 'prod_3', productName: 'Plain Natural Yogurt', quantity: 5, unitPrice: 1100.00, totalPrice: 5500.00 }, // Assuming DISTRI price for ledger_3
];

export const mockSales: Sale[] = [
  {
    id: 'sale_1',
    saleDate: oneWeekAgo,
    customer: {
      id: 'ledger_2', // Good Foods Retail
      name: 'Good Foods Retail',
      priceLevel: 'RETAILER',
    },
    items: saleItems1,
    subTotal: saleItems1.reduce((sum, item) => sum + item.totalPrice, 0),
    totalAmount: saleItems1.reduce((sum, item) => sum + item.totalPrice, 0), 
    paymentMethod: 'Card',
    status: 'Completed',
    createdAt: oneWeekAgo,
    updatedAt: oneWeekAgo,
  },
  {
    id: 'sale_2',
    saleDate: today,
    customer: {
      id: 'ledger_3', // Regional Distributors Inc.
      name: 'Regional Distributors Inc.',
      priceLevel: 'DISTRI',
    },
    items: saleItems2,
    subTotal: saleItems2.reduce((sum, item) => sum + item.totalPrice, 0),
    totalAmount: saleItems2.reduce((sum, item) => sum + item.totalPrice, 0),
    paymentMethod: 'Cash',
    status: 'Pending',
    createdAt: today,
    updatedAt: today,
  },
];

export const mockInvoices: Invoice[] = [
  {
    id: 'inv_1',
    saleId: 'sale_1',
    invoiceNumber: 'INV-2024-001',
    issueDate: oneWeekAgo,
    dueDate: new Date(oneWeekAgo.getTime() + 15 * 24 * 60 * 60 * 1000), 
    customer: { // Customer details for the invoice
      id: 'ledger_2', // Example: Alice might be linked to this ledger account
      name: 'Good Foods Retail', // This is from ledger_2
      email: 'goodfoods@example.com',
      address: '456 Retail Rd, Shopsville',
      priceLevel: 'RETAILER', // Price level used for this invoice
    },
    items: saleItems1.map(item => ({...item, unitPrice: mockProducts.find(p=>p.id===item.productId)?.priceTiers?.find(t=>t.priceLevel==='RETAILER')?.price || item.unitPrice })).map(item => ({...item, totalPrice: item.unitPrice * item.quantity})),
    subTotal: saleItems1.map(item => ({...item, unitPrice: mockProducts.find(p=>p.id===item.productId)?.priceTiers?.find(t=>t.priceLevel==='RETAILER')?.price || item.unitPrice })).map(item => ({...item, totalPrice: item.unitPrice * item.quantity})).reduce((sum, item) => sum + item.totalPrice, 0),
    totalAmount: saleItems1.map(item => ({...item, unitPrice: mockProducts.find(p=>p.id===item.productId)?.priceTiers?.find(t=>t.priceLevel==='RETAILER')?.price || item.unitPrice })).map(item => ({...item, totalPrice: item.unitPrice * item.quantity})).reduce((sum, item) => sum + item.totalPrice, 0),
    status: 'Sent',
    companyDetails: defaultCompanyDetails,
    createdAt: oneWeekAgo,
  },
   {
    id: 'inv_2',
    saleId: 'sale_2',
    invoiceNumber: 'INV-2024-002',
    issueDate: today,
    dueDate: new Date(today.getTime() + 15 * 24 * 60 * 60 * 1000),
    customer: {
      id: 'ledger_3', // Example: Bob might be linked to this ledger account
      name: 'Regional Distributors Inc.', // This is from ledger_3
      email: 'distributors@example.com',
      address: '789 Supply Ave, Distro Hub',
      priceLevel: 'DISTRI', // Price level used for this invoice
    },
    items: saleItems2.map(item => ({...item, unitPrice: mockProducts.find(p=>p.id===item.productId)?.priceTiers?.find(t=>t.priceLevel==='DISTRI')?.price || item.unitPrice })).map(item => ({...item, totalPrice: item.unitPrice * item.quantity})),
    subTotal: saleItems2.map(item => ({...item, unitPrice: mockProducts.find(p=>p.id===item.productId)?.priceTiers?.find(t=>t.priceLevel==='DISTRI')?.price || item.unitPrice })).map(item => ({...item, totalPrice: item.unitPrice * item.quantity})).reduce((sum, item) => sum + item.totalPrice, 0),
    discountAmount: 500.00, 
    taxAmount: saleItems2.map(item => ({...item, unitPrice: mockProducts.find(p=>p.id===item.productId)?.priceTiers?.find(t=>t.priceLevel==='DISTRI')?.price || item.unitPrice })).map(item => ({...item, totalPrice: item.unitPrice * item.quantity})).reduce((sum, item) => sum + item.totalPrice, 0) * 0.075,
    totalAmount: (saleItems2.map(item => ({...item, unitPrice: mockProducts.find(p=>p.id===item.productId)?.priceTiers?.find(t=>t.priceLevel==='DISTRI')?.price || item.unitPrice })).map(item => ({...item, totalPrice: item.unitPrice * item.quantity})).reduce((sum, item) => sum + item.totalPrice, 0)) - 500.00 + (saleItems2.map(item => ({...item, unitPrice: mockProducts.find(p=>p.id===item.productId)?.priceTiers?.find(t=>t.priceLevel==='DISTRI')?.price || item.unitPrice })).map(item => ({...item, totalPrice: item.unitPrice * item.quantity})).reduce((sum, item) => sum + item.totalPrice, 0) * 0.075),
    status: 'Draft',
    notes: 'Special discount applied.',
    companyDetails: defaultCompanyDetails,
    createdAt: today,
  },
];


const createLedgerAccount = (id: string, accountCode: string, creditPeriod: number, creditLimit: number, name: string, address: string, phone: string, accountType: LedgerAccount['accountType'], bankDetails: string, createdAt: Date, updatedAt: Date): LedgerAccount => {
  const { priceLevel, zone } = parseAccountCodeDetails(accountCode);
  return {
    id,
    accountCode,
    priceLevel, // This is crucial for linking to Product.priceTiers
    zone,
    creditPeriod,
    creditLimit,
    name,
    address,
    phone,
    accountType,
    bankDetails,
    createdAt,
    updatedAt,
  };
};

export let mockLedgerAccounts: LedgerAccount[] = [
  createLedgerAccount('ledger_1', 'B1-EX-F/DLR', 30, 10000000, 'John Doe (Sales Rep)', '123 Sales St, Market City', '555-1111', 'Sales Rep', 'Main Street Bank', oneMonthAgo, oneWeekAgo), // priceLevel: EX
  createLedgerAccount('ledger_2', 'R-RETAILER-Z1/RTL', 15, 5000000, 'Good Foods Retail', '456 Retail Rd, Shopsville', '555-2222', 'Premium Product', 'Commerce Bank', twoWeeksAgo, today), // priceLevel: RETAILER
  createLedgerAccount('ledger_3', 'Z-DISTRIZ2/RTL', 45, 25000000, 'Regional Distributors Inc.', '789 Supply Ave, Distro Hub', '555-3333', 'Standard Product', 'National Bank', oneWeekAgo, today), // priceLevel: DISTRI
  createLedgerAccount('ledger_4', 'B3-Z3/DLR', 60, 15000000, 'Yogurt Land Dealer (EX)', '101 Dairy Dr, Zone 3 City', '555-4444', 'Sales Rep', 'Local Credit Union', today, today), // Assuming DLR maps to EX or some other defined priceLevel
  createLedgerAccount('ledger_5', 'AZ-Z1/DISTRI', 30, 20000000, 'Arizona Best Distribution', '202 Desert Way, AZ Town', '555-5555', 'Standard Product', 'State Bank of AZ', oneMonthAgo, today), // priceLevel: DISTRI
];

// Helper to get product price based on customer's price level
export const getProductPriceForCustomer = (product: Product, customerPriceLevel: string): number => {
  const tieredPrice = product.priceTiers?.find(tier => tier.priceLevel === customerPriceLevel);
  return tieredPrice ? tieredPrice.price : product.price; // Fallback to default price
};

