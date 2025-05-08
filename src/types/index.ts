
export interface PriceTier {
  priceLevel: string; // e.g., 'EX', 'RETAILER', 'DISTRI'
  price: number; // Price in NGN for this tier
}

export interface Product {
  id: string;
  name: string;
  description: string;
  price: number; // Default/Standard Price in NGN
  costPrice?: number; // Cost price in NGN
  priceTiers?: PriceTier[]; // Specific prices for different customer price levels
  category: string;
  sku: string;
  stock: number;
  lowStockThreshold?: number; // Optional: for low stock warnings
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
  unitPrice: number; // Price in NGN
  totalPrice: number; // Price in NGN
}

export interface Sale {
  id: string;
  saleDate: Date;
  customer: {
    id: string; // LedgerAccount ID
    name: string;
    priceLevel: string; // To determine product pricing for this sale
  };
  items: SaleItem[];
  subTotal: number; // Amount in NGN
  discountAmount?: number; // Optional discount amount in NGN
  taxAmount?: number; // Optional tax amount in NGN
  totalAmount: number; // Amount in NGN
  paymentMethod: 'Cash' | 'Card' | 'Transfer' | 'Online';
  status: 'Pending' | 'Completed' | 'Cancelled';
  notes?: string;
  createdAt: Date;
  updatedAt?: Date;
}

export interface Invoice {
  id: string;
  saleId?: string;
  invoiceNumber: string;
  issueDate: Date;
  dueDate: Date;
  customer: {
    id: string; // This should ideally be LedgerAccount ID
    name: string;
    email?: string;
    address?: string;
    priceLevel?: string; // Store the price level used for this invoice
  };
  items: SaleItem[];
  subTotal: number; // Amount in NGN
  discountAmount?: number; // Amount in NGN
  taxAmount?: number; // Amount in NGN
  totalAmount: number; // Amount in NGN
  status: 'Draft' | 'Sent' | 'Paid' | 'Overdue' | 'Cancelled';
  notes?: string;
  companyDetails: {
    name: string;
    address: string;
    phone?: string;
    email?: string;
    logoUrl?: string;
  };
  createdAt: Date;
}

export const defaultCompanyDetails = {
  name: "YogurtBooks Inc.",
  address: "123 Dairy Lane, Creamville, YK 54321, Nigeria",
  phone: "+234 800 123 4567",
  email: "billing@yogurtbooks.com.ng",
  logoUrl: "https://picsum.photos/seed/logo/150/50",
};

export type LedgerAccountType = 'Premium Product' | 'Sales Rep' | 'Standard Product' | 'Supplier';

export const ledgerAccountTypes: LedgerAccountType[] = ['Premium Product', 'Sales Rep', 'Standard Product', 'Supplier'];


export interface LedgerAccount {
  id: string;
  accountCode: string;
  priceLevel: string;
  zone: string;
  creditPeriod: number;
  creditLimit: number; // currency in NGN
  name: string;
  address: string;
  phone: string;
  accountType: LedgerAccountType;
  bankDetails: string;
  createdAt: Date;
  updatedAt: Date;
}

export type ReceiptPaymentMethod = 'Cash' | 'Card' | 'Transfer' | 'Online' | 'Cheque';
export const receiptPaymentMethods: ReceiptPaymentMethod[] = ['Cash', 'Card', 'Transfer', 'Online', 'Cheque'];

export interface Receipt {
  id: string;
  receiptNumber: string;
  receiptDate: Date;
  ledgerAccountId: string;
  ledgerAccountName: string; // Denormalized for easier display
  amountReceived: number; // Amount in NGN
  paymentMethod: ReceiptPaymentMethod;
  referenceNumber?: string; // e.g., Cheque number, transfer ID
  notes?: string;
  // invoiceIds?: string[]; // Optional: For linking to specific paid invoices
  createdAt: Date;
  updatedAt: Date;
}

// Purchasing related types
export interface PurchaseItem {
  productId: string;
  productName: string;
  quantity: number;
  unitCost: number; // Cost in NGN
  totalCost: number; // Cost in NGN
}

export type PurchaseOrderStatus = 'Draft' | 'Ordered' | 'Partially Received' | 'Received' | 'Cancelled';
export const purchaseOrderStatuses: PurchaseOrderStatus[] = ['Draft', 'Ordered', 'Partially Received', 'Received', 'Cancelled'];


export interface PurchaseOrder {
  id: string;
  poNumber: string;
  orderDate: Date;
  expectedDeliveryDate?: Date;
  supplier: { // Could be a simplified Supplier reference or full LedgerAccount if using that
    id: string; // LedgerAccount ID of supplier type
    name: string;
  };
  items: PurchaseItem[];
  subTotal: number; // Cost in NGN
  shippingCost?: number;
  otherCharges?: number;
  totalCost: number; // Cost in NGN
  status: PurchaseOrderStatus;
  notes?: string;
  createdAt: Date;
  updatedAt?: Date;
  receivedItems?: PurchaseItem[]; // To track what's been received if partial
}
