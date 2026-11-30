// ===== CHŪRPI — SHARED JAVASCRIPT =====

// ===== PAGE TRANSITION =====
function navigateTo(url) {
    const transition = document.querySelector('.page-transition');
    if (transition) {
        transition.classList.add('active');
        setTimeout(() => { window.location.href = url; }, 400);
    } else {
        window.location.href = url;
    }
}

// Intercept all internal links
document.addEventListener('click', (e) => {
    const link = e.target.closest('a[href]');
    if (!link) return;
    const href = link.getAttribute('href');
    if (href.startsWith('#') || href.startsWith('http') || href.startsWith('mailto:') || href === '') return;
    e.preventDefault();
    navigateTo(href);
});

// ===== NAVBAR =====
const navbar = document.getElementById('navbar');
if (navbar) {
    window.addEventListener('scroll', () => {
        navbar.classList.toggle('scrolled', window.scrollY > 80);
    });
}

// Mobile menu
const hamburger = document.querySelector('.nav-hamburger');
const navLinks = document.querySelector('.nav-links');
if (hamburger && navLinks && !hamburger.hasAttribute('onclick')) {
    hamburger.addEventListener('click', () => {
        hamburger.classList.toggle('active');
        navLinks.classList.toggle('active');
    });
}

// ===== SMOOTH SCROLL =====
document.querySelectorAll('a[href^="#"]').forEach(link => {
    link.addEventListener('click', (e) => {
        e.preventDefault();
        const id = link.getAttribute('href');
        if (id === '#') return;
        const target = document.querySelector(id);
        if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
        if (navLinks) navLinks.classList.remove('active');
        if (hamburger) hamburger.classList.remove('active');
    });
});

// ===== SCROLL REVEAL (Intersection Observer) =====
const revealObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
        if (entry.isIntersecting) entry.target.classList.add('visible');
    });
}, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });

document.querySelectorAll('.reveal, .reveal-left, .reveal-right, .reveal-scale, .stagger-children').forEach(el => {
    revealObserver.observe(el);
});

// ===== CURSOR GLOW =====
const cursorGlow = document.getElementById('cursorGlow');
if (cursorGlow) {
    let mx = 0, my = 0, gx = 0, gy = 0;
    document.addEventListener('mousemove', (e) => { mx = e.clientX; my = e.clientY; });
    (function animGlow() {
        gx += (mx - gx) * 0.08; gy += (my - gy) * 0.08;
        cursorGlow.style.left = gx + 'px'; cursorGlow.style.top = gy + 'px';
        requestAnimationFrame(animGlow);
    })();
}

// ===== CART SYSTEM (localStorage) =====
const Cart = {
    KEY: 'churpi_cart',
    
    getItems() {
        try { return JSON.parse(localStorage.getItem(this.KEY)) || []; }
        catch { return []; }
    },
    
    addItem(product) {
        const items = this.getItems();
        const existing = items.find(i => i.id === product.id);
        if (existing) {
            existing.qty += 1;
        } else {
            items.push({ ...product, qty: 1 });
        }
        localStorage.setItem(this.KEY, JSON.stringify(items));
        this.updateBadge();
        this.showToast(`${product.name} added to cart`);
    },
    
    removeItem(id) {
        let items = this.getItems().filter(i => i.id !== id);
        localStorage.setItem(this.KEY, JSON.stringify(items));
        this.updateBadge();
    },
    
    updateQty(id, qty) {
        let items = this.getItems();
        const item = items.find(i => i.id === id);
        if (item) {
            item.qty = Math.max(0, qty);
            if (item.qty === 0) items = items.filter(i => i.id !== id);
        }
        localStorage.setItem(this.KEY, JSON.stringify(items));
        this.updateBadge();
    },
    
    getTotal() {
        return this.getItems().reduce((sum, i) => sum + i.price * i.qty, 0);
    },
    
    getCount() {
        return this.getItems().reduce((sum, i) => sum + i.qty, 0);
    },
    
    clear() {
        localStorage.removeItem(this.KEY);
        this.updateBadge();
    },
    
    updateBadge() {
        const badges = document.querySelectorAll('.cart-count');
        const count = this.getCount();
        badges.forEach(b => {
            b.textContent = count;
            b.dataset.count = count;
            b.style.display = count > 0 ? 'flex' : 'none';
        });
    },
    
    showToast(msg) {
        let toast = document.getElementById('toast');
        if (!toast) {
            toast = document.createElement('div');
            toast.id = 'toast';
            toast.className = 'toast';
            document.body.appendChild(toast);
        }
        toast.innerHTML = `<span class="toast-icon">✓</span> ${msg}`;
        toast.classList.add('show');
        setTimeout(() => toast.classList.remove('show'), 2500);
    }
};

// Initialize cart badge on load
document.addEventListener('DOMContentLoaded', () => Cart.updateBadge());

// ===== NEWSLETTER =====
function handleNewsletter(form) {
    const email = form.querySelector('input[type="email"]').value;
    if (!email) return;
    
    // POST to backend
    fetch('/api/newsletter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email })
    }).then(r => r.json()).then(data => {
        Cart.showToast(data.message || 'Subscribed successfully!');
        form.reset();
    }).catch(() => {
        Cart.showToast('Thank you for subscribing! 🏔️');
        form.reset();
    });
}

// ===== TILT EFFECT =====
function initTilt(selector) {
    document.querySelectorAll(selector).forEach(card => {
        card.addEventListener('mousemove', (e) => {
            const rect = card.getBoundingClientRect();
            const x = (e.clientX - rect.left) / rect.width - 0.5;
            const y = (e.clientY - rect.top) / rect.height - 0.5;
            card.style.transform = `translateY(-8px) perspective(600px) rotateX(${-y * 5}deg) rotateY(${x * 5}deg)`;
        });
        card.addEventListener('mouseleave', () => {
            card.style.transform = '';
        });
    });
}

// ===== COUNTER ANIMATION =====
function initCounters(selector) {
    const obs = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (!entry.isIntersecting) return;
            const el = entry.target;
            if (el.dataset.animated) return;
            el.dataset.animated = 'true';
            const target = parseFloat(el.dataset.target);
            const suffix = el.dataset.suffix || '';
            const prefix = el.dataset.prefix || '';
            const isFloat = String(target).includes('.');
            const duration = 1500;
            const start = performance.now();
            (function update(now) {
                const p = Math.min((now - start) / duration, 1);
                const eased = 1 - Math.pow(1 - p, 3);
                const val = isFloat ? (target * eased).toFixed(1) : Math.round(target * eased);
                el.textContent = prefix + val + suffix;
                if (p < 1) requestAnimationFrame(update);
            })(start);
            obs.unobserve(el);
        });
    }, { threshold: 0.5 });
    document.querySelectorAll(selector).forEach(el => obs.observe(el));
}

// ===== PRODUCTS DATA =====
const PRODUCTS = [
    {
        id: 'hard-churpi',
        name: 'Hard Churpi Block',
        tagline: 'The Classic',
        tag: 'Classic',
        price: 850,
        weight: '200g',
        emoji: '🧱',
        color1: '#E8D5B7',
        color2: '#D2C4A8',
        description: 'The traditional rock-hard bar. Chew for hours. Pure protein, earthy flavor, smoky finish. Lasts for months without refrigeration.',
        longDesc: 'Our signature Hard Churpi is crafted using the centuries-old six-step process — from high-altitude milking to months of careful smoke-curing over Himalayan hearths. Each bar is a dense, protein-packed block of pure mountain nutrition that slowly releases its deep, earthy, nutty flavor as you chew.',
        nutrition: { protein: '59g', fat: '5.2g', calcium: '350mg', moisture: '<10%' },
        features: ['100% Yak Milk', 'Smoke-Cured 3+ Months', 'No Preservatives', 'Lokta Paper Wrapped'],
        image: 'images/hard-churpi.jpg',
        images: [
            { src: 'images/hard-churpi.jpg', caption: 'Golden-Amber Hard Churpi Bars' },
            { src: 'https://images.unsplash.com/photo-1686620668687-99e6cf3aea75?fm=jpg&q=80&w=1400&auto=format&fit=crop', caption: 'Slow-Aged Mountain Cellar Curing' },
            { src: 'https://images.unsplash.com/photo-1662218762176-dd786e045cc0?fm=jpg&q=80&w=1400&auto=format&fit=crop', caption: '100% High-Altitude Yak Milk' },
            { src: 'https://images.unsplash.com/photo-1506905925346-21bda4d32df4?fm=jpg&q=80&w=1400&auto=format&fit=crop', caption: 'High Himalayan Curing Peaks' },
            { src: 'https://images.unsplash.com/photo-1574007768454-75b5d20f6454?fm=jpg&q=80&w=1400&auto=format&fit=crop', caption: 'Khumbu Mountain Heritage' }
        ]
    },
    {
        id: 'soft-churpi',
        name: 'Soft Churpi (Fresh)',
        tagline: 'The Gentle One',
        tag: 'Soft',
        price: 450,
        weight: '250g',
        emoji: '🍯',
        color1: '#C4713B22',
        color2: '#CC772222',
        description: 'The delicate, cottage-cheese variety. Perfect for curries, pickles, and salads. Mild, creamy, and incredibly versatile.',
        longDesc: 'Fresh Soft Churpi is the first stage of the cheese-making journey — tender curds separated from whey using natural citrus acidifiers. With a mild, creamy taste similar to paneer, it is the everyday staple of Himalayan kitchens, perfect in curries, soups, pickles (achar), and salads.',
        nutrition: { protein: '18g', fat: '12g', calcium: '200mg', moisture: '55%' },
        features: ['Fresh Daily Craft', 'Versatile Cooking Cheese', 'Rich in Probiotics', 'Refrigerate & Enjoy'],
        image: 'images/soft-churpi.jpg',
        images: [
            { src: 'images/soft-churpi.jpg', caption: 'Fresh Soft Churpi Curds' },
            { src: 'https://images.unsplash.com/photo-1573810655264-8d1e50f1592d?fm=jpg&q=80&w=1400&auto=format&fit=crop', caption: 'Creamy Curds with Alpine Herbs' },
            { src: 'https://images.unsplash.com/photo-1571212515416-fef01fc43637?fm=jpg&q=80&w=1400&auto=format&fit=crop', caption: 'Small-Batch Dairy Preparation' },
            { src: 'https://images.unsplash.com/photo-1632200751394-832eb7d4ce5d?fm=jpg&q=80&w=1400&auto=format&fit=crop', caption: 'Artisan Timber Presentation' },
            { src: 'https://images.unsplash.com/photo-1571330177234-54304dac2beb?fm=jpg&q=80&w=1400&auto=format&fit=crop', caption: 'Free-Range Chauri Herds at Dawn' }
        ]
    },
    {
        id: 'gift-basket',
        name: 'Heritage Gift Basket',
        tagline: 'The Complete Experience',
        tag: 'Gift Set',
        price: 2400,
        weight: '600g',
        emoji: '🎁',
        color1: '#2E4A3A22',
        color2: '#4A6B5A22',
        description: 'A curated set featuring hard churpi, soft churpi, and mountain honey — wrapped in Lokta paper, nestled in a handwoven tin basket.',
        longDesc: 'The ultimate Himalayan gift experience. This beautifully curated basket includes one block of aged Hard Churpi, a container of fresh Soft Churpi, a jar of raw mountain wildflower honey, and a selection of Himalayan herbal tea — all wrapped in handmade Lokta paper and presented in a reusable artisan tin basket.',
        nutrition: { protein: 'Varies', fat: 'Varies', calcium: 'Rich', moisture: 'Mixed' },
        features: ['Hard & Soft Churpi', 'Mountain Honey', 'Herbal Tea Sampler', 'Reusable Tin Basket'],
        image: 'images/gift-churpi.jpg',
        images: [
            { src: 'images/gift-churpi.jpg', caption: 'Lokta-Wrapped Basket Gift Set' },
            { src: 'https://images.unsplash.com/photo-1545246909-b4e087f05214?fm=jpg&q=80&w=1400&auto=format&fit=crop', caption: 'Raw Mountain Wildflower Honey' },
            { src: 'https://images.unsplash.com/photo-1598142982901-df6cec10ae35?fm=jpg&q=80&w=1400&auto=format&fit=crop', caption: 'Artisanal Herbal Pairing' },
            { src: 'https://images.unsplash.com/photo-1486297678162-eb2a19b0a32d?fm=jpg&q=80&w=1400&auto=format&fit=crop', caption: 'Gourmet Tasting Spread' },
            { src: 'images/lokta-craft.jpg', caption: 'Authentic Nepali Lokta Paper Craft' }
        ]
    }
];

// Make products available globally
window.PRODUCTS = PRODUCTS;
window.Cart = Cart;
window.navigateTo = navigateTo;
window.initTilt = initTilt;
window.initCounters = initCounters;
window.handleNewsletter = handleNewsletter;
