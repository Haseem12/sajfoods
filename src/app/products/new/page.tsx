
"use client";

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ArrowLeft, Upload } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import type { Product, ProductCategory, UnitOfMeasure } from '@/types';
import { productCategories, unitsOfMeasure } from '@/types';
import { mockProducts } from '@/lib/mockData';


export default function NewProductPage() {
  const router = useRouter();
  const { toast } = useToast();
  const [productData, setProductData] = useState<Partial<Product>>({
    name: '',
    description: '',
    price: 0,
    costPrice: 0,
    productCategory: productCategories[0], // Default to first category
    sku: '',
    stock: 0,
    alternateUnits: '',
    pcsPerUnit: 0,
    unitOfMeasure: unitsOfMeasure[0], // Default to first unit
    litres: 0,
    lowStockThreshold: 10,
  });
  const [isLoading, setIsLoading] = useState(false);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    const numericFields = ['price', 'costPrice', 'stock', 'pcsPerUnit', 'litres', 'lowStockThreshold'];
    setProductData(prev => ({ 
      ...prev, 
      [name]: numericFields.includes(name) ? parseFloat(value) || 0 : value 
    }));
  };

  const handleSelectChange = (name: keyof Product, value: string) => {
    setProductData(prev => ({ ...prev, [name]: value as any }));
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsLoading(true);

    if (!productData.name || !productData.price || !productData.productCategory || !productData.sku || productData.stock === undefined || !productData.unitOfMeasure) {
      toast({
        title: "Missing Information",
        description: "Please fill in all required fields (Name, Price, Category, SKU, Stock, Unit of Measure).",
        variant: "destructive",
      });
      setIsLoading(false);
      return;
    }

    // Simulate API call
    const newProduct: Product = {
      id: `prod_${Date.now()}`,
      createdAt: new Date(),
      updatedAt: new Date(),
      ...productData,
      name: productData.name!,
      price: productData.price!,
      productCategory: productData.productCategory!,
      sku: productData.sku!,
      stock: productData.stock!,
      unitOfMeasure: productData.unitOfMeasure!,
    };
    
    mockProducts.push(newProduct); // Add to mock data array
    console.log("New product data:", newProduct);
    
    toast({
      title: "Product Created",
      description: `"${newProduct.name}" has been successfully added.`,
    });
    router.push('/products');
    setIsLoading(false);
  };

  return (
    <div className="flex flex-col h-full">
      <header className="flex items-center gap-4 pb-4 mb-4 border-b">
        <Link href="/products" passHref>
          <Button variant="outline" size="icon" className="h-7 w-7">
            <ArrowLeft className="h-4 w-4" />
            <span className="sr-only">Back to Products</span>
          </Button>
        </Link>
        <h1 className="flex-1 shrink-0 whitespace-nowrap text-xl font-semibold tracking-tight sm:grow-0">
          Add New Product
        </h1>
      </header>

      <form onSubmit={handleSubmit} className="grid gap-6">
        <div className="grid auto-rows-max gap-4 lg:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle>Product Details</CardTitle>
              <CardDescription>Fill in the information for the new product.</CardDescription>
            </CardHeader>
            <CardContent className="grid gap-6">
              <div className="grid gap-3">
                <Label htmlFor="name">Name <span className="text-destructive">*</span></Label>
                <Input id="name" name="name" type="text" value={productData.name} onChange={handleInputChange} required />
              </div>
              <div className="grid gap-3">
                <Label htmlFor="description">Description</Label>
                <Textarea id="description" name="description" value={productData.description} onChange={handleInputChange} className="min-h-32" />
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="grid gap-3">
                  <Label htmlFor="sku">SKU (Stock Keeping Unit) <span className="text-destructive">*</span></Label>
                  <Input id="sku" name="sku" type="text" value={productData.sku} onChange={handleInputChange} required />
                </div>
                <div className="grid gap-3">
                  <Label htmlFor="productCategory">Category (Under) <span className="text-destructive">*</span></Label>
                  <Select name="productCategory" onValueChange={(value) => handleSelectChange('productCategory', value)} value={productData.productCategory} required>
                    <SelectTrigger id="productCategory"><SelectValue placeholder="Select category" /></SelectTrigger>
                    <SelectContent>
                      {productCategories.map(cat => <SelectItem key={cat} value={cat}>{cat}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="grid gap-3">
                  <Label htmlFor="price">Sales Price (NGN) <span className="text-destructive">*</span></Label>
                  <Input id="price" name="price" type="number" step="0.01" value={productData.price} onChange={handleInputChange} required />
                </div>
                <div className="grid gap-3">
                  <Label htmlFor="costPrice">Cost Price (NGN)</Label>
                  <Input id="costPrice" name="costPrice" type="number" step="0.01" value={productData.costPrice} onChange={handleInputChange} />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                <div className="grid gap-3">
                  <Label htmlFor="unitOfMeasure">Unit of Measure <span className="text-destructive">*</span></Label>
                  <Select name="unitOfMeasure" onValueChange={(value) => handleSelectChange('unitOfMeasure', value as UnitOfMeasure)} value={productData.unitOfMeasure} required>
                    <SelectTrigger id="unitOfMeasure"><SelectValue placeholder="Select unit" /></SelectTrigger>
                    <SelectContent>
                      {unitsOfMeasure.map(unit => <SelectItem key={unit} value={unit}>{unit}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                {productData.unitOfMeasure === 'Litres' && (
                  <div className="grid gap-3">
                    <Label htmlFor="litres">Litres</Label>
                    <Input id="litres" name="litres" type="number" step="0.01" value={productData.litres} onChange={handleInputChange} />
                  </div>
                )}
                <div className="grid gap-3">
                  <Label htmlFor="pcsPerUnit">PCS per Unit</Label>
                  <Input id="pcsPerUnit" name="pcsPerUnit" type="number" value={productData.pcsPerUnit} onChange={handleInputChange} />
                </div>
                
              </div>
               <div className="grid gap-3">
                  <Label htmlFor="alternateUnits">Alternate Units (e.g., Carton, Pack of 6)</Label>
                  <Input id="alternateUnits" name="alternateUnits" type="text" value={productData.alternateUnits} onChange={handleInputChange} />
                </div>


              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="grid gap-3">
                  <Label htmlFor="stock">Stock Quantity <span className="text-destructive">*</span></Label>
                  <Input id="stock" name="stock" type="number" value={productData.stock} onChange={handleInputChange} required />
                </div>
                <div className="grid gap-3">
                  <Label htmlFor="lowStockThreshold">Low Stock Threshold</Label>
                  <Input id="lowStockThreshold" name="lowStockThreshold" type="number" value={productData.lowStockThreshold} onChange={handleInputChange} />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
        
        <div className="grid auto-rows-max gap-4 lg:col-span-1">
           <Card className="overflow-hidden">
            <CardHeader>
              <CardTitle>Product Images</CardTitle>
              <CardDescription>Upload images for your product.</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid gap-2">
                <div className="flex aspect-square w-full items-center justify-center rounded-md border border-dashed">
                  <Upload className="h-8 w-8 text-muted-foreground" />
                  <span className="sr-only">Upload</span>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <Button variant="outline" size="icon" className="aspect-square w-full">
                    <Upload className="h-4 w-4 text-muted-foreground" /> <span className="sr-only">Upload image</span>
                  </Button>
                   <Button variant="outline" size="icon" className="aspect-square w-full">
                    <Upload className="h-4 w-4 text-muted-foreground" /> <span className="sr-only">Upload image</span>
                  </Button>
                   <Button variant="outline" size="icon" className="aspect-square w-full">
                    <Upload className="h-4 w-4 text-muted-foreground" /> <span className="sr-only">Upload image</span>
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="flex items-center justify-end gap-2 lg:col-span-3">
          <Link href="/products" passHref>
            <Button variant="outline" disabled={isLoading}>Cancel</Button>
          </Link>
          <Button type="submit" disabled={isLoading}>
            {isLoading ? 'Saving...' : 'Save Product'}
          </Button>
        </div>
      </form>
    </div>
  );
}
