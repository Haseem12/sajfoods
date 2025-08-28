
"use client";

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import Link from 'next/link';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { BarChart3, ListChecks, PlusCircle, Milk as MilkIcon, Droplets, Thermometer, RefreshCw } from "lucide-react";
import { format, parseISO, isValid } from 'date-fns';

interface MilkDelivery {
    id: string;
    deliveryId: string;
    deliveryDate: Date;
    quantityLtrs: number;
    fatPercentage?: number;
    temperature?: number;
    status: 'Accepted' | 'Rejected'; // Simplified status
}

export default function MilkCollectionDashboardPage() {
  const [deliveries, setDeliveries] = useState<MilkDelivery[]>([]);
  const [tankLevel, setTankLevel] = useState<number | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const fetchData = useCallback(async () => {
    setIsLoading(true);
    try {
        const [deliveriesRes, tankLevelRes] = await Promise.all([
            fetch('https://sajfoods.net/busa-api/database/get_milk_deliveries.php'),
            fetch('https://sajfoods.net/busa-api/database/get_milk_tank_level.php')
        ]);

        if (!deliveriesRes.ok) throw new Error('Failed to fetch milk deliveries.');
        const deliveriesData = await deliveriesRes.json();
        if (deliveriesData.success && Array.isArray(deliveriesData.data)) {
            setDeliveries(deliveriesData.data.map((d: any) => ({
              ...d, 
              deliveryDate: d.deliveryDate ? parseISO(d.deliveryDate) : new Date(0), // Safely parse date
              quantityLtrs: Number(d.quantityLtrs) || 0,
            })));
        } else {
            setDeliveries([]);
        }

        if (!tankLevelRes.ok) throw new Error('Failed to fetch milk tank level.');
        const tankLevelData = await tankLevelRes.json();
        if (tankLevelData.success) {
            setTankLevel(tankLevelData.data.tankLevelLtrs);
        } else {
            setTankLevel(null);
        }
    } catch (error) {
        console.error("Fetch error:", error);
    } finally {
        setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const summaryStats = useMemo(() => {
    const totalVolume = deliveries
      .filter(d => d.status === 'Accepted')
      .reduce((sum, d) => sum + (Number(d.quantityLtrs) || 0), 0);
    return { totalVolume };
  }, [deliveries]);

  const formatDateSafe = (dateInput: Date | string | null | undefined) => {
    if (!dateInput) return "N/A";
    const date = dateInput instanceof Date ? dateInput : parseISO(dateInput);
    if (!date || !isValid(date)) return "Invalid Date";
    return format(date, 'PP p');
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
             <Link href="/milk-collection/new" passHref>
                <Button> <PlusCircle className="mr-2 h-4 w-4" /> Record Collection</Button>
            </Link>
        </div>
      </div>
      
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-2">
        <SummaryCard 
          icon={MilkIcon} 
          title="Current Milk Tank Level" 
          value={tankLevel !== null ? `${tankLevel.toLocaleString()} Ltrs` : 'N/A'} 
          colorClass={tankLevel !== null && tankLevel < 200 ? "text-amber-600" : "text-primary"}
        />
        <SummaryCard icon={BarChart3} title="Total Volume Logged (All Time)" value={`${summaryStats.totalVolume.toLocaleString()} Ltrs`} />
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Recent Collection Logs</CardTitle>
          <CardDescription>Latest milk collections added to the tank.</CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Collection ID</TableHead>
                <TableHead>Date</TableHead>
                <TableHead className="text-right">Qty (Ltrs)</TableHead>
                <TableHead className="text-right">Fat %</TableHead>
                <TableHead className="text-right">Temp (°C)</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {deliveries.slice(0, 10).map((delivery) => (
                <TableRow key={delivery.id}>
                  <TableCell className="font-medium">{delivery.deliveryId}</TableCell>
                  <TableCell>{formatDateSafe(delivery.deliveryDate)}</TableCell>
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
                    <Badge variant={delivery.status === 'Accepted' ? 'default' : 'destructive'}>{delivery.status}</Badge>
                  </TableCell>
                </TableRow>
              ))}
              {deliveries.length === 0 && (
                 <TableRow>
                    <TableCell colSpan={6} className="text-center h-24">No recent collection logs found.</TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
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
