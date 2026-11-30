import dotenv from "dotenv"
import mongoose from "mongoose"
import app from "./app.js"

dotenv.config();

const PORT = process.env.PORT || 8000;

mongoose.connect(process.env.DB_CONNECTION)
  .then(() => {
    console.log("Database connected successfully")

    app.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`)
    });
  })
  .catch((err) => {
    console.error("Database connection failed:", err.message)
  })