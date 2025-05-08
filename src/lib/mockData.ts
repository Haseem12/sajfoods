
import type { Product, Customer, Sale, Invoice, SaleItem, LedgerAccount } from '@/types';
import { defaultCompanyDetails } from '@/types';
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
    price: 1500.00, // Updated for Naira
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
    price: 1800.00, // Updated for Naira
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
    price: 1200.00, // Updated for Naira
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
    price: 950.00, // Updated for Naira
    category: 'Drinking Yogurt',
    sku: 'BLU004',
    stock: 300,
    createdAt: today,
    updatedAt: today,
  },
];

export const mockCustomers: Customer[] = [
  {
    id: 'cust_1',
    name: 'Alice Wonderland',
    email: 'alice@example.com',
    phone: '555-0101',
    address: '123 Rabbit Hole Lane',
    createdAt: twoWeeksAgo,
  },
  {
    id: 'cust_2',
    name: 'Bob The Builder',
    email: 'bob@example.com',
    phone: '555-0102',
    address: '456 Fixit Ave',
    createdAt: oneWeekAgo,
  },
  {
    id: 'cust_3',
    name: 'Charlie Brown',
    email: 'charlie@example.com',
    phone: '555-0103',
    createdAt: today,
  },
];

const saleItems1: SaleItem[] = [
  { productId: 'prod_1', productName: 'Classic Vanilla Yogurt', quantity: 2, unitPrice: 1500.00, totalPrice: 3000.00 },
  { productId: 'prod_2', productName: 'Strawberry Bliss Yogurt', quantity: 1, unitPrice: 1800.00, totalPrice: 1800.00 },
];

const saleItems2: SaleItem[] = [
  { productId: 'prod_3', productName: 'Plain Natural Yogurt', quantity: 5, unitPrice: 1200.00, totalPrice: 6000.00 },
];

export const mockSales: Sale[] = [
  {
    id: 'sale_1',
    saleDate: oneWeekAgo,
    customerId: 'cust_1',
    customerName: 'Alice Wonderland',
    items: saleItems1,
    subTotal: saleItems1.reduce((sum, item) => sum + item.totalPrice, 0),
    totalAmount: saleItems1.reduce((sum, item) => sum + item.totalPrice, 0), 
    paymentMethod: 'Card',
    status: 'Completed',
    createdAt: oneWeekAgo,
  },
  {
    id: 'sale_2',
    saleDate: today,
    customerId: 'cust_2',
    customerName: 'Bob The Builder',
    items: saleItems2,
    subTotal: saleItems2.reduce((sum, item) => sum + item.totalPrice, 0),
    totalAmount: saleItems2.reduce((sum, item) => sum + item.totalPrice, 0),
    paymentMethod: 'Cash',
    status: 'Pending',
    createdAt: today,
  },
];

export const mockInvoices: Invoice[] = [
  {
    id: 'inv_1',
    saleId: 'sale_1',
    invoiceNumber: 'INV-2024-001',
    issueDate: oneWeekAgo,
    dueDate: new Date(oneWeekAgo.getTime() + 15 * 24 * 60 * 60 * 1000), 
    customer: {
      id: mockCustomers[0].id,
      name: mockCustomers[0].name,
      email: mockCustomers[0].email,
      address: mockCustomers[0].address,
    },
    items: saleItems1,
    subTotal: saleItems1.reduce((sum, item) => sum + item.totalPrice, 0),
    totalAmount: saleItems1.reduce((sum, item) => sum + item.totalPrice, 0),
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
      id: mockCustomers[1].id,
      name: mockCustomers[1].name,
      email: mockCustomers[1].email,
      address: mockCustomers[1].address,
    },
    items: saleItems2,
    subTotal: saleItems2.reduce((sum, item) => sum + item.totalPrice, 0),
    discountAmount: 500.00, // Example discount
    taxAmount: saleItems2.reduce((sum, item) => sum + item.totalPrice, 0) * 0.075, // Example tax 7.5%
    totalAmount: saleItems2.reduce((sum, item) => sum + item.totalPrice, 0) - 500.00 + (saleItems2.reduce((sum, item) => sum + item.totalPrice, 0) * 0.075),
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
    priceLevel,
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
  createLedgerAccount('ledger_1', 'B1-EX-F/DLR', 30, 10000000, 'John Doe (Sales Rep)', '123 Sales St, Market City', '555-1111', 'Sales Rep', 'Main Street Bank', oneMonthAgo, oneWeekAgo),
  createLedgerAccount('ledger_2', 'R-RETAILER-Z1/RTL', 15, 5000000, 'Good Foods Retail', '456 Retail Rd, Shopsville', '555-2222', 'Premium Product', 'Commerce Bank', twoWeeksAgo, today),
  createLedgerAccount('ledger_3', 'Z-DISTRIZ2/RTL', 45, 25000000, 'Regional Distributors Inc.', '789 Supply Ave, Distro Hub', '555-3333', 'Standard Product', 'National Bank', oneWeekAgo, today),
  createLedgerAccount('ledger_4', 'B3-Z3/DLR', 60, 15000000, 'Yogurt Land Dealer', '101 Dairy Dr, Zone 3 City', '555-4444', 'Sales Rep', 'Local Credit Union', today, today),
  createLedgerAccount('ledger_5', 'AZ-Z1/DISTRI', 30, 20000000, 'Arizona Best Distribution', '202 Desert Way, AZ Town', '555-5555', 'Standard Product', 'State Bank of AZ', oneMonthAgo, today),
];
