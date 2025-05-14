"use client";

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { ArrowLeft } from 'lucide-react';
import ProductForm from '../../ProductForm';
import type { Product } from '@/types';

export default function EditProductPage() {
  const params = useParams();
  const router = useRouter();
  const productId = params.id as string;
  const [product, setProduct] = useState<Product | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (productId) {
      fetch(`https://sajfoods.net/busa-api/database/get_product.php?id=${productId}`)
        .then((res) => res.json())
        .then((data) => {
          console.log("Fetched Product:", data.product);
          if (data.success) {
            setProduct(data.product);
          } else {
            console.error(data.message);
          }
          setIsLoading(false);
        })
        .catch((error) => {
          console.error('Error fetching product:', error);
          setIsLoading(false);
        });
    }
  }, [productId]);

  const handleSaveChanges = (updatedProduct: Product) => {
    fetch('https://sajfoods.net/busa-api/database/update_product.php', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updatedProduct),
    })
      .then((res) => res.json())
      .then((data) => {
        if (data.success) {
          console.log('Product updated:', data.message);
          router.push('/products');
        } else {
          console.error('Update failed:', data.message);
        }
      })
      .catch((error) => {
        console.error('Error updating product:', error);
      });
  };

  if (isLoading) {
    return <div className="flex items-center justify-center h-full"><p>Loading product details...</p></div>;
  }

  if (!product) {
    return (
      <div className="flex flex-col items-center justify-center h-full">
        <p className="mb-4">Product not found.</p>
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
