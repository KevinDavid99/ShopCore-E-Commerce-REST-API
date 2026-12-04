import express from "express"
import authRoutes from './routes/authRoute.js'
import userRoute from './routes/userRoute.js'
import categoryRoutes from './routes/categoryRoute.js'
import productRoutes from './routes/productRoute.js'
import cartRouter from './routes/cartRoute.js'
import orderRouter from './routes/orderRoute.js'
import reviewRouter from './routes/reviewRoute.js'
import reviewsRouter from './routes/reviewRoute.js'
import paymentRoute from './routes/paymentRoute.js'

const app = express()
app.use(express.json())

app.use("/api/v1/auth", authRoutes)
app.use("/api/v1/users", userRoute)
app.use('/api/v1/categories', categoryRoutes)
app.use('/api/v1/products', productRoutes)
app.use('/api/v1/cart', cartRouter)
app.use('/api/v1/orders', orderRouter)
app.use('/api/v1/products', reviewRouter)
app.use('/api/v1', reviewsRouter)
app.use('/api/v1/payments', paymentRoute)

export default app