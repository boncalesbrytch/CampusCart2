import { Hono } from 'npm:hono'
import { cors } from 'npm:hono/cors'
import { logger } from 'npm:hono/logger'
import { createClient } from 'npm:@supabase/supabase-js'
import * as kv from './kv_store.tsx'

const app = new Hono()

app.use('*', cors({
  origin: '*',
  allowMethods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowHeaders: ['Content-Type', 'Authorization'],
}))

app.use('*', logger(console.log))

const supabase = createClient(
  Deno.env.get('SUPABASE_URL')!,
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
)

// Initialize storage bucket
const bucketName = 'make-dfdaa760-campus-cart'
const { data: buckets } = await supabase.storage.listBuckets()
const bucketExists = buckets?.some(bucket => bucket.name === bucketName)
if (!bucketExists) {
  await supabase.storage.createBucket(bucketName, { public: false })
}

// Auth signup route
app.post('/make-server-dfdaa760/signup', async (c) => {
  try {
    const { email, password, name, role } = await c.req.json()
    
    const { data, error } = await supabase.auth.admin.createUser({
      email,
      password,
      user_metadata: { name, role: role || 'student' },
      // Automatically confirm the user's email since an email server hasn't been configured.
      email_confirm: true
    })

    if (error) {
      console.log('Signup error:', error)
      return c.json({ error: 'Failed to create user: ' + error.message }, 400)
    }

    // Store user profile in KV store
    await kv.set(`user:${data.user.id}`, {
      id: data.user.id,
      email,
      name,
      role: role || 'student',
      createdAt: new Date().toISOString()
    })

    return c.json({ user: data.user })
  } catch (error) {
    console.log('Signup route error:', error)
    return c.json({ error: 'Internal server error during signup' }, 500)
  }
})

// Get user profile
app.get('/make-server-dfdaa760/profile', async (c) => {
  try {
    const accessToken = c.req.header('Authorization')?.split(' ')[1]
    const { data: { user }, error } = await supabase.auth.getUser(accessToken)
    
    if (!user?.id) {
      return c.json({ error: 'Unauthorized' }, 401)
    }

    const profile = await kv.get(`user:${user.id}`)
    return c.json({ profile })
  } catch (error) {
    console.log('Profile fetch error:', error)
    return c.json({ error: 'Failed to fetch profile' }, 500)
  }
})

// Products endpoints
app.post('/make-server-dfdaa760/products', async (c) => {
  try {
    const accessToken = c.req.header('Authorization')?.split(' ')[1]
    const { data: { user }, error } = await supabase.auth.getUser(accessToken)
    
    if (!user?.id) {
      return c.json({ error: 'Unauthorized' }, 401)
    }

    const userProfile = await kv.get(`user:${user.id}`)
    if (userProfile?.role !== 'admin') {
      return c.json({ error: 'Admin access required' }, 403)
    }

    const product = await c.req.json()
    const productId = crypto.randomUUID()
    
    const newProduct = {
      id: productId,
      ...product,
      createdBy: user.id,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    }

    await kv.set(`product:${productId}`, newProduct)
    return c.json({ product: newProduct })
  } catch (error) {
    console.log('Product creation error:', error)
    return c.json({ error: 'Failed to create product' }, 500)
  }
})

app.get('/make-server-dfdaa760/products', async (c) => {
  try {
    const products = await kv.getByPrefix('product:')
    return c.json({ products })
  } catch (error) {
    console.log('Products fetch error:', error)
    return c.json({ error: 'Failed to fetch products' }, 500)
  }
})

app.put('/make-server-dfdaa760/products/:id', async (c) => {
  try {
    const accessToken = c.req.header('Authorization')?.split(' ')[1]
    const { data: { user }, error } = await supabase.auth.getUser(accessToken)
    
    if (!user?.id) {
      return c.json({ error: 'Unauthorized' }, 401)
    }

    const userProfile = await kv.get(`user:${user.id}`)
    if (userProfile?.role !== 'admin') {
      return c.json({ error: 'Admin access required' }, 403)
    }

    const productId = c.req.param('id')
    const updates = await c.req.json()
    
    const existingProduct = await kv.get(`product:${productId}`)
    if (!existingProduct) {
      return c.json({ error: 'Product not found' }, 404)
    }

    const updatedProduct = {
      ...existingProduct,
      ...updates,
      updatedAt: new Date().toISOString()
    }

    await kv.set(`product:${productId}`, updatedProduct)
    return c.json({ product: updatedProduct })
  } catch (error) {
    console.log('Product update error:', error)
    return c.json({ error: 'Failed to update product' }, 500)
  }
})

app.delete('/make-server-dfdaa760/products/:id', async (c) => {
  try {
    const accessToken = c.req.header('Authorization')?.split(' ')[1]
    const { data: { user }, error } = await supabase.auth.getUser(accessToken)
    
    if (!user?.id) {
      return c.json({ error: 'Unauthorized' }, 401)
    }

    const userProfile = await kv.get(`user:${user.id}`)
    if (userProfile?.role !== 'admin') {
      return c.json({ error: 'Admin access required' }, 403)
    }

    const productId = c.req.param('id')
    await kv.del(`product:${productId}`)
    
    return c.json({ success: true })
  } catch (error) {
    console.log('Product deletion error:', error)
    return c.json({ error: 'Failed to delete product' }, 500)
  }
})

// Image upload endpoint
app.post('/make-server-dfdaa760/upload-image', async (c) => {
  try {
    const accessToken = c.req.header('Authorization')?.split(' ')[1]
    const { data: { user }, error } = await supabase.auth.getUser(accessToken)
    
    if (!user?.id) {
      return c.json({ error: 'Unauthorized' }, 401)
    }

    const userProfile = await kv.get(`user:${user.id}`)
    if (userProfile?.role !== 'admin') {
      return c.json({ error: 'Admin access required' }, 403)
    }

    const formData = await c.req.formData()
    const file = formData.get('image') as File
    
    if (!file) {
      return c.json({ error: 'No file provided' }, 400)
    }

    const fileExt = file.name.split('.').pop()
    const fileName = `${crypto.randomUUID()}.${fileExt}`
    
    const { data, error: uploadError } = await supabase.storage
      .from(bucketName)
      .upload(fileName, file)

    if (uploadError) {
      console.log('Image upload error:', uploadError)
      return c.json({ error: 'Failed to upload image' }, 500)
    }

    const { data: signedUrl } = await supabase.storage
      .from(bucketName)
      .createSignedUrl(fileName, 60 * 60 * 24 * 365) // 1 year

    return c.json({ imageUrl: signedUrl?.signedUrl, fileName })
  } catch (error) {
    console.log('Image upload route error:', error)
    return c.json({ error: 'Failed to upload image' }, 500)
  }
})

// Orders endpoints
app.post('/make-server-dfdaa760/orders', async (c) => {
  try {
    const accessToken = c.req.header('Authorization')?.split(' ')[1]
    const { data: { user }, error } = await supabase.auth.getUser(accessToken)
    
    if (!user?.id) {
      return c.json({ error: 'Unauthorized' }, 401)
    }

    const { items, total, customerInfo } = await c.req.json()
    const orderId = crypto.randomUUID()
    const referenceNumber = Math.random().toString(36).substring(2, 8).toUpperCase()
    
    // Validate customer info for students
    const userProfile = await kv.get(`user:${user.id}`)
    if (userProfile?.role !== 'admin' && (!customerInfo?.name || !customerInfo?.studentId)) {
      return c.json({ error: 'Customer name and student ID are required' }, 400)
    }
    
    const order = {
      id: orderId,
      referenceNumber,
      userId: user.id,
      items,
      total,
      status: 'pending',
      paymentStatus: 'pending',
      customerInfo: customerInfo || null,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    }

    await kv.set(`order:${orderId}`, order)
    await kv.set(`order_ref:${referenceNumber}`, orderId)
    
    return c.json({ order })
  } catch (error) {
    console.log('Order creation error:', error)
    return c.json({ error: 'Failed to create order' }, 500)
  }
})

app.get('/make-server-dfdaa760/orders', async (c) => {
  try {
    const accessToken = c.req.header('Authorization')?.split(' ')[1]
    const { data: { user }, error } = await supabase.auth.getUser(accessToken)
    
    if (!user?.id) {
      return c.json({ error: 'Unauthorized' }, 401)
    }

    const userProfile = await kv.get(`user:${user.id}`)
    let orders = await kv.getByPrefix('order:')
    
    // Filter orders based on user role
    if (userProfile?.role !== 'admin') {
      orders = orders.filter(order => order.userId === user.id)
    }
    
    return c.json({ orders })
  } catch (error) {
    console.log('Orders fetch error:', error)
    return c.json({ error: 'Failed to fetch orders' }, 500)
  }
})

app.put('/make-server-dfdaa760/orders/:id/status', async (c) => {
  try {
    const accessToken = c.req.header('Authorization')?.split(' ')[1]
    const { data: { user }, error } = await supabase.auth.getUser(accessToken)
    
    if (!user?.id) {
      return c.json({ error: 'Unauthorized' }, 401)
    }

    const userProfile = await kv.get(`user:${user.id}`)
    if (userProfile?.role !== 'admin') {
      return c.json({ error: 'Admin access required' }, 403)
    }

    const orderId = c.req.param('id')
    const { status, paymentStatus } = await c.req.json()
    
    const existingOrder = await kv.get(`order:${orderId}`)
    if (!existingOrder) {
      return c.json({ error: 'Order not found' }, 404)
    }

    const updatedOrder = {
      ...existingOrder,
      ...(status && { status }),
      ...(paymentStatus && { paymentStatus }),
      updatedAt: new Date().toISOString()
    }

    await kv.set(`order:${orderId}`, updatedOrder)
    return c.json({ order: updatedOrder })
  } catch (error) {
    console.log('Order status update error:', error)
    return c.json({ error: 'Failed to update order status' }, 500)
  }
})

Deno.serve(app.fetch)