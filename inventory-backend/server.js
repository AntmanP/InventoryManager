import express from "express";
import mongoose from "mongoose";
import cors from "cors";
import multer from "multer";
import path from "path";
import Item from "./models/Item.js";

const app = express();
app.use(cors());
app.use(express.json());
app.use("/uploads", express.static("uploads"));

// Use environment variables for Railway deployment
const PORT = process.env.PORT || 5000;
const MONGODB_URI = process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/inventoryDB";

console.log("🔗 Connecting to MongoDB...");

// MongoDB connection with better error handling
mongoose.connect(MONGODB_URI)
  .then(() => console.log("✅ Connected to MongoDB"))
  .catch(err => console.error("❌ MongoDB connection error:", err));

// Image upload setup
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, "uploads/"),
  filename: (req, file, cb) => cb(null, Date.now() + "-" + file.originalname),
});
const upload = multer({ storage });

// Health check endpoint
app.get("/", (req, res) => {
  res.json({ 
    message: "📦 Inventory API is running!", 
    version: "1.0.0",
    endpoints: {
      items: "/api/items",
      health: "/health"
    }
  });
});

app.get("/health", (req, res) => {
  res.json({ status: "healthy", timestamp: new Date().toISOString() });
});

// Add item
app.post("/api/items", upload.single("image"), async (req, res) => {
  try {
    const { name, quantity } = req.body;
    const newItem = new Item({
      name,
      quantity,
      imageUrl: req.file ? req.file.filename : null,
    });
    await newItem.save();
    console.log("✅ Item added:", newItem.name);
    res.status(201).json(newItem);
  } catch (error) {
    console.error("❌ Error adding item:", error.message);
    res.status(400).json({ error: error.message });
  }
});

// Get items + search
app.get("/api/items", async (req, res) => {
  try {
    const { q } = req.query;
    const filter = q ? { name: new RegExp(q, "i") } : {};
    const items = await Item.find(filter).sort({ createdAt: -1 });
    console.log(`📋 Retrieved ${items.length} items`);
    res.json(items);
  } catch (error) {
    console.error("❌ Error getting items:", error.message);
    res.status(500).json({ error: error.message });
  }
});

// Update item
app.put("/api/items/:id", upload.single("image"), async (req, res) => {
  try {
    const { id } = req.params;
    const { name, quantity } = req.body;
    const updateData = { name, quantity };

    if (req.file) updateData.imageUrl = req.file.filename;

    if (quantity == 0) {
      await Item.findByIdAndDelete(id);
      console.log("🗑️ Item deleted (quantity 0)");
      return res.json({ message: "Item deleted (quantity 0)" });
    }

    const updatedItem = await Item.findByIdAndUpdate(id, updateData, { new: true });
    console.log("✏️ Item updated:", updatedItem.name);
    res.json(updatedItem);
  } catch (error) {
    console.error("❌ Error updating item:", error.message);
    res.status(400).json({ error: error.message });
  }
});

// Delete item
app.delete("/api/items/:id", async (req, res) => {
  try {
    await Item.findByIdAndDelete(req.params.id);
    console.log("🗑️ Item deleted");
    res.json({ message: "Item deleted" });
  } catch (error) {
    console.error("❌ Error deleting item:", error.message);
    res.status(400).json({ error: error.message });
  }
});

app.listen(PORT, () => {
  console.log(`✅ Server running on port ${PORT}`);
  console.log(`🌍 Environment: ${process.env.NODE_ENV || 'development'}`);
});