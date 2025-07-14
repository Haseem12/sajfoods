
"use client";

import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { BarChart3, ListChecks, PlusCircle, Milk as MilkIcon, Truck, Droplets, Thermometer, TestTube2, RefreshCw } from "lucide-react";
import { format, startOfDay, endOfDay } from 'date-fns';

// Mock Data - In a real app, this would be fetched from an API
interface MilkDelivery {
    id: string;
    deliveryId: string;
    supplierName: string;
    deliveryDate: Date;
    quantityLtrs: number;
    fatPercentage?: number;
    temperature?: number;
    status: 'Pending Quality Check' | 'Accepted' | 'Rejected' | 'Transferred';
}

const mockDeliveries: MilkDelivery[] = [
    { id: 'md_1', deliveryId: 'DEL-001', supplierName: 'Sunnydale Farms', deliveryDate: new Date(), quantityLtrs: 150, fatPercentage: 4.2, temperature: 5, status: 'Accepted' },
    { id: 'md_2', deliveryId: 'DEL-002', supplierName: 'Green Pastures Co-op', deliveryDate: new Date(), quantityLtrs: 220, fatPercentage: 3.9, temperature: 4, status: 'Pending Quality Check' },
    { id: 'md_3', deliveryId: 'DEL-003', supplierName: 'Cloverfield Dairy', deliveryDate: new Date(new Date().setDate(new Date().getDate() - 1)), quantityLtrs: 180, fatPercentage: 4.5, temperature: 6, status: 'Transferred' },
    { id: 'md_4', deliveryId: 'DEL-004', supplierName: 'Sunnydale Farms', deliveryDate: new Date(new Date().setDate(new Date().getDate() - 1)), quantityLtrs: 145, fatPercentage: 3.8, temperature: 7, status: 'Rejected' },
    { id: 'md_5', deliveryId: 'DEL-005', supplierName: 'Green Pastures Co-op', deliveryDate: new Date(new Date().setDate(new Date().getDate() - 2)), quantityLtrs: 210, status: 'Transferred' },
];


export default function MilkCollectionDashboardPage() {
  const [deliveries, setDeliveries] = useState<MilkDelivery[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // Simulate API fetch
    setTimeout(() => {
      setDeliveries(mockDeliveries);
      setIsLoading(false);
    }, 1000);
  }, []);

  const summaryStats = useMemo(() => {
    const todayStart = startOfDay(new Date());
    const todayEnd = endOfDay(new Date());

    const todaysDeliveries = deliveries.filter(d => 
        d.deliveryDate >= todayStart && d.deliveryDate <= todayEnd && d.status !== 'Rejected'
    );
    
    const todaysVolume = todaysDeliveries.reduce((sum, d) => sum + d.quantityLtrs, 0);
    const totalVolume = deliveries.filter(d => d.status !== 'Rejected').reduce((sum, d) => sum + d.quantityLtrs, 0);
    const pendingQcCount = deliveries.filter(d => d.status === 'Pending Quality Check').length;

    return { todaysVolume, totalVolume, pendingQcCount };
  }, [deliveries]);

  const getStatusBadgeVariant = (status: MilkDelivery['status']): "default" | "secondary" | "destructive" | "outline" => {
    switch (status) {
      case 'Accepted': return 'default';
      case 'Transferred': return 'default';
      case 'Pending Quality Check': return 'secondary';
      case 'Rejected': return 'destructive';
      default: return 'outline';
    }
  };


  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center h-full">
        <RefreshCw className="h-10 w-10 animate-spin text-primary mb-4" />
        <p className="text-muted-foreground">Loading milk collection data...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-semibold tracking-tight flex items-center">
          <MilkIcon className="mr-3 h-7 w-7" />
          Milk Collection Dashboard
        </h1>
         <div className="flex items-center gap-2">
            <Link href="#" passHref>
                <Button variant="outline" disabled> <ListChecks className="mr-2 h-4 w-4" /> View History</Button>
            </Link>
             <Link href="/milk-collection/new" passHref>
                <Button> <PlusCircle className="mr-2 h-4 w-4" /> Record Delivery</Button>
            </Link>
        </div>
      </div>
      
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <SummaryCard icon={MilkIcon} title="Volume Collected Today" value={`${summaryStats.todaysVolume.toLocaleString()} Ltrs`} />
        <SummaryCard icon={TestTube2} title="Pending Quality Checks" value={summaryStats.pendingQcCount.toLocaleString()} colorClass={summaryStats.pendingQcCount > 0 ? "text-amber-600" : "text-primary"} />
        <SummaryCard icon={Truck} title="Ready for Transfer" value={`${deliveries.filter(d => d.status === 'Accepted').reduce((sum, d) => sum + d.quantityLtrs, 0).toLocaleString()} Ltrs`} />
        <SummaryCard icon={BarChart3} title="Total Volume (All Time)" value={`${summaryStats.totalVolume.toLocaleString()} Ltrs`} />
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Recent Deliveries</CardTitle>
          <CardDescription>Latest milk deliveries from suppliers and collection points.</CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Delivery ID</TableHead>
                <TableHead>Supplier</TableHead>
                <TableHead>Date</TableHead>
                <TableHead className="text-right">Qty (Ltrs)</TableHead>
                <TableHead className="text-right">Fat %</TableHead>
                <TableHead className="text-right">Temp (°C)</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {deliveries.slice(0, 5).map((delivery) => (
                <TableRow key={delivery.id}>
                  <TableCell className="font-medium">{delivery.deliveryId}</TableCell>
                  <TableCell>{delivery.supplierName}</TableCell>
                  <TableCell>{format(delivery.deliveryDate, 'PP p')}</TableCell>
                  <TableCell className="text-right font-semibold">{delivery.quantityLtrs.toLocaleString()}</TableCell>
                  <TableCell className="text-right flex items-center justify-end gap-1">
                    <Droplets className="h-3.5 w-3.5 text-muted-foreground" />
                    {delivery.fatPercentage?.toFixed(1) || 'N/A'}
                  </TableCell>
                  <TableCell className="text-right flex items-center justify-end gap-1">
                    <Thermometer className="h-3.5 w-3.5 text-muted-foreground" />
                    {delivery.temperature?.toFixed(1) || 'N/A'}
                  </TableCell>
                  <TableCell>
                    <Badge variant={getStatusBadgeVariant(delivery.status)}>{delivery.status}</Badge>
                  </TableCell>
                </TableRow>
              ))}
              {deliveries.length === 0 && (
                 <TableRow>
                    <TableCell colSpan={7} className="text-center h-24">No recent deliveries found.</TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Milk Collection Workflow</CardTitle>
        </CardHeader>
        <CardContent>
          <ol className="list-decimal pl-5 space-y-2 text-sm text-muted-foreground">
            <li><strong>Record Delivery:</strong> When milk arrives from a collection point or supplier, use the 'Record Delivery' form. This logs the quantity and source.</li>
            <li><strong>Quality Check:</strong> Perform necessary quality checks on the delivered milk (managed in the <Link href="/production/quality-assurance" className="text-primary hover:underline">QA section</Link>). Update the status of the delivery record accordingly.</li>
            <li><strong>Transfer to Production:</strong> Once accepted, the milk is transferred to the main store. This action will officially add the milk quantity to the <Link href="/store" className="text-primary hover:underline">Store Inventory</Link> under the appropriate "Fresh Cow Milk" item, making it available for production usage.</li>
          </ol>
        </CardContent>
      </Card>
    </div>
  );
}


interface SummaryCardProps {
  icon: React.ElementType;
  title: string;
  value: string;
  colorClass?: string;
}
const SummaryCard: React.FC<SummaryCardProps> = ({ icon: Icon, title, value, colorClass = "text-primary" }) => (
  <Card className="shadow-sm hover:shadow-md transition-shadow">
    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
      <CardTitle className="text-sm font-medium text-muted-foreground">{title}</CardTitle>
      <Icon className={`h-5 w-5 ${colorClass}`} />
    </CardHeader>
    <CardContent>
      <div className={`text-2xl font-bold ${colorClass}`}>{value}</div>
    </CardContent>
  </Card>
);
