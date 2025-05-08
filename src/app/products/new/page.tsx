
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
import type { Product } from '@/types';

// Mock categories for the select dropdown
const productCategories = [
  "Greek Yogurt",
  "Fruit Yogurt",
  "Plain Yogurt",
  "Drinking Yogurt",
  "Frozen Yogurt",
  "Organic Yogurt",
  "Non-Dairy Yogurt",
];

export default function NewProductPage() {
  const router = useRouter();
  const { toast } = useToast();
  const [productData, setProductData] = useState<Partial<Product>>({
    name: '',
    description: '',
    price: 0,
    category: '',
    sku: '',
    stock: 0,
  });
  const [isLoading, setIsLoading] = useState(false);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setProductData(prev => ({ ...prev, [name]: name === 'price' || name === 'stock' ? parseFloat(value) || 0 : value }));
  };

  const handleCategoryChange = (value: string) => {
    setProductData(prev => ({ ...prev, category: value }));
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsLoading(true);

    // Basic validation
    if (!productData.name || !productData.price || !productData.category || !productData.sku || productData.stock === undefined) {
      toast({
        title: "Missing Information",
        description: "Please fill in all required fields.",
        variant: "destructive",
      });
      setIsLoading(false);
      return;
    }

    // Simulate API call
    await new Promise(resolve => setTimeout(resolve, 1000));
    console.log("New product data:", productData);
    // In a real app, you would add this to your data store (e.g., mockProducts or an API)
    
    toast({
      title: "Product Created",
      description: `"${productData.name}" has been successfully added.`,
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
              <CardDescription>Fill in the information for the new yogurt product.</CardDescription>
            </CardHeader>
            <CardContent className="grid gap-6">
              <div className="grid gap-3">
                <Label htmlFor="name">Name</Label>
                <Input
                  id="name"
                  name="name"
                  type="text"
                  className="w-full"
                  value={productData.name}
                  onChange={handleInputChange}
                  required
                />
              </div>
              <div className="grid gap-3">
                <Label htmlFor="description">Description</Label>
                <Textarea
                  id="description"
                  name="description"
                  value={productData.description}
                  onChange={handleInputChange}
                  className="min-h-32"
                />
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="grid gap-3">
                  <Label htmlFor="sku">SKU (Stock Keeping Unit)</Label>
                  <Input
                    id="sku"
                    name="sku"
                    type="text"
                    value={productData.sku}
                    onChange={handleInputChange}
                    required
                  />
                </div>
                 <div className="grid gap-3">
                  <Label htmlFor="category">Category</Label>
                  <Select name="category" onValueChange={handleCategoryChange} value={productData.category} required>
                    <SelectTrigger id="category" aria-label="Select category">
                      <SelectValue placeholder="Select category" />
                    </SelectTrigger>
                    <SelectContent>
                      {productCategories.map(cat => (
                        <SelectItem key={cat} value={cat}>{cat}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="grid gap-3">
                  <Label htmlFor="price">Price</Label>
                  <Input
                    id="price"
                    name="price"
                    type="number"
                    step="0.01"
                    value={productData.price}
                    onChange={handleInputChange}
                    required
                  />
                </div>
                <div className="grid gap-3">
                  <Label htmlFor="stock">Stock Quantity</Label>
                  <Input
                    id="stock"
                    name="stock"
                    type="number"
                    value={productData.stock}
                    onChange={handleInputChange}
                    required
                  />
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
                {/* Placeholder for image upload UI */}
                <div className="flex aspect-square w-full items-center justify-center rounded-md border border-dashed">
                  <Upload className="h-8 w-8 text-muted-foreground" />
                  <span className="sr-only">Upload</span>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <Button variant="outline" size="icon" className="aspect-square w-full">
                    <Upload className="h-4 w-4 text-muted-foreground" />
                    <span className="sr-only">Upload image</span>
                  </Button>
                   <Button variant="outline" size="icon" className="aspect-square w-full">
                    <Upload className="h-4 w-4 text-muted-foreground" />
                    <span className="sr-only">Upload image</span>
                  </Button>
                   <Button variant="outline" size="icon" className="aspect-square w-full">
                    <Upload className="h-4 w-4 text-muted-foreground" />
                    <span className="sr-only">Upload image</span>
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
