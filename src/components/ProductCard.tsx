import React from 'react'
import { Card, CardContent, CardFooter } from './ui/card'
import { Button } from './ui/button'
import { Badge } from './ui/badge'
import { ImageWithFallback } from './figma/ImageWithFallback'

interface Product {
  id: string
  name: string
  description: string
  price: number
  category: string
  imageUrl?: string
  stock: number
}

interface ProductCardProps {
  product: Product
  onAddToCart?: (product: Product) => void
  onEdit?: (product: Product) => void
  onDelete?: (productId: string) => void
  isAdmin?: boolean
}

export const ProductCard: React.FC<ProductCardProps> = ({
  product,
  onAddToCart,
  onEdit,
  onDelete,
  isAdmin = false
}) => {
  return (
    <Card className="h-full flex flex-col">
      <CardContent className="p-4 flex-1">
        <div className="aspect-square bg-gray-100 rounded-lg mb-4 overflow-hidden">
          {product.imageUrl ? (
            <ImageWithFallback
              src={product.imageUrl}
              alt={product.name}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-gray-400">
              No Image
            </div>
          )}
        </div>
        
        <div className="space-y-2">
          <div className="flex items-start justify-between">
            <h3 className="font-semibold text-lg line-clamp-2">{product.name}</h3>
            <Badge variant="secondary">{product.category}</Badge>
          </div>
          
          <p className="text-gray-600 text-sm line-clamp-2">{product.description}</p>
          
          <div className="flex items-center justify-between">
            <span className="text-2xl font-bold text-blue-600">₱{product.price}</span>
            <span className="text-sm text-gray-500">
              Stock: {product.stock}
            </span>
          </div>
        </div>
      </CardContent>
      
      <CardFooter className="p-4 pt-0">
        {isAdmin ? (
          <div className="flex space-x-2 w-full">
            <Button
              variant="outline"
              onClick={() => onEdit?.(product)}
              className="flex-1"
            >
              Edit
            </Button>
            <Button
              variant="destructive"
              onClick={() => onDelete?.(product.id)}
              className="flex-1"
            >
              Delete
            </Button>
          </div>
        ) : (
          <Button
            onClick={() => onAddToCart?.(product)}
            disabled={product.stock === 0}
            className="w-full"
          >
            {product.stock === 0 ? 'Out of Stock' : 'Add to Cart'}
          </Button>
        )}
      </CardFooter>
    </Card>
  )
}