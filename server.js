const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = 8765;
const ROOT_DIR = __dirname;
const DATA_DIR = path.join(ROOT_DIR, 'data');

if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
}

const MIME_TYPES = {
    '.html': 'text/html; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.js': 'application/javascript; charset=utf-8',
    '.json': 'application/json; charset=utf-8',
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.svg': 'image/svg+xml',
    '.ico': 'image/x-icon',
    '.m4a': 'audio/mp4',
    '.mp3': 'audio/mpeg',
    '.wav': 'audio/wav',
    '.ogg': 'audio/ogg'
};

const PRODUCTS = [
    {
        id: 'hard-churpi',
        name: 'Hard Churpi Block',
        tagline: 'The Classic',
        tag: 'Classic',
        price: 850,
        weight: '200g',
        emoji: '🧱',
        description: 'The traditional rock-hard bar. Chew for hours. Pure protein, earthy flavor, smoky finish. Lasts for months without refrigeration.'
    },
    {
        id: 'soft-churpi',
        name: 'Soft Churpi (Fresh)',
        tagline: 'The Gentle One',
        tag: 'Soft',
        price: 450,
        weight: '250g',
        emoji: '🍯',
        description: 'The delicate, cottage-cheese variety. Perfect for curries, pickles, and salads. Mild, creamy, and incredibly versatile.'
    },
    {
        id: 'gift-basket',
        name: 'Heritage Gift Basket',
        tagline: 'The Complete Experience',
        tag: 'Gift Set',
        price: 2400,
        weight: '600g',
        emoji: '🎁',
        description: 'A curated set featuring hard churpi, soft churpi, and mountain honey — wrapped in Lokta paper, nestled in a handwoven tin basket.'
    }
];

function readJsonFile(filename) {
    const filePath = path.join(DATA_DIR, filename);
    if (!fs.existsSync(filePath)) return [];
    try {
        return JSON.parse(fs.readFileSync(filePath, 'utf8'));
    } catch {
        return [];
    }
}

function writeJsonFile(filename, data) {
    const filePath = path.join(DATA_DIR, filename);
    fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf8');
}

function parseBody(req) {
    return new Promise((resolve, reject) => {
        let body = '';
        req.on('data', chunk => { body += chunk.toString(); });
        req.on('end', () => {
            try {
                resolve(body ? JSON.parse(body) : {});
            } catch (err) {
                reject(err);
            }
        });
        req.on('error', reject);
    });
}

function sendJson(res, statusCode, payload) {
    res.writeHead(statusCode, {
        'Content-Type': 'application/json; charset=utf-8',
        'Access-Control-Allow-Origin': '*'
    });
    res.end(JSON.stringify(payload));
}

const server = http.createServer(async (req, res) => {
    const reqUrl = new URL(req.url, `http://localhost:${PORT}`);
    const pathname = reqUrl.pathname;

    // Handle CORS preflight
    if (req.method === 'OPTIONS') {
        res.writeHead(204, {
            'Access-Control-Allow-Origin': '*',
            'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
            'Access-Control-Allow-Headers': 'Content-Type'
        });
        return res.end();
    }

    // ===== API ENDPOINTS =====
    if (pathname === '/api/products' && req.method === 'GET') {
        return sendJson(res, 200, { products: PRODUCTS });
    }

    if (pathname === '/api/newsletter' && req.method === 'POST') {
        try {
            const { email } = await parseBody(req);
            if (!email || !email.includes('@')) {
                return sendJson(res, 400, { error: 'Please provide a valid email address.' });
            }
            const subscribers = readJsonFile('subscribers.json');
            if (!subscribers.some(s => s.email.toLowerCase() === email.toLowerCase())) {
                subscribers.push({ email, subscribedAt: new Date().toISOString() });
                writeJsonFile('subscribers.json', subscribers);
            }
            return sendJson(res, 200, { message: 'Namaste! Welcome to our mountain family. 🏔️' });
        } catch {
            return sendJson(res, 400, { error: 'Invalid request body.' });
        }
    }

    if (pathname === '/api/contact' && req.method === 'POST') {
        try {
            const { name, email, subject, message } = await parseBody(req);
            if (!name || !email || !message) {
                return sendJson(res, 400, { error: 'Name, email, and message are required.' });
            }
            const messages = readJsonFile('contacts.json');
            const entry = {
                id: `MSG-${Date.now()}`,
                name,
                email,
                subject: subject || 'General Inquiry',
                message,
                createdAt: new Date().toISOString()
            };
            messages.push(entry);
            writeJsonFile('contacts.json', messages);
            return sendJson(res, 200, { message: 'Thank you for reaching out! Our Kathmandu team will respond soon.', id: entry.id });
        } catch {
            return sendJson(res, 400, { error: 'Invalid request body.' });
        }
    }

    if (pathname === '/api/orders' && req.method === 'POST') {
        try {
            const { items, customer, giftWrap, total } = await parseBody(req);
            if (!items || !Array.isArray(items) || items.length === 0) {
                return sendJson(res, 400, { error: 'Your cart is empty.' });
            }
            const orders = readJsonFile('orders.json');
            const order = {
                orderId: `CHURPI-${Math.floor(100000 + Math.random() * 900000)}`,
                items,
                customer: customer || { name: 'Guest', email: 'guest@churpi.com' },
                giftWrap: Boolean(giftWrap),
                total: total || 0,
                status: 'confirmed',
                createdAt: new Date().toISOString()
            };
            orders.push(order);
            writeJsonFile('orders.json', orders);
            return sendJson(res, 201, {
                message: `Order ${order.orderId} confirmed! Wrapped in Lokta paper with care.`,
                order
            });
        } catch {
            return sendJson(res, 400, { error: 'Invalid order payload.' });
        }
    }

    if (pathname === '/api/orders' && req.method === 'GET') {
        const orders = readJsonFile('orders.json');
        return sendJson(res, 200, { orders });
    }

    // ===== STATIC FILE SERVING =====
    let filePath = pathname === '/' ? '/index.html' : pathname;
    // Clean URL support (e.g., /story -> /story.html)
    let resolvedPath = path.join(ROOT_DIR, filePath);
    if (!fs.existsSync(resolvedPath) || fs.statSync(resolvedPath).isDirectory()) {
        if (!path.extname(resolvedPath) && fs.existsSync(resolvedPath + '.html')) {
            resolvedPath += '.html';
        }
    }

    // Prevent directory traversal
    if (!resolvedPath.startsWith(ROOT_DIR)) {
        res.writeHead(403);
        return res.end('Forbidden');
    }

    fs.readFile(resolvedPath, (err, content) => {
        if (err) {
            if (err.code === 'ENOENT') {
                res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' });
                return res.end('<h1>404 - Page Not Found</h1><p><a href="/index.html">Return Home</a></p>');
            }
            res.writeHead(500);
            return res.end('Server Error');
        }
        const ext = path.extname(resolvedPath).toLowerCase();
        const contentType = MIME_TYPES[ext] || 'application/octet-stream';
        res.writeHead(200, { 'Content-Type': contentType });
        res.end(content);
    });
});

server.listen(PORT, () => {
    console.log(`CHŪRPI server running at http://localhost:${PORT}`);
});
