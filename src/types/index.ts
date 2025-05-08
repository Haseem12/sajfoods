

export interface Product {
  id: string;
  name: string;
  description: string;
  price: number;
  category: string;
  sku: string;
  stock: number; // Added stock quantity
  imageUrl?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface Customer {
  id: string;
  name: string;
  email?: string;
  phone?: string;
  address?: string;
  createdAt: Date;
}

export interface SaleItem {
  productId: string;
  productName: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
}

export interface Sale {
  id: string;
  saleDate: Date;
  customerId: string;
  customerName: string;
  items: SaleItem[];
  subTotal: number;
  discount?: number; // Optional discount amount
  tax?: number; // Optional tax amount
  totalAmount: number;
  paymentMethod: 'Cash' | 'Card' | 'Transfer' | 'Online';
  status: 'Pending' | 'Completed' | 'Cancelled'; // Sale status
  notes?: string;
  createdAt: Date;
}

export interface Invoice {
  id: string;
  saleId?: string; // Optional if invoice can be created independently
  invoiceNumber: string;
  issueDate: Date;
  dueDate: Date;
  customer: { // Embed customer snapshot
    id: string;
    name: string;
    email?: string;
    address?: string;
  };
  items: SaleItem[];
  subTotal: number;
  discountAmount?: number;
  taxAmount?: number;
  totalAmount: number;
  status: 'Draft' | 'Sent' | 'Paid' | 'Overdue' | 'Cancelled';
  notes?: string;
  companyDetails: {
    name: string;
    address: string;
    phone?: string;
    email?: string;
    logoUrl?: string; // URL to company logo
  };
  createdAt: Date;
}

export const defaultCompanyDetails = {
  name: "YogurtBooks Inc.",
  address: "123 Dairy Lane, Creamville, YK 54321",
  phone: "(555) 123-4567",
  email: "billing@yogurtbooks.com",
  logoUrl: "/placeholder-logo.svg", // Placeholder, you might use next/image
};

export type LedgerAccountType = 'Premium Product' | 'Sales Rep' | 'Standard Product';

export const ledgerAccountTypes: LedgerAccountType[] = ['Premium Product', 'Sales Rep', 'Standard Product'];


export interface LedgerAccount {
  id: string;
  accountCode: string; // e.g. B1-EX-F/DLR
  priceLevel: string; // Derived, e.g. EX
  zone: string; // Derived, e.g. B1
  creditPeriod: number; // in days
  creditLimit: number; // currency
  name: string; // Customer or Sales Rep name
  address: string;
  phone: string;
  accountType: LedgerAccountType;
  bankDetails: string; // Could be 'Bank A', 'Bank B', or a custom typed name
  createdAt: Date;
  updatedAt: Date;
}
