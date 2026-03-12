const express = require('express');
const path = require('path');
const fs = require('fs');
const http = require('http');
const QRCode = require('qrcode');
const { Server } = require('socket.io');

const app = express();
const server = http.createServer(app);
const io = new Server(server);
const PORT = process.env.PORT || 3000;

const DATA_DIR = path.join(__dirname, 'data');
const ORDERS_FILE = path.join(DATA_DIR, 'orders.json');

if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
if (!fs.existsSync(ORDERS_FILE)) fs.writeFileSync(ORDERS_FILE, '[]', 'utf8');

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

const tables = ['T1', 'T2', 'T3', 'T4', 'T5', 'T6'].map((code, i) => ({
  id: i + 1,
  code,
  name: `Table ${i + 1}`
}));

const menu = [
  { id: 1, name: 'Paneer Tikka', price: 220, category: 'Starter' },
  { id: 2, name: 'Chicken Lollipop', price: 260, category: 'Starter' },
  { id: 3, name: 'Veg Hakka Noodles', price: 180, category: 'Main Course' },
  { id: 4, name: 'Chicken Biryani', price: 290, category: 'Main Course' },
  { id: 5, name: 'Butter Naan', price: 45, category: 'Bread' },
  { id: 6, name: 'Butter Chicken', price: 320, category: 'Main Course' },
  { id: 7, name: 'Cold Coffee', price: 120, category: 'Beverage' },
  { id: 8, name: 'Brownie with Ice Cream', price: 160, category: 'Dessert' }
];

function readOrders() {
  try {
    return JSON.parse(fs.readFileSync(ORDERS_FILE, 'utf8'));
  } catch {
    return [];
  }
}

function writeOrders(orders) {
  fs.writeFileSync(ORDERS_FILE, JSON.stringify(orders, null, 2), 'utf8');
}

app.get('/api/menu', (req, res) => {
  res.json(menu);
});

app.get('/api/tables', (req, res) => {
  res.json(tables);
});

app.get('/api/qr/:tableCode', async (req, res) => {
  try {
    const tableCode = String(req.params.tableCode || '').toUpperCase();
    const exists = tables.some(t => t.code === tableCode);
    if (!exists) return res.status(404).json({ error: 'Table not found' });

    const baseUrl = `${req.protocol}://${req.get('host')}`;
    const menuUrl = `${baseUrl}/menu.html?table=${encodeURIComponent(tableCode)}`;
    const dataUrl = await QRCode.toDataURL(menuUrl, { width: 320, margin: 1 });
    res.json({ tableCode, menuUrl, dataUrl });
  } catch (error) {
    res.status(500).json({ error: 'Failed to generate QR' });
  }
});

app.get('/api/orders', (req, res) => {
  const orders = readOrders().sort((a, b) => b.id - a.id);
  res.json(orders);
});

app.post('/api/orders', (req, res) => {
  try {
    const { tableCode, customerName, items, paymentMethod } = req.body;
    const table = String(tableCode || '').toUpperCase();
    const allowedPayments = ['UPI', 'Card', 'Cash'];

    if (!tables.some(t => t.code === table)) {
      return res.status(400).json({ error: 'Invalid table code' });
    }
    if (!Array.isArray(items) || !items.length) {
      return res.status(400).json({ error: 'No order items selected' });
    }
    if (!allowedPayments.includes(paymentMethod)) {
      return res.status(400).json({ error: 'Invalid payment method' });
    }

    const validItems = items.map(item => {
      const found = menu.find(m => m.id === Number(item.id));
      if (!found) throw new Error('Invalid menu item');
      const qty = Math.max(1, Number(item.qty || 1));
      return { id: found.id, name: found.name, price: found.price, qty };
    });

    const subtotal = validItems.reduce((sum, item) => sum + item.price * item.qty, 0);
    const orders = readOrders();
    const nextId = orders.length ? Math.max(...orders.map(o => o.id)) + 1 : 1;

    const order = {
      id: nextId,
      order_no: `ORD${Date.now().toString().slice(-8)}`,
      table_code: table,
      customer_name: customerName && customerName.trim() ? customerName.trim() : 'Guest',
      items: validItems,
      subtotal,
      payment_method: paymentMethod,
      payment_status: paymentMethod === 'Cash' ? 'Pay at Counter' : 'Paid',
      order_status: 'Received',
      created_at: new Date().toISOString()
    };

    orders.push(order);
    writeOrders(orders);
    io.emit('order:new', order);
    res.status(201).json(order);
  } catch (error) {
    res.status(400).json({ error: error.message || 'Failed to place order' });
  }
});

app.patch('/api/orders/:id/status', (req, res) => {
  try {
    const { status } = req.body;
    const allowed = ['Received', 'Preparing', 'Served', 'Completed'];
    if (!allowed.includes(status)) return res.status(400).json({ error: 'Invalid status' });

    const orders = readOrders();
    const index = orders.findIndex(o => o.id === Number(req.params.id));
    if (index === -1) return res.status(404).json({ error: 'Order not found' });

    orders[index].order_status = status;
    writeOrders(orders);
    io.emit('order:update', orders[index]);
    res.json(orders[index]);
  } catch {
    res.status(500).json({ error: 'Failed to update order status' });
  }
});

app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

io.on('connection', () => {
  console.log('Client connected');
});

server.listen(PORT, () => {
  console.log(`Restaurant QR app running on port ${PORT}`);
});
