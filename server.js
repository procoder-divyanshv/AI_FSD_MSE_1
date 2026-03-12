require('dotenv').config({ path: '../.env' });
const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');

const app = express();
app.use(express.json());
app.use(cors());


const MONGO_URI = process.env.MONGO_URI;
if (!MONGO_URI) {
    console.error("ERROR: MONGO_URI is not defined in your .env file.");
    process.exit(1);
}

mongoose.connect(MONGO_URI)
    .then(() => console.log("MongoDB Connected Successfully"))
    .catch(err => {
        console.error("MongoDB Connection Error:", err.message);
        process.exit(1);
    });

const productSchema = new mongoose.Schema({
    productName: { type: String, required: [true, 'Product name is required'], trim: true },
    productCode: { type: String, required: [true, 'Product code is required'], unique: true, trim: true },
    supplierName: { type: String, required: [true, 'Supplier name is required'], trim: true },
    category: { type: String, required: true }, // Added this to make the category endpoint work
    quantityInStock: { type: Number, required: true, min: [0, 'Quantity cannot be negative'] },
    unitPrice: { type: Number, required: true, min: [0.01, 'Unit price must be a positive value'] },
    reorderLevel: { type: Number, required: true, validate: {
        validator: (v) => v > 0,
        message: 'Reorder level must be greater than 0'
    }},
    status: { type: String, default: 'Available', enum: ['Available', 'Out of Stock', 'Discontinued'] }
}, { timestamps: true });

const Product = mongoose.model('Product', productSchema);


app.get('/products/search', async (req, res) => {
    try {
        const { name } = req.query;
        const products = await Product.find({ productName: { $regex: name, $options: 'i' } });
        res.status(200).json(products);
    } catch (error) { res.status(500).json({ message: error.message }); }
});

app.get('/products/category', async (req, res) => {
    try {
        const { cat } = req.query;
        const products = await Product.find({ category: cat });
        res.status(200).json(products);
    } catch (error) { res.status(500).json({ message: error.message }); }
});


app.post('/products', async (req, res) => {
    try {
        const newProduct = new Product(req.body);
        await newProduct.save();
        res.status(201).json(newProduct);
    } catch (error) { res.status(400).json({ message: error.message }); }
});

app.get('/products', async (req, res) => {
    try {
        const products = await Product.find();
        res.status(200).json(products);
    } catch (error) { res.status(500).json({ message: error.message }); }
});

app.get('/products/:id', async (req, res) => {
    try {
        const product = await Product.findById(req.params.id);
        if (!product) return res.status(404).json({ message: 'Product not found' });
        res.status(200).json(product);
    } catch (error) { res.status(500).json({ message: error.message }); }
});

app.put('/products/:id', async (req, res) => {
    try {
        const updatedProduct = await Product.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
        if (!updatedProduct) return res.status(404).json({ message: 'Product not found' });
        res.status(200).json(updatedProduct);
    } catch (error) { res.status(400).json({ message: error.message }); }
});

app.delete('/products/:id', async (req, res) => {
    try {
        const product = await Product.findByIdAndDelete(req.params.id);
        if (!product) return res.status(404).json({ message: 'Product not found' });
        res.status(200).json({ message: 'Product deleted successfully' });
    } catch (error) { res.status(500).json({ message: error.message }); }
});


const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
    console.log(`🚀 Server running on port ${PORT}`);
});