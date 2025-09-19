import React, { useState, useEffect } from 'react'
import { useAuth } from '../contexts/AuthContext'
import { Button } from './ui/button'
import { Card, CardContent, CardHeader, CardTitle } from './ui/card'
import { Badge } from './ui/badge'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select'
import { Input } from './ui/input'
import { Alert, AlertDescription } from './ui/alert'
import { Clock, CheckCircle, Package, DollarSign, Search, X } from 'lucide-react'
import { projectId, publicAnonKey } from '../utils/supabase/info'

interface OrderItem {
  productId: string
  name: string
  price: number
  quantity: number
}

interface Order {
  id: string
  referenceNumber: string
  userId: string
  items: OrderItem[]
  total: number
  status: 'pending' | 'processing' | 'ready' | 'completed' | 'cancelled'
  paymentStatus: 'pending' | 'paid' | 'refunded'
  customerInfo?: {
    name: string
    studentId: string
  }
  createdAt: string
  updatedAt: string
}

export const OrderManagement: React.FC = () => {
  const { accessToken, user } = useAuth()
  const [orders, setOrders] = useState<Order[]>([])
  const [filteredOrders, setFilteredOrders] = useState<Order[]>([])
  const [searchQuery, setSearchQuery] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [updatingOrder, setUpdatingOrder] = useState<string | null>(null)

  const isAdmin = user?.role === 'admin'

  const fetchOrders = async () => {
    try {
      const response = await fetch(`https://${projectId}.supabase.co/functions/v1/make-server-dfdaa760/orders`, {
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
      })

      if (response.ok) {
        const { orders } = await response.json()
        setOrders(orders || [])
        setFilteredOrders(orders || [])
      } else {
        setError('Failed to fetch orders')
      }
    } catch (err) {
      console.error('Fetch orders error:', err)
      setError('Failed to fetch orders')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (accessToken) {
      fetchOrders()
    }
  }, [accessToken])

  // Filter orders based on search query
  useEffect(() => {
    if (!searchQuery.trim()) {
      setFilteredOrders(orders)
    } else {
      const filtered = orders.filter(order => 
        order.referenceNumber.toLowerCase().includes(searchQuery.toLowerCase())
      )
      setFilteredOrders(filtered)
    }
  }, [orders, searchQuery])

  const handleSearch = () => {
    // Search is handled automatically by the useEffect above
    // This function is here for potential future search button functionality
  }

  const clearSearch = () => {
    setSearchQuery('')
  }

  const updateOrderStatus = async (orderId: string, status?: string, paymentStatus?: string) => {
    setUpdatingOrder(orderId)
    setError('')

    try {
      const response = await fetch(`https://${projectId}.supabase.co/functions/v1/make-server-dfdaa760/orders/${orderId}/status`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ status, paymentStatus }),
      })

      if (response.ok) {
        await fetchOrders()
      } else {
        const { error } = await response.json()
        setError(error || 'Failed to update order')
      }
    } catch (err) {
      console.error('Update order error:', err)
      setError('Failed to update order')
    } finally {
      setUpdatingOrder(null)
    }
  }

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'pending':
        return <Clock className="w-4 h-4" />
      case 'processing':
        return <Package className="w-4 h-4" />
      case 'ready':
        return <CheckCircle className="w-4 h-4" />
      case 'completed':
        return <CheckCircle className="w-4 h-4" />
      default:
        return <Clock className="w-4 h-4" />
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending':
        return 'bg-yellow-100 text-yellow-800'
      case 'processing':
        return 'bg-blue-100 text-blue-800'
      case 'ready':
        return 'bg-green-100 text-green-800'
      case 'completed':
        return 'bg-gray-100 text-gray-800'
      case 'cancelled':
        return 'bg-red-100 text-red-800'
      default:
        return 'bg-gray-100 text-gray-800'
    }
  }

  const getPaymentStatusColor = (status: string) => {
    switch (status) {
      case 'pending':
        return 'bg-yellow-100 text-yellow-800'
      case 'paid':
        return 'bg-green-100 text-green-800'
      case 'refunded':
        return 'bg-red-100 text-red-800'
      default:
        return 'bg-gray-100 text-gray-800'
    }
  }

  if (loading) {
    return <div className="flex justify-center py-8">Loading orders...</div>
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-6 lg:py-8">
        <div className="mb-6 sm:mb-8">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h2 className="text-2xl sm:text-3xl font-bold text-gray-900">
                {isAdmin ? 'Order Management' : 'My Orders'}
              </h2>
              <p className="text-gray-600 mt-1 text-sm sm:text-base">
                {isAdmin 
                  ? 'Manage all customer orders and their status' 
                  : 'Track your orders and their status'
                }
              </p>
            </div>
          
            {/* Search functionality for admins only */}
            {isAdmin && (
              <div className="flex items-center space-x-2 w-full sm:max-w-sm">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                  <Input
                    type="text"
                    placeholder="Search by reference number..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-10 pr-10 h-10 sm:h-11"
                  />
                  {searchQuery && (
                    <button
                      onClick={clearSearch}
                      className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>
                <Button onClick={handleSearch} variant="outline" size="sm" className="hidden sm:flex">
                  Search
                </Button>
              </div>
            )}
        </div>
      </div>

      {error && (
        <Alert variant="destructive" className="mb-6">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {/* Show search results info for admins */}
      {isAdmin && searchQuery && (
        <div className="mb-4">
          <p className="text-sm text-gray-600">
            {filteredOrders.length === 0 
              ? `No orders found matching "${searchQuery}"`
              : `Found ${filteredOrders.length} order${filteredOrders.length === 1 ? '' : 's'} matching "${searchQuery}"`
            }
          </p>
        </div>
      )}

      {(isAdmin ? filteredOrders.length === 0 && !searchQuery : orders.length === 0) ? (
        <div className="text-center py-12">
          <p className="text-gray-500">
            {isAdmin ? 'No orders found.' : 'You haven\'t placed any orders yet.'}
          </p>
        </div>
      ) : (
        <div className="space-y-4 sm:space-y-6">
          {(isAdmin ? filteredOrders : orders).map((order) => (
            <Card key={order.id} className="overflow-hidden">
              <CardHeader className="pb-4">
                <div className="flex flex-col sm:flex-row sm:items-start gap-3">
                  <div className="flex-1 min-w-0">
                    <CardTitle className="flex items-center space-x-2 text-lg sm:text-xl">
                      <span className="truncate">Order #{order.referenceNumber}</span>
                    </CardTitle>
                    <div className="mt-2 space-y-1">
                      <p className="text-sm text-gray-600">
                        Placed on {new Date(order.createdAt).toLocaleDateString()}
                      </p>
                      {/* Show customer info for admins */}
                      {isAdmin && order.customerInfo && (
                        <div className="text-sm text-gray-700 space-y-0.5">
                          <p><span className="font-medium">Customer:</span> {order.customerInfo.name}</p>
                          <p><span className="font-medium">Student ID:</span> {order.customerInfo.studentId}</p>
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="flex flex-row sm:flex-col gap-2 sm:items-end">
                    <Badge className={`${getStatusColor(order.status)} text-xs`}>
                      <div className="flex items-center space-x-1">
                        {getStatusIcon(order.status)}
                        <span className="capitalize">{order.status}</span>
                      </div>
                    </Badge>
                    <Badge className={`${getPaymentStatusColor(order.paymentStatus)} text-xs`}>
                      <div className="flex items-center space-x-1">
                        <DollarSign className="w-3 h-3" />
                        <span className="capitalize">{order.paymentStatus}</span>
                      </div>
                    </Badge>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {/* Order Items */}
                  <div>
                    <h4 className="font-medium mb-3 text-gray-900">Items:</h4>
                    <div className="space-y-3">
                      {order.items.map((item, index) => (
                        <div key={index} className="flex justify-between items-start sm:items-center gap-3 py-2 px-3 bg-gray-50 rounded-lg">
                          <div className="flex-1 min-w-0">
                            <span className="font-medium text-sm sm:text-base block truncate">{item.name}</span>
                            <span className="text-gray-500 text-xs sm:text-sm">
                              ₱{item.price.toFixed(2)} × {item.quantity}
                            </span>
                          </div>
                          <span className="font-semibold text-sm sm:text-base text-gray-900 shrink-0">
                            ₱{(item.price * item.quantity).toFixed(2)}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Total */}
                  <div className="flex justify-between items-center pt-4 border-t border-gray-200">
                    <span className="text-base sm:text-lg font-semibold text-gray-900">Total:</span>
                    <span className="text-lg sm:text-xl font-bold text-blue-600">₱{order.total.toFixed(2)}</span>
                  </div>

                  {/* Admin Controls */}
                  {isAdmin && (
                    <div className="pt-4 border-t border-gray-200">
                      <div className="flex flex-col sm:flex-row gap-4">
                        <div className="flex-1 space-y-2">
                          <label className="text-sm font-medium text-gray-700">Order Status:</label>
                          <Select
                            value={order.status}
                            onValueChange={(value) => updateOrderStatus(order.id, value)}
                            disabled={updatingOrder === order.id}
                          >
                            <SelectTrigger className="w-full h-10">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="pending">Pending</SelectItem>
                              <SelectItem value="processing">Processing</SelectItem>
                              <SelectItem value="ready">Ready</SelectItem>
                              <SelectItem value="completed">Completed</SelectItem>
                              <SelectItem value="cancelled">Cancelled</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>

                        <div className="flex-1 space-y-2">
                          <label className="text-sm font-medium text-gray-700">Payment Status:</label>
                          <Select
                            value={order.paymentStatus}
                            onValueChange={(value) => updateOrderStatus(order.id, undefined, value)}
                            disabled={updatingOrder === order.id}
                          >
                            <SelectTrigger className="w-full h-10">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="pending">Pending</SelectItem>
                              <SelectItem value="paid">Paid</SelectItem>
                              <SelectItem value="refunded">Refunded</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                      </div>

                      {updatingOrder === order.id && (
                        <div className="flex items-center justify-center mt-3 text-blue-600">
                          <div className="w-4 h-4 border-2 border-blue-600 border-t-transparent rounded-full animate-spin mr-2"></div>
                          <span className="text-sm">Updating...</span>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Student Order Status */}
                  {!isAdmin && (
                    <div className="pt-4 border-t">
                      {order.status === 'ready' && (
                        <Alert>
                          <CheckCircle className="h-4 w-4" />
                          <AlertDescription>
                            Your order is ready for pickup! Present reference #{order.referenceNumber} to claim.
                          </AlertDescription>
                        </Alert>
                      )}
                      {order.paymentStatus === 'pending' && (
                        <Alert variant="destructive">
                          <DollarSign className="h-4 w-4" />
                          <AlertDescription>
                            Payment required. Please pay over the counter with reference #{order.referenceNumber}.
                          </AlertDescription>
                        </Alert>
                      )}
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
      </div>
    </div>
  )
}