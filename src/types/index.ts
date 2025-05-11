
export interface PriceTier {
  priceLevel: string; // e.g., 'B1-EX-F/DLR', 'R-RETAILER-Z1/RTL'
  price: number; // Price in NGN for this tier
}

// Define specific price levels for dropdown using the new complex codes
export const priceLevelOptions: string[] = [
  'B1-EX-F/DLR',
  'R-RETAILER-Z1/RTL',
  'Z-DISTRIZ2/RTL',
  'B3-Z3/DLR',
  'AZ-Z1/DISTRI',
  'CUST-STD-Z1/GEN', // Standard Customer Zone 1 (Example for non-tiered specific products)
  'CUST-PREM-Z2/SPEC', // Premium Customer Zone 2 (Example)
  'DEFAULT', // A general default if no specific tier matches
];


// Categories for Finished Goods (Products)
export type ProductCategory =
  | 'Plain Yogurt' | 'Greek Yogurt' | 'Fruit Yogurt'
  | 'Drinking Yogurt' | 'Frozen Yogurt' | 'Organic Yogurt' | 'Non-Dairy Yogurt' | 'Other Finished Good'
  | 'Additives' | 'Banana Flavor' | 'Chocolate Flavor' | 'Cold Room Item' | 'Culture'
  | 'Electrical Material' | 'Emulsions' | 'Fuel' | 'Mango Flavor' | 'Mechanical Material'
  | 'Milk Product' | 'Orange Flavor' | 'Pineapple Flavor' | 'Preservatives' | 'Strawberry Flavor'
  | 'Sugar Product' | 'Support Material' | 'Sweetener' | 'Thickeners';

export const productCategories: ProductCategory[] = [
  'Plain Yogurt', 'Greek Yogurt', 'Fruit Yogurt',
  'Drinking Yogurt', 'Frozen Yogurt', 'Organic Yogurt', 'Non-Dairy Yogurt', 'Other Finished Good',
  'Additives', 'Banana Flavor', 'Chocolate Flavor', 'Cold Room Item', 'Culture',
  'Electrical Material', 'Emulsions', 'Fuel', 'Mango Flavor', 'Mechanical Material',
  'Milk Product', 'Orange Flavor', 'Pineapple Flavor', 'Preservatives', 'Strawberry Flavor',
  'Sugar Product', 'Support Material', 'Sweetener', 'Thickeners'
];

// Categories for Raw Materials / Inventory Items
export type RawMaterialCategory =
  | 'Milk Inputs' | 'Sweeteners' | 'Packaging' | 'Cultures' | 'Flavors & Additives'
  | 'Preservatives' | 'Cleaning Supplies' | 'Maintenance Parts' | 'Office Supplies' | 'Other Supplies';

export const rawMaterialCategories: RawMaterialCategory[] = [
  'Milk Inputs', 'Sweeteners', 'Packaging', 'Cultures', 'Flavors & Additives',
  'Preservatives', 'Cleaning Supplies', 'Maintenance Parts', 'Office Supplies', 'Other Supplies'
];

export type UnitOfMeasure = 'PCS' | 'Litres' | 'KG' | 'Grams' | 'Pack' | 'Sachet' | 'Unit' | 'Carton' | 'Bag' | 'Other';
export const unitsOfMeasure: UnitOfMeasure[] = ['PCS', 'Litres', 'KG', 'Grams', 'Pack', 'Sachet', 'Unit', 'Carton', 'Bag', 'Other'];

// Interface for Finished Goods (e.g., Liquid Yogurts)
export interface Product {
  id: string;
  name: string;
  description?: string;
  price: number; // Default/Standard Sales Price in NGN
  costPrice?: number; // Cost price in NGN (optional, might be calculated)
  priceTiers?: PriceTier[]; // Specific prices for different customer price levels (account codes)
  productCategory: ProductCategory;
  alternateUnits?: string; // e.g., "Carton (12 PCS)"
  pcsPerUnit?: number; // e.g., 12 if alternateUnits is "Carton (12 PCS)"
  unitOfMeasure: UnitOfMeasure; // Primary unit for selling/pricing
  litres?: number; // Only applicable if unitOfMeasure is 'Litres' or for conversion
  sku: string;
  stock: number; // Current stock of this finished product
  lowStockThreshold?: number;
  imageUrl?: string;
  createdAt: Date;
  updatedAt: Date;
}

// Interface for Raw Materials / Store Items
export interface RawMaterial {
  id: string;
  name: string;
  description?: string;
  category: RawMaterialCategory;
  sku: string;
  unitOfMeasure: UnitOfMeasure; // Primary unit for stocking/purchasing
  litres?: number; // If primary unit is Litres or for content information
  stock: number; // Current stock of this raw material
  costPrice: number; // Purchase cost in NGN
  lowStockThreshold?: number;
  imageUrl?: string;
  supplierId?: string; // Optional: link to a preferred supplier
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
  unitOfMeasure?: UnitOfMeasure; // Added for context
}

export interface Sale {
  id: string;
  invoiceId?: string; // Optional: link to the generated invoice
  saleDate: Date;
  customer: {
    id: string; // LedgerAccount ID
    name: string;
    priceLevel: string; // LedgerAccount.priceLevel (which is now the account code)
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
  customer: {
    id: string; // This should ideally be LedgerAccount ID
    name: string;
    email?: string;
    address?: string;
    priceLevel?: string; // Store the price level (account code) used for this invoice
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
  updatedAt?: Date;
}

export const defaultCompanyDetails = {
  name: "SAJ Foods Database",
  address: "123 Dairy Lane, Creamville, YK 54321, Nigeria",
  phone: "+234 800 123 4567",
  email: "billing@sajfoods.com.ng",
  logoUrl: "https://picsum.photos/seed/logo_saj/150/50",
};

export type LedgerAccountType = 'Premium Product' | 'Sales Rep' | 'Standard Product' | 'Supplier' | 'Customer' | 'Bank' | 'Expense' | 'Income' | 'Asset' | 'Liability' | 'Equity';

export const ledgerAccountTypes: LedgerAccountType[] = ['Premium Product', 'Sales Rep', 'Standard Product', 'Supplier', 'Customer', 'Bank', 'Expense', 'Income', 'Asset', 'Liability', 'Equity'];


export interface LedgerAccount {
  id: string;
  accountCode: string; // e.g., 'B1-EX-F/DLR'
  priceLevel: string; // This will be the same as accountCode, representing the pricing category
  zone: string; // e.g., 'B1', 'Z1'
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

export type BankName = 
  | 'Access Bank' | 'FCMB' | 'Fidelity Bank' | 'First Bank' | 'GT Bank' 
  | 'Jaiz Bank' | 'Jaiz Premium' | 'Money Point' | 'M.P Abuja' | 'M.P Adarji' 
  | 'M.P Bauchi' | 'M.P Isah' | 'M.P Isah 2' | 'M.P Kano' | 'M.P Lawal' 
  | 'M.P Nura' | 'M.P Ondo/Akure' | 'Other';

export const bankNames: BankName[] = [
  'Access Bank', 'FCMB', 'Fidelity Bank', 'First Bank', 'GT Bank',
  'Jaiz Bank', 'Jaiz Premium', 'Money Point', 'M.P Abuja', 'M.P Adarji',
  'M.P Bauchi', 'M.P Isah', 'M.P Isah 2', 'M.P Kano', 'M.P Lawal',
  'M.P Nura', 'M.P Ondo/Akure', 'Other'
];

export interface Receipt {
  id: string;
  receiptNumber: string;
  receiptDate: Date;
  ledgerAccountId: string;
  ledgerAccountName: string; // Denormalized for easier display
  amountReceived: number; // Amount in NGN
  paymentMethod: ReceiptPaymentMethod;
  bankName?: BankName; // Optional bank name
  referenceNumber?: string; // e.g., Cheque number, transfer ID
  notes?: string;
  createdAt: Date;
  updatedAt: Date;
}

// Purchasing related types
export interface PurchaseItem {
  productId: string; // This ID now refers to RawMaterial ID
  productName: string; // Name of the RawMaterial
  quantity: number;
  unitCost: number; // Cost in NGN
  totalCost: number; // Cost in NGN
  unitOfMeasure?: UnitOfMeasure; // Added for context
}

export type PurchaseOrderStatus = 'Draft' | 'Ordered' | 'Partially Received' | 'Received' | 'Cancelled';
export const purchaseOrderStatuses: PurchaseOrderStatus[] = ['Draft', 'Ordered', 'Partially Received', 'Received', 'Cancelled'];


export interface PurchaseOrder {
  id: string;
  poNumber: string;
  orderDate: Date;
  expectedDeliveryDate?: Date;
  supplier: {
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

// Credit Note related types
export type CreditNoteReason = 
  | 'Travel Expense Reimbursement'
  | 'Returned Goods'
  | 'Damages'
  | 'Service Credit/Discount'
  | 'Error Correction'
  | 'Sales Rep Commission'
  | 'Other Expense Reimbursement'
  | 'Write Off'
  | 'Debt to be Credited'
  | 'Other';

export const creditNoteReasons: CreditNoteReason[] = [
  'Travel Expense Reimbursement',
  'Returned Goods',
  'Damages',
  'Service Credit/Discount',
  'Error Correction',
  'Sales Rep Commission',
  'Other Expense Reimbursement',
  'Write Off',
  'Debt to be Credited',
  'Other',
];

export interface CreditNote {
  id: string;
  creditNoteNumber: string;
  creditNoteDate: Date;
  ledgerAccountId: string;
  ledgerAccountName: string; // Denormalized
  amount: number; // Amount in NGN, always positive
  reason: CreditNoteReason;
  description?: string; // Detailed explanation if needed
  relatedInvoiceId?: string; // Optional: if related to a specific invoice
  items?: SaleItem[]; // Optional: for returned goods
  createdAt: Date;
  updatedAt: Date;
}


// Raw Material Usage Log
export type UsageDepartment = 'Production' | 'Cleaning' | 'Packaging' | 'Maintenance' | 'Office' | 'Wastage' | 'Other';
export const usageDepartments: UsageDepartment[] = ['Production', 'Cleaning', 'Packaging', 'Maintenance', 'Office', 'Wastage', 'Other'];

export interface RawMaterialUsageLog {
  id: string;
  usageNumber: string; // e.g., USE-2024-0001
  rawMaterialId: string;
  rawMaterialName: string; // Denormalized
  quantityUsed: number;
  unitOfMeasure: UnitOfMeasure; // Denormalized from raw material
  department: UsageDepartment;
  usageDate: Date;
  notes?: string;
  recordedBy?: string; // Optional: User ID or name
  createdAt: Date;
}
