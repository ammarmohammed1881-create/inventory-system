/**
 * Database Seed Script - Sample Data
 * Run: npm run seed
 */

require('dotenv').config({ path: '../.env' });
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const User = require('../models/User');
const Category = require('../models/Category');
const Supplier = require('../models/Supplier');
const Product = require('../models/Product');
const { Warehouse } = require('../models/index');

const connectDB = async () => {
  await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/inventory_db');
  console.log('✅ MongoDB Connected for seeding');
};

const seedData = async () => {
  await connectDB();

  // Clear existing data
  console.log('🗑️  Clearing existing data...');
  await Promise.all([
    User.deleteMany({}),
    Category.deleteMany({}),
    Supplier.deleteMany({}),
    Product.deleteMany({}),
    Warehouse.deleteMany({})
  ]);

  // Create warehouse
  console.log('🏭 Creating warehouses...');
  const mainWarehouse = await Warehouse.create({
    name: 'Main Warehouse',
    code: 'WH001',
    address: { street: '123 Warehouse Ave', city: 'New York', state: 'NY', country: 'USA', zipCode: '10001' },
    phone: '+1-555-0100',
    email: 'main@warehouse.com',
    capacity: 10000
  });

  // Create users
  console.log('👥 Creating users...');
  const users = await User.create([
    {
      name: 'Admin User',
      email: 'admin@inventory.com',
      password: 'Admin@123',
      role: 'admin',
      warehouse: mainWarehouse._id,
      isActive: true
    },
    {
      name: 'John Manager',
      email: 'manager@inventory.com',
      password: 'Manager@123',
      role: 'manager',
      warehouse: mainWarehouse._id,
      isActive: true
    },
    {
      name: 'Jane Staff',
      email: 'staff@inventory.com',
      password: 'Staff@123',
      role: 'staff',
      warehouse: mainWarehouse._id,
      isActive: true
    }
  ]);

  // Create categories
  console.log('📂 Creating categories...');
  const categories = await Category.create([
    { name: 'Electronics', description: 'Electronic devices and accessories', color: '#6366f1', icon: 'cpu', createdBy: users[0]._id },
    { name: 'Clothing', description: 'Apparel and fashion items', color: '#ec4899', icon: 'shirt', createdBy: users[0]._id },
    { name: 'Food & Beverages', description: 'Consumable food products', color: '#f59e0b', icon: 'coffee', createdBy: users[0]._id },
    { name: 'Office Supplies', description: 'Stationery and office equipment', color: '#10b981', icon: 'briefcase', createdBy: users[0]._id },
    { name: 'Health & Beauty', description: 'Personal care and health products', color: '#14b8a6', icon: 'heart', createdBy: users[0]._id },
    { name: 'Sports & Fitness', description: 'Sports equipment and accessories', color: '#f97316', icon: 'activity', createdBy: users[0]._id }
  ]);

  // Create suppliers
  console.log('🏪 Creating suppliers...');
  const suppliers = await Supplier.create([
    {
      name: 'TechCorp International',
      email: 'orders@techcorp.com',
      phone: '+1-555-0201',
      address: { street: '500 Tech Park', city: 'San Jose', state: 'CA', country: 'USA', zipCode: '95110' },
      contactPerson: 'Michael Tech',
      paymentTerms: 'net30',
      rating: 5,
      createdBy: users[0]._id
    },
    {
      name: 'Fashion World Suppliers',
      email: 'supply@fashionworld.com',
      phone: '+1-555-0202',
      address: { street: '200 Fashion Blvd', city: 'Los Angeles', state: 'CA', country: 'USA', zipCode: '90001' },
      contactPerson: 'Sarah Fashion',
      paymentTerms: 'net15',
      rating: 4,
      createdBy: users[0]._id
    },
    {
      name: 'Global Foods Ltd',
      email: 'wholesale@globalfoods.com',
      phone: '+1-555-0203',
      address: { street: '100 Food Street', city: 'Chicago', state: 'IL', country: 'USA', zipCode: '60601' },
      contactPerson: 'David Foods',
      paymentTerms: 'net60',
      rating: 4,
      createdBy: users[0]._id
    }
  ]);

  // Create products
  console.log('📦 Creating products...');
  const expirySoon = new Date();
  expirySoon.setDate(expirySoon.getDate() + 15);
  const expiryLater = new Date();
  expiryLater.setMonth(expiryLater.getMonth() + 6);

  await Product.create([
    {
      name: 'MacBook Pro 16"',
      sku: 'ELEC-001',
      description: 'Apple MacBook Pro with M3 chip, 16" display',
      category: categories[0]._id,
      supplier: suppliers[0]._id,
      warehouse: mainWarehouse._id,
      purchasePrice: 1800,
      sellingPrice: 2499,
      quantity: 25,
      reorderLevel: 5,
      unit: 'piece',
      taxRate: 0,
      tags: ['apple', 'laptop', 'premium'],
      createdBy: users[0]._id
    },
    {
      name: 'iPhone 15 Pro',
      sku: 'ELEC-002',
      description: 'Apple iPhone 15 Pro, 256GB',
      category: categories[0]._id,
      supplier: suppliers[0]._id,
      warehouse: mainWarehouse._id,
      purchasePrice: 800,
      sellingPrice: 1199,
      quantity: 50,
      reorderLevel: 10,
      unit: 'piece',
      createdBy: users[0]._id
    },
    {
      name: 'Samsung Galaxy S24',
      sku: 'ELEC-003',
      description: 'Samsung Galaxy S24, 128GB',
      category: categories[0]._id,
      supplier: suppliers[0]._id,
      warehouse: mainWarehouse._id,
      purchasePrice: 650,
      sellingPrice: 899,
      quantity: 3,
      reorderLevel: 8,
      unit: 'piece',
      createdBy: users[0]._id
    },
    {
      name: 'Wireless Earbuds Pro',
      sku: 'ELEC-004',
      description: 'Premium noise-cancelling wireless earbuds',
      category: categories[0]._id,
      supplier: suppliers[0]._id,
      warehouse: mainWarehouse._id,
      purchasePrice: 80,
      sellingPrice: 149,
      quantity: 0,
      reorderLevel: 15,
      unit: 'piece',
      createdBy: users[0]._id
    },
    {
      name: 'Men\'s Classic T-Shirt',
      sku: 'CLTH-001',
      description: 'Premium cotton t-shirt for men',
      category: categories[1]._id,
      supplier: suppliers[1]._id,
      warehouse: mainWarehouse._id,
      purchasePrice: 8,
      sellingPrice: 24.99,
      quantity: 200,
      reorderLevel: 30,
      unit: 'piece',
      createdBy: users[0]._id
    },
    {
      name: 'Women\'s Yoga Pants',
      sku: 'CLTH-002',
      description: 'Comfortable stretch yoga pants',
      category: categories[1]._id,
      supplier: suppliers[1]._id,
      warehouse: mainWarehouse._id,
      purchasePrice: 18,
      sellingPrice: 49.99,
      quantity: 120,
      reorderLevel: 20,
      unit: 'piece',
      createdBy: users[0]._id
    },
    {
      name: 'Organic Green Tea',
      sku: 'FOOD-001',
      description: 'Premium organic green tea, 100 bags',
      category: categories[2]._id,
      supplier: suppliers[2]._id,
      warehouse: mainWarehouse._id,
      purchasePrice: 5,
      sellingPrice: 12.99,
      quantity: 150,
      reorderLevel: 25,
      expiryDate: expirySoon,
      unit: 'pack',
      createdBy: users[0]._id
    },
    {
      name: 'Dark Roast Coffee',
      sku: 'FOOD-002',
      description: 'Premium dark roast coffee beans, 1kg',
      category: categories[2]._id,
      supplier: suppliers[2]._id,
      warehouse: mainWarehouse._id,
      purchasePrice: 12,
      sellingPrice: 24.99,
      quantity: 80,
      reorderLevel: 15,
      expiryDate: expiryLater,
      unit: 'kg',
      createdBy: users[0]._id
    },
    {
      name: 'Premium Ballpoint Pens (Box)',
      sku: 'OFFC-001',
      description: 'Box of 50 premium ballpoint pens',
      category: categories[3]._id,
      supplier: suppliers[2]._id,
      warehouse: mainWarehouse._id,
      purchasePrice: 10,
      sellingPrice: 19.99,
      quantity: 5,
      reorderLevel: 10,
      unit: 'box',
      createdBy: users[0]._id
    },
    {
      name: 'Yoga Mat Premium',
      sku: 'SPRT-001',
      description: 'Non-slip premium yoga mat, 6mm',
      category: categories[5]._id,
      supplier: suppliers[1]._id,
      warehouse: mainWarehouse._id,
      purchasePrice: 25,
      sellingPrice: 59.99,
      quantity: 60,
      reorderLevel: 10,
      unit: 'piece',
      createdBy: users[0]._id
    }
  ]);

  console.log('\n✅ Seed data created successfully!\n');
  console.log('📋 Login Credentials:');
  console.log('  Admin:   admin@inventory.com   / Admin@123');
  console.log('  Manager: manager@inventory.com / Manager@123');
  console.log('  Staff:   staff@inventory.com   / Staff@123\n');

  await mongoose.connection.close();
  process.exit(0);
};

seedData().catch(err => {
  console.error('❌ Seed failed:', err.message);
  process.exit(1);
});
