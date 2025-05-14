
"use client";

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { ArrowLeft } from 'lucide-react';
import ProductForm from '../../ProductForm';
import type { Product, PriceTier } from '@/types'; // Ensure PriceTier is imported if needed directly
import { priceLevelOptions } from '@/types'; // Import for default tier

export default function EditProductPage() {
  const params = useParams();
  const router = useRouter();
  const productId = params.id as string;
  const [product, setProduct] = useState<Product | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (productId) {
      fetch(`https://sajfoods.net/busa-api/database/get_product.php?id=${productId}`)
        .then((res) => {
          if (!res.ok) {
            throw new Error(`HTTP error! status: ${res.status}`);
          }
          return res.json();
        })
        .then((data) => {
          console.log("Fetched Product Raw Data:", data);
          if (data.success && data.product) {
            const productData = data.product as Partial<Product>; // Cast to partial to handle potentially missing fields

            console.log("Product Data Before Processing priceTiers:", productData.priceTiers);

            // Ensure priceTiers is an array
            if (productData.priceTiers && typeof productData.priceTiers === 'string') {
              try {
                const parsedTiers = JSON.parse(productData.priceTiers);
                if (Array.isArray(parsedTiers)) {
                  productData.priceTiers = parsedTiers;
                } else {
                  console.warn("Parsed priceTiers is not an array, defaulting to empty array.");
                  productData.priceTiers = [];
                }
              } catch (e) {
                console.error("Failed to parse priceTiers JSON string:", e);
                productData.priceTiers = []; 
              }
            } else if (!Array.isArray(productData.priceTiers)) {
              console.warn(`priceTiers is not an array (type: ${typeof productData.priceTiers}), defaulting to empty array.`);
              productData.priceTiers = [];
            }

            // If priceTiers is empty after processing, ensure it has at least one default item for the form UI
            // Or let ProductForm handle this if it's designed to.
            // For consistency, if it's empty, let's add a default here.
            if (productData.priceTiers.length === 0) {
                productData.priceTiers = [{ priceLevel: priceLevelOptions[0], price: 0 }];
            }
            
            console.log("Product Data After Processing priceTiers:", productData.priceTiers);
            // Ensure all required fields for Product type are present or have defaults
            setProduct({
                id: productData.id || productId, // Ensure ID is present
                name: productData.name || 'Unknown Product',
                price: productData.price || 0,
                productCategory: productData.productCategory || 'Other Finished Good',
                sku: productData.sku || 'N/A',
                stock: productData.stock || 0,
                unitOfMeasure: productData.unitOfMeasure || 'PCS',
                createdAt: productData.createdAt || new Date(),
                updatedAt: productData.updatedAt || new Date(),
                ...productData, // Spread the rest of the product data
                priceTiers: productData.priceTiers as PriceTier[], // Assert as PriceTier[] after processing
            });

          } else {
            console.error("Failed to fetch product or success false:", data.message || "Unknown error");
            setProduct(null); 
          }
          setIsLoading(false);
        })
        .catch((error) => {
          console.error('Error fetching product:', error);
          setIsLoading(false);
          setProduct(null); 
        });
    }
  }, [productId]);

  const handleSaveChanges = (updatedProduct: Product) => {
    // The ProductForm now handles the actual submission including the ID
    // This function is primarily for the onSave callback from ProductForm
    // which already includes toast and redirection.
    console.log('Product update process initiated by ProductForm for:', updatedProduct.id);
    // If any specific logic is needed in EditProductPage *after* ProductForm's onSave, add here.
    // But typically, ProductForm's onSave would handle redirection.
  };

  if (isLoading) {
    return <div className="flex items-center justify-center h-full"><p>Loading product details...</p></div>;
  }

  if (!product) {
    return (
      <div className="flex flex-col items-center justify-center h-full">
        <p className="mb-4">Product not found or failed to load.</p>
        <Link href="/products" passHref>
          <Button variant="outline">
            <ArrowLeft className="mr-2 h-4 w-4" /> Go Back to Products
          </Button>
        </Link>
      </div>
    );
  }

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
          Edit Product: {product.name}
        </h1>
      </header>

      <ProductForm product={product} onSave={handleSaveChanges} />
    </div>
  );
}
