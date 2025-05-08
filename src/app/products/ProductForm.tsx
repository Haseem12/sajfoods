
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
import { ArrowLeft, Upload, DollarSign } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import type { Product, ProductCategory, UnitOfMeasure, PriceTier } from '@/types';
import { productCategories, unitsOfMeasure, priceLevelOptions } from '@/types'; // Using finished product categories, import priceLevelOptions
import { mockProducts } from '@/lib/mockData';

interface ProductFormProps {
  product?: Product;
  onSave: (product: Product) => void;
}

export default function ProductForm({ product: existingProduct, onSave }: ProductFormProps) {
  const router = useRouter();
  const { toast } = useToast();
  const [formData, setFormData] = useState<Partial<Product>>({
    name: existingProduct?.name || '',
    description: existingProduct?.description || '',
    price: existingProduct?.price || 0,
    costPrice: existingProduct?.costPrice || 0,
    productCategory: existingProduct?.productCategory || productCategories[0], 
    sku: existingProduct?.sku || '',
    stock: existingProduct?.stock || 0,
    alternateUnits: existingProduct?.alternateUnits || '',
    pcsPerUnit: existingProduct?.pcsPerUnit || 0,
    unitOfMeasure: existingProduct?.unitOfMeasure || unitsOfMeasure[0],
    litres: existingProduct?.litres || 0,
    lowStockThreshold: existingProduct?.lowStockThreshold || 10,
    priceTiers: existingProduct?.priceTiers || [{ priceLevel: priceLevelOptions[0], price: 0 }], // Default to first option if new
    imageUrl: existingProduct?.imageUrl || '',
  });
  const [isLoading, setIsLoading] = useState(false);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    const numericFields = ['price', 'costPrice', 'stock', 'pcsPerUnit', 'litres', 'lowStockThreshold'];
    setFormData(prev => ({ 
      ...prev, 
      [name]: numericFields.includes(name) ? parseFloat(value) || 0 : value 
    }));
  };

  const handleSelectChange = (name: keyof Product, value: string) => {
    setFormData(prev => ({ ...prev, [name]: value as any }));
  };

  const handlePriceTierChange = (index: number, field: keyof PriceTier, value: string | number) => {
    const updatedPriceTiers = [...(formData.priceTiers || [])];
    if (field === 'price') {
      updatedPriceTiers[index] = { ...updatedPriceTiers[index], price: Number(value) };
    } else { // For 'priceLevel'
      updatedPriceTiers[index] = { ...updatedPriceTiers[index], [field]: value as string };
    }
    setFormData(prev => ({ ...prev, priceTiers: updatedPriceTiers }));
  };

  const addPriceTier = () => {
    setFormData(prev => ({
      ...prev,
      priceTiers: [...(prev.priceTiers || []), { priceLevel: priceLevelOptions[0], price: 0 }] // Default to first option
    }));
  };

  const removePriceTier = (index: number) => {
    setFormData(prev => ({
      ...prev,
      priceTiers: (prev.priceTiers || []).filter((_, i) => i !== index)
    }));
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsLoading(true);

    if (!formData.name || !formData.price || !formData.productCategory || !formData.sku || formData.stock === undefined || !formData.unitOfMeasure) {
      toast({
        title: "Missing Information",
        description: "Please fill in all required fields (Name, Price, Category, SKU, Stock, Unit of Measure).",
        variant: "destructive",
      });
      setIsLoading(false);
      return;
    }

    // Validate price tiers
    if (formData.priceTiers?.some(tier => !tier.priceLevel || tier.price < 0)) {
      toast({
        title: "Invalid Price Tier",
        description: "Please ensure all price tiers have a selected level and a valid price.",
        variant: "destructive",
      });
      setIsLoading(false);
      return;
    }


    const newOrUpdatedProduct: Product = {
      id: existingProduct?.id || `prod_${Date.now()}`,
      createdAt: existingProduct?.createdAt || new Date(),
      updatedAt: new Date(),
      ...formData,
      name: formData.name!,
      price: formData.price!,
      productCategory: formData.productCategory!,
      sku: formData.sku!,
      stock: formData.stock!,
      unitOfMeasure: formData.unitOfMeasure!,
      priceTiers: formData.priceTiers || [],
    };
    
    onSave(newOrUpdatedProduct);
    
    toast({
      title: existingProduct ? "Product Updated" : "Product Created",
      description: `"${newOrUpdatedProduct.name}" has been successfully ${existingProduct ? 'updated' : 'added'}.`,
    });
    router.push('/products');
    setIsLoading(false);
  };

  return (
    <form onSubmit={handleSubmit} className="grid gap-6">
      <div className="grid auto-rows-max gap-4 lg:col-span-2">
        <Card>
          <CardHeader>
            <CardTitle>{existingProduct ? 'Edit Product' : 'Add New Product'}</CardTitle>
            <CardDescription>
              {existingProduct ? `Editing ${existingProduct.name}` : 'Fill in the information for the new finished product (e.g., yogurt).'}
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-6">
            <div className="grid gap-3">
              <Label htmlFor="name">Name <span className="text-destructive">*</span></Label>
              <Input id="name" name="name" type="text" value={formData.name} onChange={handleInputChange} required />
            </div>
            <div className="grid gap-3">
              <Label htmlFor="description">Description</Label>
              <Textarea id="description" name="description" value={formData.description} onChange={handleInputChange} className="min-h-20" />
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="grid gap-3">
                <Label htmlFor="sku">SKU (Stock Keeping Unit) <span className="text-destructive">*</span></Label>
                <Input id="sku" name="sku" type="text" value={formData.sku} onChange={handleInputChange} required />
              </div>
              <div className="grid gap-3">
                <Label htmlFor="productCategory">Product Category <span className="text-destructive">*</span></Label>
                <Select name="productCategory" onValueChange={(value) => handleSelectChange('productCategory', value as ProductCategory)} value={formData.productCategory} required>
                  <SelectTrigger id="productCategory"><SelectValue placeholder="Select category" /></SelectTrigger>
                  <SelectContent>
                    {productCategories.map(cat => <SelectItem key={cat} value={cat}>{cat}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="grid gap-3">
                <Label htmlFor="price">Standard Sales Price (NGN) <span className="text-destructive">*</span></Label>
                <Input id="price" name="price" type="number" step="0.01" value={formData.price} onChange={handleInputChange} required />
              </div>
              <div className="grid gap-3">
                <Label htmlFor="costPrice">Cost Price (NGN)</Label>
                <Input id="costPrice" name="costPrice" type="number" step="0.01" value={formData.costPrice} onChange={handleInputChange} />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              <div className="grid gap-3">
                <Label htmlFor="unitOfMeasure">Unit of Measure <span className="text-destructive">*</span></Label>
                <Select name="unitOfMeasure" onValueChange={(value) => handleSelectChange('unitOfMeasure', value as UnitOfMeasure)} value={formData.unitOfMeasure} required>
                  <SelectTrigger id="unitOfMeasure"><SelectValue placeholder="Select unit" /></SelectTrigger>
                  <SelectContent>
                    {unitsOfMeasure.map(unit => <SelectItem key={unit} value={unit}>{unit}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              {formData.unitOfMeasure === 'Litres' && (
                <div className="grid gap-3">
                  <Label htmlFor="litres">Content (Litres)</Label>
                  <Input id="litres" name="litres" type="number" step="0.01" value={formData.litres} onChange={handleInputChange} placeholder="e.g., 1 for 1L bottle" />
                </div>
              )}
              <div className="grid gap-3">
                <Label htmlFor="pcsPerUnit">PCS per Alternate Unit</Label>
                <Input id="pcsPerUnit" name="pcsPerUnit" type="number" value={formData.pcsPerUnit} onChange={handleInputChange} placeholder="e.g., 12 for a carton" />
              </div>
            </div>
            <div className="grid gap-3">
              <Label htmlFor="alternateUnits">Alternate Units (e.g., Carton, Pack of 6)</Label>
              <Input id="alternateUnits" name="alternateUnits" type="text" value={formData.alternateUnits} onChange={handleInputChange} />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="grid gap-3">
                <Label htmlFor="stock">Stock Quantity <span className="text-destructive">*</span></Label>
                <Input id="stock" name="stock" type="number" value={formData.stock} onChange={handleInputChange} required />
              </div>
              <div className="grid gap-3">
                <Label htmlFor="lowStockThreshold">Low Stock Threshold</Label>
                <Input id="lowStockThreshold" name="lowStockThreshold" type="number" value={formData.lowStockThreshold} onChange={handleInputChange} />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
            <CardHeader>
                <CardTitle>Price Tiers</CardTitle>
                <CardDescription>Define special pricing for different customer levels (e.g., EX, RETAILER, DISTRI).</CardDescription>
            </CardHeader>
            <CardContent>
                {formData.priceTiers?.map((tier, index) => (
                    <div key={index} className="grid grid-cols-3 gap-4 mb-4 items-end">
                        <div>
                            <Label htmlFor={`priceLevel-${index}`}>Price Level</Label>
                            <Select
                                value={tier.priceLevel}
                                onValueChange={(value) => handlePriceTierChange(index, 'priceLevel', value)}
                            >
                                <SelectTrigger id={`priceLevel-${index}`}>
                                    <SelectValue placeholder="Select price level" />
                                </SelectTrigger>
                                <SelectContent>
                                    {priceLevelOptions.map(level => (
                                        <SelectItem key={level} value={level}>{level}</SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                        <div>
                            <Label htmlFor={`tierPrice-${index}`}>Price (NGN)</Label>
                            <Input 
                                id={`tierPrice-${index}`} 
                                type="number" 
                                step="0.01" 
                                value={tier.price} 
                                onChange={(e) => handlePriceTierChange(index, 'price', e.target.value)}
                                min="0"
                            />
                        </div>
                        <Button type="button" variant="ghost" size="sm" onClick={() => removePriceTier(index)} className="text-destructive self-end mb-1">Remove</Button>
                    </div>
                ))}
                <Button type="button" variant="outline" size="sm" onClick={addPriceTier}>Add Price Tier</Button>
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
              {/* Simplified image upload display */}
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="flex items-center justify-end gap-2 lg:col-span-3">
        <Link href="/products" passHref>
          <Button type="button" variant="outline" disabled={isLoading}>Cancel</Button>
        </Link>
        <Button type="submit" disabled={isLoading}>
          {isLoading ? 'Saving...' : (existingProduct ? 'Save Changes' : 'Save Product')}
        </Button>
      </div>
    </form>
  );
}
