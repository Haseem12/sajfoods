
"use client";

import React, { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { ArrowLeft, Printer, Edit, Truck, User, RefreshCw, Trash2 } from 'lucide-react';
import type { PurchaseOrder, PurchaseItem } from '@/types';
import { defaultCompanyDetails } from '@/types'; 
import { format } from 'date-fns';
import { cn } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";


export default function PurchaseOrderDetailPage() {
  const params = useParams();
  const router = useRouter();
  const { toast } = useToast();
  const [purchaseOrder, setPurchaseOrder] = useState<PurchaseOrder | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isReceiving, setIsReceiving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const poId = params.id as string;

  useEffect(() => {
    if (poId) {
      setIsLoading(true);
      setError(null);
      fetch(`https://sajfoods.net/busa-api/database/get_purchase_order.php?id=${poId}`)
        .then(async res => {
          if (!res.ok) {
            const errorText = await res.text().catch(() => "Failed to read error from server.");
            throw new Error(`HTTP error! status: ${res.status} - ${errorText}`);
          }
          return res.json();
        })
        .then(data => {
          if (data.success && data.data) {
             const fetchedPO = {
              ...data.data,
              orderDate: new Date(data.data.orderDate),
              expectedDeliveryDate: data.data.expectedDeliveryDate ? new Date(data.data.expectedDeliveryDate) : undefined,
              createdAt: data.data.createdAt ? new Date(data.data.createdAt) : new Date(),
              updatedAt: data.data.updatedAt ? new Date(data.data.updatedAt) : new Date(),
              items: Array.isArray(data.data.items) ? data.data.items : [], // Ensure items is an array
              supplier: data.data.supplier || {id: data.data.supplierId, name: data.data.supplierName || 'Unknown Supplier'} // Handle supplier object
            };
            setPurchaseOrder(fetchedPO);
          } else {
            setError(data.message || "Failed to fetch PO details.");
          }
        })
        .catch(err => {
            setError(err.message || "Error fetching PO.");
            toast({title: "Error", description: `Failed to load PO: ${err.message}`, variant: "destructive"});
        })
        .finally(() => setIsLoading(false));
    }
  }, [poId, toast]);
  
  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-NG', { style: 'currency', currency: 'NGN' }).format(amount);
  };

  const getStatusBadgeVariant = (status: PurchaseOrder['status']): "default" | "secondary" | "destructive" | "outline" => {
    switch (status) {
      case 'Received': return 'default'; 
      case 'Ordered': return 'secondary'; 
      case 'Draft': return 'outline'; 
      case 'Partially Received': return 'outline'; 
      case 'Cancelled': return 'destructive'; 
      default: return 'outline';
    }
  };

  const handleReceiveItems = async () => {
    if (!purchaseOrder) return;
    setIsReceiving(true);
    try {
      // This endpoint should update PO status AND raw material stock
      const response = await fetch('https://sajfoods.net/busa-api/database/receive_purchase_order_items.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ purchaseOrderId: purchaseOrder.id }),
      });
      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Server error marking PO as received: ${errorText}`);
      }
      const result = await response.json();
      if (result.success) {
        setPurchaseOrder(prev => prev ? ({ ...prev, status: 'Received', updatedAt: new Date() }) : null);
        toast({ title: "Items Received", description: `PO ${purchaseOrder.poNumber} marked as received and stock updated.`});
      } else {
        throw new Error(result.message || "Failed to mark PO as received.");
      }
    } catch (error: any) {
      toast({ title: "Error Receiving Items", description: error.message, variant: "destructive" });
    } finally {
      setIsReceiving(false);
    }
  };
  /*
  PHP SCRIPT: receive_purchase_order_items.php
  <?php
  // header("Access-Control-Allow-Origin: *"); ... (all CORS)
  // header("Content-Type: application/json");
  // ... (database connection $conn) ...
  // $data = json_decode(file_get_contents("php://input"));
  // if (!isset($data->purchaseOrderId)) { echo json_encode(["success" => false, "message" => "PO ID required"]); exit; }
  // $poId = $data->purchaseOrderId;
  //
  // $conn->begin_transaction();
  // try {
  //   // 1. Fetch items for the PO
  //   $stmtItems = $conn->prepare("SELECT productId, quantity FROM purchase_items WHERE purchaseOrderId = ?");
  //   $stmtItems->bind_param("s", $poId);
  //   $stmtItems->execute();
  //   $resultItems = $stmtItems->get_result();
  //   $items = [];
  //   while($row = $resultItems->fetch_assoc()) { $items[] = $row; }
  //   $stmtItems->close();
  //   if (empty($items)) { throw new Exception("No items found for this PO or PO already processed."); }
  //
  //   // 2. Update raw_material stock for each item
  //   $stmtUpdateStock = $conn->prepare("UPDATE raw_materials SET stock = stock + ? WHERE id = ?");
  //   foreach ($items as $item) {
  //       $stmtUpdateStock->bind_param("ds", $item['quantity'], $item['productId']); // Assuming quantity can be decimal
  //       if (!$stmtUpdateStock->execute()) throw new Exception("Stock update failed for material " . $item['productId']);
  //   }
  //   $stmtUpdateStock->close();
  //
  //   // 3. Update PO status to 'Received'
  //   $stmtUpdatePO = $conn->prepare("UPDATE purchase_orders SET status = 'Received', updatedAt = NOW() WHERE id = ?");
  //   $stmtUpdatePO->bind_param("s", $poId);
  //   if (!$stmtUpdatePO->execute()) throw new Exception("Failed to update PO status.");
  //   $stmtUpdatePO->close();
  //
  //   $conn->commit();
  //   echo json_encode(["success" => true, "message" => "PO items received and stock updated."]);
  // } catch (Exception $e) {
  //   $conn->rollback();
  //   error_log("Receive PO Items Failed: " . $e->getMessage());
  //   echo json_encode(["success" => false, "message" => $e->getMessage()]);
  // }
  // $conn->close();
  ?>
  */

  const handleDeletePurchaseOrder = async () => {
    if (!purchaseOrder) return;
    try {
      const response = await fetch('https://sajfoods.net/busa-api/database/delete_purchase_order.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: purchaseOrder.id }),
      });
      const result = await response.json();
      if (result.success) {
        toast({ title: "Purchase Order Deleted", description: `PO "${purchaseOrder.poNumber}" has been removed.`});
        router.push('/purchases');
      } else {
        throw new Error(result.message || "Failed to delete PO from server.");
      }
    } catch (error: any) {
      toast({ title: "Delete Failed", description: error.message, variant: "destructive" });
    }
  };

  if (isLoading) {
    return <div className="flex items-center justify-center h-full"><RefreshCw className="h-8 w-8 animate-spin mr-2" /> Loading purchase order details...</div>;
  }

  if (error) {
    return (
       <div className="flex flex-col items-center justify-center h-full">
        <p className="text-destructive mb-4">Error: {error}</p>
        <Link href="/purchases" passHref><Button variant="outline"><ArrowLeft className="mr-2 h-4 w-4" /> Back to Purchase Orders</Button></Link>
      </div>
    );
  }
  
  if (!purchaseOrder) {
    return (
       <div className="flex flex-col items-center justify-center h-full">
        <p className="mb-4">Purchase Order not found.</p>
        <Link href="/purchases" passHref><Button variant="outline"><ArrowLeft className="mr-2 h-4 w-4" /> Back to Purchase Orders</Button></Link>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto p-4 sm:p-6 lg:p-8">
      <div className="flex items-center justify-between mb-6">
        <Link href="/purchases" passHref>
          <Button variant="outline" size="icon" className="h-8 w-8">
            <ArrowLeft className="h-4 w-4" />
            <span className="sr-only">Back to Purchase Orders</span>
          </Button>
        </Link>
        <div className="flex gap-2">
          <Link href={`/purchases/${purchaseOrder.id}/edit`} passHref>
            <Button variant="outline"><Edit className="mr-2 h-4 w-4" /> Edit</Button>
          </Link>
          {/* <Button variant="outline"><Printer className="mr-2 h-4 w-4" /> Print</Button> */}
           {(purchaseOrder.status === 'Ordered' || purchaseOrder.status === 'Partially Received') && (
            <Button onClick={handleReceiveItems} disabled={isReceiving}>
              {isReceiving ? <RefreshCw className="mr-2 h-4 w-4 animate-spin"/> : <Truck className="mr-2 h-4 w-4" />}
              {isReceiving ? 'Processing...' : 'Mark as Received'}
            </Button>
          )}
           <AlertDialog>
            <AlertDialogTrigger asChild><Button variant="destructive"><Trash2 className="mr-2 h-4 w-4" /> Delete</Button></AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader><AlertDialogTitle>Are you sure?</AlertDialogTitle><AlertDialogDescription>This will permanently delete PO "{purchaseOrder.poNumber}". This action cannot be undone and will not adjust stock if items were already received.</AlertDialogDescription></AlertDialogHeader>
              <AlertDialogFooter><AlertDialogCancel>Cancel</AlertDialogCancel><AlertDialogAction onClick={handleDeletePurchaseOrder}>Delete</AlertDialogAction></AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      </div>

      <Card className="w-full shadow-lg">
        <CardHeader className="bg-muted/50 p-6">
          <div className="flex justify-between items-start">
            <div>
              <h1 className="text-2xl font-bold">Purchase Order {purchaseOrder.poNumber}</h1>
              <Badge variant={getStatusBadgeVariant(purchaseOrder.status)} className="mt-1">{purchaseOrder.status}</Badge>
            </div>
            <div className="text-right">
              <p className="font-semibold">{defaultCompanyDetails.name}</p>
              <p className="text-sm text-muted-foreground">{defaultCompanyDetails.address}</p>
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-6">
          <div className="grid md:grid-cols-2 gap-6 mb-8">
            <div>
              <h3 className="text-lg font-semibold mb-2 text-primary">Supplier Details:</h3>
              <Link href={`/ledger-accounts/${purchaseOrder.supplier.id}`} passHref>
                <Button variant="link" className="p-0 h-auto text-base font-medium text-primary hover:underline">
                 <User className="mr-2 h-4 w-4" /> {purchaseOrder.supplier.name}
                </Button>
              </Link>
            </div>
            <div className="text-right md:text-left">
              <p><span className="font-semibold">Order Date:</span> {format(new Date(purchaseOrder.orderDate), 'PPP')}</p>
              {purchaseOrder.expectedDeliveryDate && 
                <p><span className="font-semibold">Expected Delivery:</span> {format(new Date(purchaseOrder.expectedDeliveryDate), 'PPP')}</p>
              }
            </div>
          </div>

          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Item</TableHead>
                <TableHead className="text-center">Quantity</TableHead>
                <TableHead className="text-center">Unit</TableHead>
                <TableHead className="text-right">Unit Cost</TableHead>
                <TableHead className="text-right">Total Cost</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {purchaseOrder.items.map((item, index) => (
                <TableRow key={`${item.productId}-${index}`}>
                  <TableCell>{item.productName}</TableCell>
                  <TableCell className="text-center">{item.quantity}</TableCell>
                  <TableCell className="text-center">{item.unitOfMeasure}</TableCell>
                  <TableCell className="text-right">{formatCurrency(item.unitCost)}</TableCell>
                  <TableCell className="text-right">{formatCurrency(item.totalCost)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>

          <div className="mt-6 flex justify-end">
            <div className="w-full max-w-xs space-y-2">
              <div className="flex justify-between">
                <span>Subtotal:</span>
                <span>{formatCurrency(purchaseOrder.subTotal)}</span>
              </div>
              {purchaseOrder.shippingCost && purchaseOrder.shippingCost > 0 && (
                <div className="flex justify-between">
                  <span>Shipping Cost:</span>
                  <span>{formatCurrency(purchaseOrder.shippingCost)}</span>
                </div>
              )}
              {purchaseOrder.otherCharges && purchaseOrder.otherCharges > 0 && (
                <div className="flex justify-between">
                  <span>Other Charges:</span>
                  <span>{formatCurrency(purchaseOrder.otherCharges)}</span>
                </div>
              )}
              <div className="flex justify-between font-bold text-lg border-t pt-2 mt-2">
                <span>Total Cost:</span>
                <span>{formatCurrency(purchaseOrder.totalCost)}</span>
              </div>
            </div>
          </div>
          
          {purchaseOrder.notes && (
            <div className="mt-8 border-t pt-4">
              <h4 className="font-semibold mb-1">Notes:</h4>
              <p className="text-sm text-muted-foreground">{purchaseOrder.notes}</p>
            </div>
          )}

        </CardContent>
        <CardFooter className="bg-muted/50 p-6 text-center text-xs text-muted-foreground">
          <p>Please ensure items are delivered by the expected date. Contact us for any discrepancies.</p>
        </CardFooter>
      </Card>
    </div>
  );
}

    