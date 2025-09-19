import React, { useState, useEffect } from 'react'
import { useAuth } from '../contexts/AuthContext'
import { ProductCard } from './ProductCard'
import { Button } from './ui/button'
import { Input } from './ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select'
import { Badge } from './ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from './ui/card'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogFooter } from './ui/dialog'
import { Label } from './ui/label'
import { Alert, AlertDescription } from './ui/alert'
import { ShoppingCart, Search, X, Package, Plus, Minus, CheckCircle, DollarSign } from 'lucide-react'
import { projectId, publicAnonKey } from '../utils/supabase/info'

interface Product {
  id: string
  name: string
  description: string
  price: number
  category: string
  imageUrl?: string
  stock: number
}

interface CartItem extends Product {
  quantity: number
}

export const Marketplace: React.FC = () => {
  const { accessToken } = useAuth()
  const [products, setProducts] = useState<Product[]>([])
  const [filteredProducts, setFilteredProducts] = useState<Product[]>([])
  const [cart, setCart] = useState<CartItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedCategory, setSelectedCategory] = useState('all')
  const [isCartOpen, setIsCartOpen] = useState(false)
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false)
  const [orderSuccess, setOrderSuccess] = useState<{ referenceNumber: string } | null>(null)
  const [checkoutForm, setCheckoutForm] = useState({ name: '', studentId: '' })
  const [checkoutLoading, setCheckoutLoading] = useState(false)

  const fetchProducts = async () => {
    try {
      const response = await fetch(`https://${projectId}.supabase.co/functions/v1/make-server-dfdaa760/products`, {
        headers: {
          'Authorization': `Bearer ${publicAnonKey}`,
          'Content-Type': 'application/json',
        },
      })

      if (response.ok) {
        const { products } = await response.json()
        setProducts(products || [])
        setFilteredProducts(products || [])
      } else {
        setError('Failed to fetch products')
      }
    } catch (err) {
      console.error('Fetch products error:', err)
      setError('Failed to fetch products')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchProducts()
  }, [])

  useEffect(() => {
    let filtered = products

    if (searchTerm) {
      filtered = filtered.filter(product =>
        product.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        product.description.toLowerCase().includes(searchTerm.toLowerCase())
      )
    }

    if (selectedCategory && selectedCategory !== 'all') {
      filtered = filtered.filter(product => product.category === selectedCategory)
    }

    setFilteredProducts(filtered)
  }, [products, searchTerm, selectedCategory])

  const addToCart = (product: Product) => {
    setCart(prevCart => {
      const existingItem = prevCart.find(item => item.id === product.id)
      if (existingItem) {
        return prevCart.map(item =>
          item.id === product.id
            ? { ...item, quantity: Math.min(item.quantity + 1, product.stock) }
            : item
        )
      } else {
        return [...prevCart, { ...product, quantity: 1 }]
      }
    })
  }

  const updateCartQuantity = (productId: string, quantity: number) => {
    if (quantity === 0) {
      setCart(prevCart => prevCart.filter(item => item.id !== productId))
    } else {
      setCart(prevCart =>
        prevCart.map(item =>
          item.id === productId
            ? { ...item, quantity: Math.min(quantity, item.stock) }
            : item
        )
      )
    }
  }

  const removeFromCart = (productId: string) => {
    setCart(prevCart => prevCart.filter(item => item.id !== productId))
  }

  const getTotalPrice = () => {
    return cart.reduce((total, item) => total + (item.price * item.quantity), 0)
  }

  const handleProceedToCheckout = () => {
    setIsCartOpen(false)
    setIsCheckoutOpen(true)
    setError('')
  }

  const handleCheckout = async () => {
    if (!checkoutForm.name.trim() || !checkoutForm.studentId.trim()) {
      setError('Please fill in all required fields')
      return
    }

    setCheckoutLoading(true)
    setError('')
    
    try {
      const orderData = {
        items: cart.map(item => ({
          productId: item.id,
          name: item.name,
          price: item.price,
          quantity: item.quantity
        })),
        total: getTotalPrice(),
        customerInfo: {
          name: checkoutForm.name.trim(),
          studentId: checkoutForm.studentId.trim()
        }
      }

      const response = await fetch(`https://${projectId}.supabase.co/functions/v1/make-server-dfdaa760/orders`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(orderData),
      })

      if (response.ok) {
        const { order } = await response.json()
        setOrderSuccess({ referenceNumber: order.referenceNumber })
        setCart([])
        setIsCartOpen(false)
        setIsCheckoutOpen(false)
        setCheckoutForm({ name: '', studentId: '' })
      } else {
        const { error } = await response.json()
        setError(error || 'Failed to create order')
      }
    } catch (err) {
      console.error('Checkout error:', err)
      setError('Failed to create order')
    } finally {
      setCheckoutLoading(false)
    }
  }

  const categories = ['food', 'supplies', 'electronics', 'clothing', 'books', 'other']

  if (loading) {
    return <div className="flex justify-center py-8">Loading marketplace...</div>
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-6 lg:py-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6 sm:mb-8">
          <div>
            <h2 className="text-2xl sm:text-3xl font-bold text-gray-900">ICCT Marketplace</h2>
            <p className="text-gray-600 text-sm sm:text-base mt-1">
              Discover products from your campus community
            </p>
          </div>
          <Button
            onClick={() => setIsCartOpen(true)}
            className="flex items-center space-x-2 w-full sm:w-auto"
            size="lg"
          >
            <ShoppingCart className="w-4 h-4" />
            <span>Cart ({cart.length})</span>
            {cart.length > 0 && (
              <Badge className="ml-2 bg-red-500 text-white">
                {cart.reduce((sum, item) => sum + item.quantity, 0)}
              </Badge>
            )}
          </Button>
        </div>

        {/* Filters */}
        <div className="flex flex-col sm:flex-row gap-3 sm:gap-4 mb-6 sm:mb-8">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
            <Input
              placeholder="Search products..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10 h-10 sm:h-11"
            />
          </div>
          <Select value={selectedCategory} onValueChange={setSelectedCategory}>
            <SelectTrigger className="w-full sm:w-48 h-10 sm:h-11">
              <SelectValue placeholder="All Categories" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Categories</SelectItem>
              {categories.map(category => (
                <SelectItem key={category} value={category}>
                  {category.charAt(0).toUpperCase() + category.slice(1)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Results Info */}
        {(searchTerm || selectedCategory !== 'all') && (
          <div className="mb-4">
            <p className="text-sm text-gray-600">
              {filteredProducts.length === 0 
                ? 'No products found matching your criteria'
                : `Showing ${filteredProducts.length} product${filteredProducts.length === 1 ? '' : 's'}`
              }
            </p>
          </div>
        )}

        {/* Products Grid */}
        {filteredProducts.length === 0 ? (
          <div className="text-center py-12 sm:py-16">
            <div className="max-w-md mx-auto">
              <Package className="w-16 h-16 sm:w-20 sm:h-20 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg sm:text-xl font-medium text-gray-900 mb-2">No products found</h3>
              <p className="text-gray-500 text-sm sm:text-base">
                {searchTerm || selectedCategory !== 'all' 
                  ? 'Try adjusting your search or filter criteria'
                  : 'Check back later for new products from your campus community'
                }
              </p>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-3 sm:gap-4 lg:gap-6">
            {filteredProducts.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                onAddToCart={addToCart}
              />
            ))}
          </div>
        )}

      {/* Cart Dialog */}
      <Dialog open={isCartOpen} onOpenChange={setIsCartOpen}>
        <DialogContent className="max-w-md sm:max-w-2xl max-h-[90vh] flex flex-col">
          <DialogHeader className="pb-4">
            <DialogTitle className="flex items-center space-x-2">
              <ShoppingCart className="w-5 h-5" />
              <span>Shopping Cart</span>
            </DialogTitle>
            <DialogDescription>
              Review your items before checkout
            </DialogDescription>
          </DialogHeader>

          {cart.length === 0 ? (
            <div className="text-center py-12 flex-1 flex flex-col items-center justify-center">
              <ShoppingCart className="w-16 h-16 text-gray-400 mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">Your cart is empty</h3>
              <p className="text-gray-500 text-sm">Start shopping to add items to your cart</p>
            </div>
          ) : (
            <div className="flex flex-col flex-1 min-h-0">
              {/* Cart Items - Scrollable */}
              <div className="flex-1 overflow-y-auto pr-2 -mr-2">
                <div className="space-y-3">
                  {cart.map((item) => (
                    <div key={item.id} className="flex items-center gap-3 p-3 sm:p-4 border rounded-xl bg-gray-50/50">
                      <div className="flex-1 min-w-0">
                        <h4 className="font-medium text-sm sm:text-base truncate">{item.name}</h4>
                        <p className="text-xs sm:text-sm text-gray-600">₱{item.price.toFixed(2)} each</p>
                      </div>
                      
                      {/* Quantity Controls */}
                      <div className="flex items-center gap-2 bg-white rounded-lg border p-1">
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => updateCartQuantity(item.id, item.quantity - 1)}
                          className="h-6 w-6 p-0"
                        >
                          <Minus className="w-3 h-3" />
                        </Button>
                        <span className="w-8 text-center text-sm font-medium">
                          {item.quantity}
                        </span>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => updateCartQuantity(item.id, item.quantity + 1)}
                          className="h-6 w-6 p-0"
                        >
                          <Plus className="w-3 h-3" />
                        </Button>
                      </div>

                      {/* Price and Remove */}
                      <div className="flex items-center gap-2">
                        <div className="text-right">
                          <div className="font-medium text-sm sm:text-base">
                            ₱{(item.price * item.quantity).toFixed(2)}
                          </div>
                        </div>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => removeFromCart(item.id)}
                          className="h-6 w-6 p-0 text-red-500 hover:text-red-700 hover:bg-red-50"
                        >
                          <X className="w-3 h-3" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Cart Footer */}
              <div className="border-t pt-4 mt-4 bg-white sticky bottom-0">
                <div className="flex justify-between items-center mb-4">
                  <div>
                    <p className="text-sm text-gray-600">
                      {cart.reduce((sum, item) => sum + item.quantity, 0)} item(s)
                    </p>
                    <p className="text-xl font-bold text-gray-900">
                      ₱{getTotalPrice().toFixed(2)}
                    </p>
                  </div>
                </div>
                
                {error && (
                  <Alert variant="destructive" className="mb-4">
                    <AlertDescription className="text-sm">{error}</AlertDescription>
                  </Alert>
                )}

                <Button 
                  onClick={handleProceedToCheckout} 
                  className="w-full h-11 text-base font-medium"
                  size="lg"
                >
                  Proceed to Checkout
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Checkout Form Dialog */}
      <Dialog open={isCheckoutOpen} onOpenChange={setIsCheckoutOpen}>
        <DialogContent className="max-w-md sm:max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-lg sm:text-xl">Complete Your Order</DialogTitle>
            <DialogDescription className="text-sm sm:text-base">
              Please provide your information to complete the checkout process.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-6 py-4">
            {/* Order Summary */}
            <div className="bg-gradient-to-r from-blue-50 to-indigo-50 p-4 rounded-xl border border-blue-100">
              <h4 className="font-semibold mb-3 text-gray-900 flex items-center">
                <Package className="w-4 h-4 mr-2" />
                Order Summary
              </h4>
              <div className="space-y-2">
                {cart.map((item) => (
                  <div key={item.id} className="flex justify-between items-center text-sm">
                    <span className="text-gray-700">
                      {item.name} <span className="text-gray-500">×{item.quantity}</span>
                    </span>
                    <span className="font-medium text-gray-900">
                      ₱{(item.price * item.quantity).toFixed(2)}
                    </span>
                  </div>
                ))}
                <div className="border-t border-blue-200 pt-2 mt-3">
                  <div className="flex justify-between items-center font-semibold text-base text-gray-900">
                    <span>Total:</span>
                    <span className="text-blue-600">₱{getTotalPrice().toFixed(2)}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Customer Information Form */}
            <div className="space-y-4">
              <div>
                <Label htmlFor="student-name" className="text-sm font-medium text-gray-700">
                  Full Name *
                </Label>
                <Input
                  id="student-name"
                  type="text"
                  placeholder="Enter your full name"
                  value={checkoutForm.name}
                  onChange={(e) => setCheckoutForm(prev => ({ ...prev, name: e.target.value }))}
                  className="mt-1.5 h-11"
                />
              </div>
              <div>
                <Label htmlFor="student-id" className="text-sm font-medium text-gray-700">
                  Student ID Number *
                </Label>
                <Input
                  id="student-id"
                  type="text"
                  placeholder="Enter your student ID"
                  value={checkoutForm.studentId}
                  onChange={(e) => setCheckoutForm(prev => ({ ...prev, studentId: e.target.value }))}
                  className="mt-1.5 h-11"
                />
              </div>
            </div>

            {error && (
              <Alert variant="destructive">
                <AlertDescription className="text-sm">{error}</AlertDescription>
              </Alert>
            )}
          </div>

          <DialogFooter className="gap-3 pt-4">
            <Button 
              variant="outline" 
              onClick={() => setIsCheckoutOpen(false)} 
              disabled={checkoutLoading}
              className="flex-1 sm:flex-none h-11"
            >
              Cancel
            </Button>
            <Button 
              onClick={handleCheckout} 
              disabled={checkoutLoading}
              className="flex-1 sm:flex-none h-11"
            >
              {checkoutLoading ? (
                <div className="flex items-center space-x-2">
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  <span>Placing Order...</span>
                </div>
              ) : (
                'Place Order'
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Order Success Dialog */}
      <Dialog open={!!orderSuccess} onOpenChange={() => setOrderSuccess(null)}>
        <DialogContent className="max-w-md sm:max-w-lg">
          <div className="text-center py-6">
            {/* Success Icon */}
            <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <CheckCircle className="w-8 h-8 text-green-600" />
            </div>
            
            <DialogHeader className="space-y-3">
              <DialogTitle className="text-xl sm:text-2xl text-green-800">
                Order Placed Successfully!
              </DialogTitle>
              <DialogDescription className="text-base text-gray-600">
                Your order has been confirmed and is being processed.
              </DialogDescription>
            </DialogHeader>

            {/* Reference Number */}
            <div className="my-6 p-4 bg-green-50 rounded-xl border border-green-200">
              <p className="text-sm text-gray-600 mb-2">Your Reference Number</p>
              <div className="font-mono text-2xl sm:text-3xl font-bold text-green-800 tracking-wider">
                {orderSuccess?.referenceNumber}
              </div>
            </div>

            {/* Instructions */}
            <div className="space-y-3 text-left">
              <div className="p-4 bg-blue-50 rounded-lg border border-blue-200">
                <h4 className="font-semibold text-blue-800 mb-2 flex items-center">
                  <DollarSign className="w-4 h-4 mr-2" />
                  Payment Instructions
                </h4>
                <p className="text-sm text-blue-700">
                  Please bring this reference number to pay over the counter at the designated location.
                </p>
              </div>
              
              <div className="p-4 bg-orange-50 rounded-lg border border-orange-200">
                <h4 className="font-semibold text-orange-800 mb-2 flex items-center">
                  <Package className="w-4 h-4 mr-2" />
                  Pickup Information
                </h4>
                <p className="text-sm text-orange-700">
                  You will be notified when your order is ready for pickup. Keep this reference number safe!
                </p>
              </div>
            </div>

            <Button 
              onClick={() => setOrderSuccess(null)} 
              className="w-full mt-6 h-11"
              size="lg"
            >
              Continue Shopping
            </Button>
          </div>
        </DialogContent>
      </Dialog>
      </div>
    </div>
  )
}