
"use client"

import type React from "react"
import { useState, useEffect } from "react"
import { useParams, useRouter } from "next/navigation"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import { ArrowLeft, Edit, Trash2, RefreshCw, Send, AlertTriangle, Printer, Download } from "lucide-react"
import { useToast } from "@/hooks/use-toast"
import type { Invoice } from "@/types"
import { format } from "date-fns"

export default function InvoiceDetailsPage() {
  const params = useParams()
  const [invoice, setInvoice] = useState<Invoice | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const router = useRouter()
  const { toast } = useToast()

  useEffect(() => {
    if (!params.id) return
    const fetchInvoice = async () => {
      setIsLoading(true)
      setError(null)
      try {
        const response = await fetch(
          `https://sajfoods.net/busa-api/database/get_invoice.php?id=${params.id}`
        )
        if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`)
        const data = await response.json()
        if (data.success && data.data) {
          const invoiceData = {
            ...data.data,
            issueDate: new Date(data.data.issueDate),
            dueDate: new Date(data.data.dueDate),
            items: Array.isArray(data.data.items) ? data.data.items : JSON.parse(data.data.items || '[]')
          }
          setInvoice(invoiceData)
        } else {
          setError(data.message || "Invoice not found or invalid response format")
        }
      } catch (err: any) {
        setError(`Failed to fetch invoice: ${err.message}`)
      } finally {
        setIsLoading(false)
      }
    }
    fetchInvoice()
  }, [params.id])

  const handleDeleteInvoice = async () => {
    if (!invoice) return;
    try {
      const response = await fetch("https://sajfoods.net/busa-api/database/delete_invoice.php", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: params.id }),
      })
      const result = await response.json()
      if (result.success) {
        toast({ title: "Invoice Deleted", description: `Invoice "${invoice.invoiceNumber}" has been removed.` })
        router.push("/invoices")
      } else {
        throw new Error(result.message || "Failed to delete invoice.")
      }
    } catch (err: any) {
      toast({ title: "Delete Failed", description: err.message, variant: "destructive" })
    }
  }
  
  const handlePrint = () => {
    window.print();
  };

  const handleDownloadCsv = () => {
    if (!invoice) return;

    let csvContent = "data:text/csv;charset=utf-8,";
    csvContent += "Invoice Details\n";
    csvContent += `Invoice #,${invoice.invoiceNumber}\n`;
    csvContent += `Issue Date,${format(invoice.issueDate, 'yyyy-MM-dd')}\n`;
    csvContent += `Due Date,${format(invoice.dueDate, 'yyyy-MM-dd')}\n`;
    csvContent += `Customer,${invoice.customer.name}\n\n`;
    csvContent += "Item,Quantity,Unit Price,Total Price\n";
    
    invoice.items.forEach(item => {
        csvContent += `"${item.productName}",${item.quantity},${item.unitPrice},${item.totalPrice}\n`;
    });

    csvContent += "\n";
    csvContent += `Subtotal,,,"${invoice.subTotal}"\n`;
    if (invoice.discountAmount) csvContent += `Discount,,,"${invoice.discountAmount}"\n`;
    if (invoice.taxAmount) csvContent += `Tax,,,"${invoice.taxAmount}"\n`;
    csvContent += `Total,,,"${invoice.totalAmount}"\n`;

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `invoice_${invoice.invoiceNumber}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("en-NG", { style: "currency", currency: "NGN" }).format(amount);
  }
  const formatDate = (date: Date | string) => format(new Date(date), "PPP");

  const getStatusBadgeVariant = (status: Invoice["status"]): "default" | "secondary" | "destructive" | "outline" => {
    switch (status) {
      case "Paid": return "default"
      case "Sent": return "secondary"
      case "Draft": return "outline"
      case "Overdue": return "destructive"
      case "Cancelled": return "destructive"
      default: return "outline"
    }
  }

  if (isLoading) return <div className="flex justify-center items-center h-full"><RefreshCw className="h-8 w-8 animate-spin" /></div>
  if (error) return <div className="text-center text-red-500">Error: {error}</div>
  if (!invoice) return <div className="text-center">Invoice not found.</div>

  const hasItems = invoice.items && Array.isArray(invoice.items) && invoice.items.length > 0;

  return (
    <>
      <div id="printable-invoice-area" className="max-w-4xl mx-auto p-4 sm:p-6 lg:p-8">
        <div className="flex justify-between items-center mb-6 print:hidden">
          <Link href="/invoices">
            <Button variant="outline" size="sm"><ArrowLeft className="mr-2 h-4 w-4" />Back</Button>
          </Link>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={handlePrint}><Printer className="mr-2 h-4 w-4" />Print</Button>
            <Button variant="outline" size="sm" onClick={handleDownloadCsv}><Download className="mr-2 h-4 w-4" />Download CSV</Button>
            <Link href={`/invoices/${params.id}/edit`}>
              <Button size="sm"><Edit className="mr-2 h-4 w-4" />Edit</Button>
            </Link>
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button variant="destructive" size="sm"><Trash2 className="mr-2 h-4 w-4" />Delete</Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                  <AlertDialogDescription>This action cannot be undone. This will permanently delete invoice "{invoice.invoiceNumber}".</AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction onClick={handleDeleteInvoice}>Delete</AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </div>
        </div>

        <Card className="w-full shadow-lg print:shadow-none print:border-none">
          <CardHeader className="bg-muted/30 p-6 print:bg-transparent">
            <div className="flex flex-col sm:flex-row justify-between items-start">
              <div>
                <h1 className="text-3xl font-bold text-primary">INVOICE</h1>
                <p className="text-muted-foreground"># {invoice.invoiceNumber}</p>
              </div>
              <div className="text-right mt-4 sm:mt-0">
                <h2 className="text-xl font-semibold">{invoice.companyDetails.name}</h2>
                <p className="text-sm text-muted-foreground">{invoice.companyDetails.address}</p>
                <p className="text-sm text-muted-foreground">{invoice.companyDetails.phone}</p>
                <p className="text-sm text-muted-foreground">{invoice.companyDetails.email}</p>
              </div>
            </div>
          </CardHeader>
          <CardContent className="p-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
              <div>
                <h3 className="text-sm font-semibold text-muted-foreground mb-2">BILL TO</h3>
                <p className="font-bold text-lg">{invoice.customer.name}</p>
                <p className="text-sm text-muted-foreground">{invoice.customer.address}</p>
                <p className="text-sm text-muted-foreground">{invoice.customer.email}</p>
              </div>
              <div className="text-left md:text-right">
                <div className="grid grid-cols-2 gap-2">
                  <span className="font-semibold">Issue Date:</span>
                  <span>{formatDate(invoice.issueDate)}</span>
                  <span className="font-semibold">Due Date:</span>
                  <span>{formatDate(invoice.dueDate)}</span>
                  <span className="font-semibold">Status:</span>
                  <Badge variant={getStatusBadgeVariant(invoice.status)} className="w-fit md:ml-auto">{invoice.status}</Badge>
                </div>
              </div>
            </div>

            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-[50%]">Item</TableHead>
                  <TableHead className="text-right">Quantity</TableHead>
                  <TableHead className="text-right">Unit Price</TableHead>
                  <TableHead className="text-right">Total</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {hasItems ? (
                  invoice.items.map((item, index) => (
                    <TableRow key={item.productId || index}>
                      <TableCell className="font-medium">{item.productName}</TableCell>
                      <TableCell className="text-right">{item.quantity}</TableCell>
                      <TableCell className="text-right">{formatCurrency(item.unitPrice)}</TableCell>
                      <TableCell className="text-right">{formatCurrency(item.totalPrice)}</TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={4} className="text-center py-6 text-muted-foreground">No items found.</TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>

            <Separator className="my-6" />

            <div className="flex justify-end">
              <div className="w-full max-w-sm space-y-2">
                <div className="flex justify-between"><span className="text-muted-foreground">Subtotal</span><span>{formatCurrency(invoice.subTotal)}</span></div>
                {invoice.discountAmount && invoice.discountAmount > 0 ? (
                  <div className="flex justify-between"><span className="text-muted-foreground">Discount</span><span>-{formatCurrency(invoice.discountAmount)}</span></div>
                ): null}
                {invoice.taxAmount && invoice.taxAmount > 0 ? (
                  <div className="flex justify-between"><span className="text-muted-foreground">Tax</span><span>{formatCurrency(invoice.taxAmount)}</span></div>
                ): null}
                <Separator />
                <div className="flex justify-between text-lg font-bold"><span className="text-primary">Total Amount Due</span><span className="text-primary">{formatCurrency(invoice.totalAmount)}</span></div>
              </div>
            </div>
            
            {invoice.notes && (
              <div className="mt-8 pt-4 border-t">
                <h4 className="font-semibold mb-1">Notes:</h4>
                <p className="text-sm text-muted-foreground whitespace-pre-wrap">{invoice.notes}</p>
              </div>
            )}
          </CardContent>
          <CardFooter className="bg-muted/50 p-6 text-center text-xs text-muted-foreground print:bg-transparent">
            <p>Thank you for your business! Please make payments to the designated company account.</p>
          </CardFooter>
        </Card>
      </div>
      <style jsx global>{`
          @media print {
              body * {
                  visibility: hidden;
              }
              #printable-invoice-area, #printable-invoice-area * {
                  visibility: visible;
              }
              #printable-invoice-area {
                  position: absolute;
                  left: 0;
                  top: 0;
                  width: 100%;
                  margin: 0;
                  padding: 0;
              }
              .print\\:hidden {
                  display: none;
              }
              .print\\:shadow-none {
                  box-shadow: none;
              }
              .print\\:border-none {
                  border: none;
              }
              .print\\:bg-transparent {
                  background-color: transparent;
              }
          }
      `}</style>
    </>
  )
}
