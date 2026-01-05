// ==================== DATABASE MANAGEMENT (LocalStorage) ====================

// Initialize Database
function initDatabase() {
    if (!localStorage.getItem('grocer360_users')) {
        localStorage.setItem('grocer360_users', JSON.stringify([]));
    }
    if (!localStorage.getItem('grocer360_products')) {
        const defaultProducts = [
            { id: 1, name: 'Fresh Apples', category: 'fruits', brand: 'Fresh Farm', sku: 'FRU-001', price: 2.99, stock: 100, image: '🍎', variations: '' },
            { id: 2, name: 'Sweet Bananas', category: 'fruits', brand: 'Tropical', sku: 'FRU-002', price: 1.99, stock: 150, image: '🍌', variations: '' },
            { id: 3, name: 'Fresh Carrots', category: 'vegetables', brand: 'Green Valley', sku: 'VEG-001', price: 1.49, stock: 80, image: '🥕', variations: '' },
            { id: 4, name: 'Whole Milk', category: 'dairy', brand: 'Farm Fresh', sku: 'DAI-001', price: 3.99, stock: 60, image: '🥛', variations: '1L, 2L' },
            { id: 5, name: 'Chicken Breast', category: 'meat', brand: 'Premium', sku: 'MEA-001', price: 8.99, stock: 40, image: '🍗', variations: '500g, 1kg' }
        ];
        localStorage.setItem('grocer360_products', JSON.stringify(defaultProducts));
    }
    if (!localStorage.getItem('grocer360_orders')) {
        localStorage.setItem('grocer360_orders', JSON.stringify([]));
    }
    if (!localStorage.getItem('grocer360_discounts')) {
        localStorage.setItem('grocer360_discounts', JSON.stringify([]));
    }
    if (!localStorage.getItem('grocer360_expenses')) {
        localStorage.setItem('grocer360_expenses', JSON.stringify([]));
    }
    if (!localStorage.getItem('grocer360_stock_transactions')) {
        localStorage.setItem('grocer360_stock_transactions', JSON.stringify([]));
    }
    if (!localStorage.getItem('grocer360_notifications')) {
        localStorage.setItem('grocer360_notifications', JSON.stringify([]));
    }
}

// Database Helper Functions
function getFromDB(key) {
    const data = localStorage.getItem(key);
    return data ? JSON.parse(data) : [];
}

function saveToDB(key, data) {
    localStorage.setItem(key, JSON.stringify(data));
}

// ==================== GLOBAL VARIABLES ====================
let currentUser = null;
let customerCart = [];
let posCart = [];
let editingProductId = null;
let editingOrderId = null;

// ==================== INITIALIZATION ====================
document.addEventListener('DOMContentLoaded', () => {
    initDatabase();
    checkAuth();
    setupEventListeners();
    initializeData();
});

function checkAuth() {
    const user = localStorage.getItem('currentUser');
    if (user) {
        currentUser = JSON.parse(user);
        // Ensure shop owners have QR codes generated
        if (currentUser.role === 'shopowner' && currentUser.shopName && !currentUser.shopQRCode) {
            const users = getFromDB('grocer360_users');
            const userIndex = users.findIndex(u => u.id === currentUser.id);
            if (userIndex !== -1) {
                users[userIndex].shopQRCode = generateShopQRCode(currentUser.id, currentUser.shopName);
                users[userIndex].qrCodeGeneratedAt = new Date().toISOString();
                saveToDB('grocer360_users', users);
                currentUser = users[userIndex];
                localStorage.setItem('currentUser', JSON.stringify(currentUser));
            }
        }
        showDashboard(currentUser.role);
    } else {
        document.getElementById('landingPage').style.display = 'block';
        document.getElementById('customerDashboard').style.display = 'none';
        document.getElementById('shopOwnerDashboard').style.display = 'none';
    }
}

function setupEventListeners() {
    // Login Form
    const loginForm = document.getElementById('loginForm');
    if (loginForm) {
        loginForm.addEventListener('submit', handleLogin);
    }

    // Signup Form
    const signupForm = document.getElementById('signupForm');
    if (signupForm) {
        signupForm.addEventListener('submit', handleSignup);
        // Show shop name field for shop owner
        const roleInputs = signupForm.querySelectorAll('input[name="signupRole"]');
        roleInputs.forEach(input => {
            input.addEventListener('change', (e) => {
                const shopNameGroup = document.getElementById('shopNameGroup');
                if (e.target.value === 'shopowner') {
                    shopNameGroup.style.display = 'block';
                    document.getElementById('signupShopName').required = true;
                } else {
                    shopNameGroup.style.display = 'none';
                    document.getElementById('signupShopName').required = false;
                }
            });
        });
    }

    // Customer Search
    const customerSearch = document.getElementById('customerSearch');
    if (customerSearch) {
        customerSearch.addEventListener('input', filterCustomerProducts);
    }

    // Product Search (Owner)
    const productSearch = document.getElementById('productSearch');
    if (productSearch) {
        productSearch.addEventListener('input', filterOwnerProducts);
    }

    // Add Product Form
    const addProductForm = document.getElementById('addProductForm');
    if (addProductForm) {
        addProductForm.addEventListener('submit', handleAddProduct);
    }
}

function initializeData() {
    if (currentUser) {
        if (currentUser.role === 'customer') {
            loadShops();
            loadCustomerCatalog();
            loadCustomerOffers();
        } else if (currentUser.role === 'shopowner') {
            loadDashboard();
            loadProducts();
            loadOrders();
            loadDiscounts();
            loadInventory();
            loadStockReports();
            loadLedger();
            loadFinance();
            loadUsers();
            loadPOSProducts();
            loadShopQRCode();
        }
    }
}

// ==================== AUTHENTICATION ====================

function showLogin() {
    document.getElementById('loginModal').classList.add('active');
}

function showSignup() {
    document.getElementById('signupModal').classList.add('active');
}

function closeModals() {
    document.getElementById('loginModal').classList.remove('active');
    document.getElementById('signupModal').classList.remove('active');
}

function handleLogin(e) {
    e.preventDefault();
    const email = document.getElementById('loginEmail').value;
    const password = document.getElementById('loginPassword').value;
    const role = document.querySelector('input[name="loginRole"]:checked').value;

    const users = getFromDB('grocer360_users');
    const user = users.find(u => u.email === email && u.password === password && u.role === role);

    if (user) {
        currentUser = user;
        localStorage.setItem('currentUser', JSON.stringify(user));
        closeModals();
        showDashboard(role);
        showNotification('Login successful!');
    } else {
        alert('Invalid credentials or role mismatch!');
    }
}

function handleSignup(e) {
    e.preventDefault();
    const name = document.getElementById('signupName').value;
    const email = document.getElementById('signupEmail').value;
    const password = document.getElementById('signupPassword').value;
    const confirmPassword = document.getElementById('signupConfirmPassword').value;
    const role = document.querySelector('input[name="signupRole"]:checked').value;
    const shopName = document.getElementById('signupShopName').value;

    if (password !== confirmPassword) {
        alert('Passwords do not match!');
        return;
    }

    const users = getFromDB('grocer360_users');
    if (users.find(u => u.email === email)) {
        alert('Email already exists!');
        return;
    }

    const userId = Date.now();
    const newUser = {
        id: userId,
        name,
        email,
        password,
        role,
        shopName: role === 'shopowner' ? shopName : null,
        shopQRCode: role === 'shopowner' ? generateShopQRCode(userId, shopName) : null,
        qrCodeGeneratedAt: role === 'shopowner' ? new Date().toISOString() : null,
        createdAt: new Date().toISOString()
    };

    users.push(newUser);
    saveToDB('grocer360_users', users);
    currentUser = newUser;
    localStorage.setItem('currentUser', JSON.stringify(newUser));
    closeModals();
    showDashboard(role);
    showNotification('Account created successfully!');
}

function logout() {
    currentUser = null;
    localStorage.removeItem('currentUser');
    customerCart = [];
    posCart = [];
    document.getElementById('landingPage').style.display = 'block';
    document.getElementById('customerDashboard').style.display = 'none';
    document.getElementById('shopOwnerDashboard').style.display = 'none';
    showNotification('Logged out successfully!');
}

function showDashboard(role) {
    document.getElementById('landingPage').style.display = 'none';
    if (role === 'customer') {
        document.getElementById('customerDashboard').style.display = 'flex';
        document.getElementById('shopOwnerDashboard').style.display = 'none';
        // Set default active link
        setTimeout(() => {
            const shopsLink = document.querySelector('#customerSidebar a[onclick*="shops"]');
            if (shopsLink) {
                shopsLink.classList.add('active');
            }
        }, 100);
        showCustomerSection('shops');
    } else {
        document.getElementById('customerDashboard').style.display = 'none';
        document.getElementById('shopOwnerDashboard').style.display = 'flex';
        showOwnerSection('dashboard');
    }
}

// ==================== CUSTOMER FUNCTIONS ====================

function showCustomerSection(section) {
    document.querySelectorAll('#customerDashboard .section').forEach(s => s.style.display = 'none');
    document.getElementById(`${section}Section`).style.display = 'block';
    document.querySelectorAll('#customerSidebar a').forEach(a => a.classList.remove('active'));
    if (event && event.target) {
        event.target.classList.add('active');
    }
    
    // Reload data when switching sections
    if (section === 'shops') loadShops();
}

function loadCustomerCatalog() {
    const products = getFromDB('grocer360_products');
    const discounts = getFromDB('grocer360_discounts');
    const activeDiscounts = discounts.filter(d => {
        const now = new Date();
        const start = new Date(d.startDate);
        const end = new Date(d.endDate);
        return now >= start && now <= end;
    });

    displayCustomerProducts(products, activeDiscounts);
    populateCategoryFilter();
    populateBrandFilter(products);
}

function displayCustomerProducts(products, discounts) {
    const grid = document.getElementById('customerProductGrid');
    if (!grid) return;

    grid.innerHTML = products.map(product => {
        const discount = getProductDiscount(product, discounts);
        const finalPrice = discount ? product.price * (1 - discount.percentage / 100) : product.price;
        const stockStatus = product.stock > 0 ? (product.stock < 10 ? 'Low Stock' : 'In Stock') : 'Out of Stock';
        
        return `
            <div class="product-card ${product.stock === 0 ? 'disabled' : ''}">
                <div class="product-image">${product.image}</div>
                <div class="product-info">
                    <h3 class="product-name">${product.name}</h3>
                    <p class="product-category">${product.category} | ${product.brand}</p>
                    ${discount ? `<span class="discount-badge">${discount.percentage}% OFF</span>` : ''}
                    <p class="product-stock ${product.stock === 0 ? 'stock-out' : (product.stock < 10 ? 'stock-low' : '')}">${stockStatus} (${product.stock})</p>
                    ${product.variations ? `<p class="product-variations">Variations: ${product.variations}</p>` : ''}
                    <div class="product-footer">
                        <div>
                            ${discount ? `<span class="product-price-old">৳${product.price.toFixed(2)}</span>` : ''}
                            <span class="product-price">৳${finalPrice.toFixed(2)}</span>
                        </div>
                        <button class="add-to-cart" onclick="addToCustomerCart(${product.id})" ${product.stock === 0 ? 'disabled' : ''}>
                            <i class="fas fa-cart-plus"></i> Add
                        </button>
                    </div>
                </div>
            </div>
        `;
    }).join('');
}

function getProductDiscount(product, discounts) {
    return discounts.find(d => 
        (d.type === 'product' && d.productId === product.id) ||
        (d.type === 'brand' && d.brand === product.brand) ||
        (d.type === 'category' && d.category === product.category)
    );
}

function filterCustomerProducts() {
    const search = document.getElementById('customerSearch').value.toLowerCase();
    const category = document.getElementById('categoryFilter').value;
    const brand = document.getElementById('brandFilter').value;
    const priceMax = document.getElementById('priceFilter').value;
    const stockOnly = document.getElementById('stockFilter').checked;

    document.getElementById('priceRangeDisplay').textContent = `Max: ৳${priceMax}`;

    let products = getFromDB('grocer360_products');
    const discounts = getFromDB('grocer360_discounts').filter(d => {
        const now = new Date();
        return now >= new Date(d.startDate) && now <= new Date(d.endDate);
    });

    products = products.filter(p => {
        const matchesSearch = !search || p.name.toLowerCase().includes(search) || p.brand.toLowerCase().includes(search);
        const matchesCategory = category === 'all' || p.category === category;
        const matchesBrand = brand === 'all' || p.brand === brand;
        const discount = getProductDiscount(p, discounts);
        const finalPrice = discount ? p.price * (1 - discount.percentage / 100) : p.price;
        const matchesPrice = finalPrice <= parseFloat(priceMax);
        const matchesStock = !stockOnly || p.stock > 0;
        
        return matchesSearch && matchesCategory && matchesBrand && matchesPrice && matchesStock;
    });

    displayCustomerProducts(products, discounts);
}

function populateCategoryFilter() {
    const filter = document.getElementById('categoryFilter');
    if (!filter) return;
    const products = getFromDB('grocer360_products');
    const categories = [...new Set(products.map(p => p.category))];
    filter.innerHTML = '<option value="all">All Categories</option>' + 
        categories.map(c => `<option value="${c}">${c.charAt(0).toUpperCase() + c.slice(1)}</option>`).join('');
}

function populateBrandFilter(products) {
    const filter = document.getElementById('brandFilter');
    if (!filter) return;
    const brands = [...new Set(products.map(p => p.brand))];
    filter.innerHTML = '<option value="all">All Brands</option>' + 
        brands.map(b => `<option value="${b}">${b}</option>`).join('');
}

function addToCustomerCart(productId) {
    const products = getFromDB('grocer360_products');
    const product = products.find(p => p.id === productId);
    if (!product || product.stock === 0) return;

    const existingItem = customerCart.find(item => item.id === productId);
    if (existingItem) {
        if (existingItem.quantity >= product.stock) {
            showNotification('Not enough stock available!');
            return;
        }
        existingItem.quantity += 1;
    } else {
        customerCart.push({ ...product, quantity: 1 });
    }

    updateCustomerCart();
    showNotification(`${product.name} added to cart!`);
}

function updateCustomerCart() {
    const cartItemsDiv = document.getElementById('customerCartItems');
    if (!cartItemsDiv) return;

    if (customerCart.length === 0) {
        cartItemsDiv.innerHTML = '<p class="empty-cart">Your cart is empty</p>';
        document.getElementById('customerCartTotal').textContent = '0.00';
        return;
    }

    const discounts = getFromDB('grocer360_discounts').filter(d => {
        const now = new Date();
        return now >= new Date(d.startDate) && now <= new Date(d.endDate);
    });

    let total = 0;
    cartItemsDiv.innerHTML = customerCart.map(item => {
        const discount = getProductDiscount(item, discounts);
        const finalPrice = discount ? item.price * (1 - discount.percentage / 100) : item.price;
        const itemTotal = finalPrice * item.quantity;
        total += itemTotal;

        return `
            <div class="cart-item">
                <div class="cart-item-image">${item.image}</div>
                <div class="cart-item-info">
                    <div class="cart-item-name">${item.name}</div>
                    <div class="cart-item-price">৳${finalPrice.toFixed(2)} x ${item.quantity}</div>
                    <div class="cart-item-quantity">
                        <button class="quantity-btn" onclick="updateCustomerQuantity(${item.id}, -1)">-</button>
                        <span>${item.quantity}</span>
                        <button class="quantity-btn" onclick="updateCustomerQuantity(${item.id}, 1)">+</button>
                    </div>
                </div>
                <button class="remove-item" onclick="removeFromCustomerCart(${item.id})">
                    <i class="fas fa-trash"></i>
                </button>
            </div>
        `;
    }).join('');

    document.getElementById('customerCartTotal').textContent = total.toFixed(2);
}

function updateCustomerQuantity(productId, change) {
    const item = customerCart.find(item => item.id === productId);
    if (!item) return;

    const products = getFromDB('grocer360_products');
    const product = products.find(p => p.id === productId);

    item.quantity += change;
    if (item.quantity <= 0) {
        removeFromCustomerCart(productId);
    } else if (item.quantity > product.stock) {
        item.quantity = product.stock;
        showNotification('Not enough stock available!');
    } else {
        updateCustomerCart();
    }
}

function removeFromCustomerCart(productId) {
    customerCart = customerCart.filter(item => item.id !== productId);
    updateCustomerCart();
}

function processPurchase() {
    if (customerCart.length === 0) {
        showNotification('Your cart is empty!');
        return;
    }

    const orders = getFromDB('grocer360_orders');
    const products = getFromDB('grocer360_products');
    const discounts = getFromDB('grocer360_discounts').filter(d => {
        const now = new Date();
        return now >= new Date(d.startDate) && now <= new Date(d.endDate);
    });

    let total = 0;
    const orderItems = customerCart.map(item => {
        const discount = getProductDiscount(item, discounts);
        const finalPrice = discount ? item.price * (1 - discount.percentage / 100) : item.price;
        total += finalPrice * item.quantity;

        // Update stock
        const product = products.find(p => p.id === item.id);
        if (product) {
            product.stock -= item.quantity;
        }

        return {
            productId: item.id,
            name: item.name,
            quantity: item.quantity,
            price: finalPrice,
            total: finalPrice * item.quantity
        };
    });

    const newOrder = {
        id: Date.now(),
        customerId: currentUser.id,
        customerName: currentUser.name,
        items: orderItems,
        total: total,
        status: 'completed',
        type: 'customer',
        createdAt: new Date().toISOString()
    };

    orders.push(newOrder);
    saveToDB('grocer360_orders', orders);
    saveToDB('grocer360_products', products);

    customerCart = [];
    updateCustomerCart();
    loadCustomerCatalog();
    showNotification('Purchase completed successfully!');
}

function loadCustomerOffers() {
    const discounts = getFromDB('grocer360_discounts');
    const products = getFromDB('grocer360_products');
    const now = new Date();
    const activeDiscounts = discounts.filter(d => {
        return now >= new Date(d.startDate) && now <= new Date(d.endDate);
    });

    const offersGrid = document.getElementById('offersGrid');
    if (!offersGrid) return;

    if (activeDiscounts.length === 0) {
        offersGrid.innerHTML = '<p>No active offers at the moment.</p>';
        return;
    }

    offersGrid.innerHTML = activeDiscounts.map(discount => {
        let title = '';
        let items = [];

        if (discount.type === 'product') {
            const product = products.find(p => p.id === discount.productId);
            if (product) {
                title = product.name;
                items = [product];
            }
        } else if (discount.type === 'brand') {
            title = `${discount.brand} Brand`;
            items = products.filter(p => p.brand === discount.brand);
        } else if (discount.type === 'category') {
            title = `${discount.category.charAt(0).toUpperCase() + discount.category.slice(1)} Category`;
            items = products.filter(p => p.category === discount.category);
        }

        return `
            <div class="offer-card">
                <h3>${title}</h3>
                <div class="discount-badge">${discount.percentage}% OFF</div>
                <p>Valid until: ${new Date(discount.endDate).toLocaleDateString()}</p>
                <p>${items.length} product(s) available</p>
            </div>
        `;
    }).join('');
}

// ==================== SHOP OWNER FUNCTIONS ====================

function showOwnerSection(section) {
    document.querySelectorAll('#shopOwnerDashboard .section').forEach(s => s.style.display = 'none');
    document.getElementById(`${section}Section`).style.display = 'block';
    document.querySelectorAll('#ownerSidebar a').forEach(a => a.classList.remove('active'));
    if (event && event.target) {
        event.target.classList.add('active');
    }
    
    // Reload data when switching sections
    if (section === 'dashboard') loadDashboard();
    else if (section === 'products') loadProducts();
    else if (section === 'orders') loadOrders();
    else if (section === 'discounts') loadDiscounts();
    else if (section === 'inventory') loadInventory();
    else if (section === 'stockreports') loadStockReports();
    else if (section === 'ledger') loadLedger();
    else if (section === 'pos') loadPOSProducts();
    else if (section === 'finance') loadFinance();
    else if (section === 'users') loadUsers();
    else if (section === 'qrcode') loadShopQRCode();
}

// Dashboard
function loadDashboard() {
    const orders = getFromDB('grocer360_orders');
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const weekAgo = new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000);
    const monthAgo = new Date(today.getTime() - 30 * 24 * 60 * 60 * 1000);

    const todayOrders = orders.filter(o => new Date(o.createdAt) >= today);
    const weekOrders = orders.filter(o => new Date(o.createdAt) >= weekAgo);
    const monthOrders = orders.filter(o => new Date(o.createdAt) >= monthAgo);

    const todaySales = todayOrders.reduce((sum, o) => sum + o.total, 0);
    const weekSales = weekOrders.reduce((sum, o) => sum + o.total, 0);
    const monthSales = monthOrders.reduce((sum, o) => sum + o.total, 0);

    document.getElementById('todaySales').textContent = `৳${todaySales.toFixed(2)}`;
    document.getElementById('weeklySales').textContent = `৳${weekSales.toFixed(2)}`;
    document.getElementById('monthlySales').textContent = `৳${monthSales.toFixed(2)}`;

    // Stock Alerts
    const products = getFromDB('grocer360_products');
    const lowStock = products.filter(p => p.stock < 10);
    document.getElementById('stockAlerts').textContent = lowStock.length;

    // Recent Orders
    const recentOrders = orders.slice(-5).reverse();
    const recentOrdersList = document.getElementById('recentOrdersList');
    if (recentOrdersList) {
        recentOrdersList.innerHTML = recentOrders.length > 0 
            ? recentOrders.map(order => `
                <div class="order-item" style="padding: 1rem; border-bottom: 1px solid #ddd; margin-bottom: 0.5rem;">
                    <strong>Order #${order.id}</strong> - ৳${order.total.toFixed(2)} - ${new Date(order.createdAt).toLocaleString()}
                </div>
            `).join('')
            : '<p>No recent orders</p>';
    }
}

// Product Management
function loadProducts() {
    const products = getFromDB('grocer360_products');
    const tbody = document.getElementById('productsTableBody');
    if (!tbody) return;

    tbody.innerHTML = products.map(product => `
        <tr>
            <td>${product.name}</td>
            <td>${product.sku}</td>
            <td>${product.brand}</td>
            <td>${product.category}</td>
            <td>৳${product.price.toFixed(2)}</td>
            <td class="${product.stock < 10 ? 'stock-low' : ''}">${product.stock}</td>
            <td>
                <button class="btn-edit btn-small" onclick="editProduct(${product.id})">Edit</button>
                <button class="btn-danger btn-small" onclick="deleteProduct(${product.id})">Delete</button>
            </td>
        </tr>
    `).join('');
}

function filterOwnerProducts() {
    const search = document.getElementById('productSearch').value.toLowerCase();
    let products = getFromDB('grocer360_products');
    products = products.filter(p => 
        p.name.toLowerCase().includes(search) || 
        p.sku.toLowerCase().includes(search) ||
        p.brand.toLowerCase().includes(search)
    );
    displayOwnerProducts(products);
}

function displayOwnerProducts(products) {
    const tbody = document.getElementById('productsTableBody');
    if (!tbody) return;
    tbody.innerHTML = products.map(product => `
        <tr>
            <td>${product.name}</td>
            <td>${product.sku}</td>
            <td>${product.brand}</td>
            <td>${product.category}</td>
            <td>৳${product.price.toFixed(2)}</td>
            <td class="${product.stock < 10 ? 'stock-low' : ''}">${product.stock}</td>
            <td>
                <button class="btn-edit btn-small" onclick="editProduct(${product.id})">Edit</button>
                <button class="btn-danger btn-small" onclick="deleteProduct(${product.id})">Delete</button>
            </td>
        </tr>
    `).join('');
}

function handleAddProduct(e) {
    e.preventDefault();
    const products = getFromDB('grocer360_products');
    const maxId = products.length > 0 ? Math.max(...products.map(p => p.id)) : 0;

    const newProduct = {
        id: maxId + 1,
        name: document.getElementById('productName').value,
        sku: document.getElementById('productSKU').value,
        brand: document.getElementById('productBrand').value,
        category: document.getElementById('productCategory').value,
        price: parseFloat(document.getElementById('productPrice').value),
        stock: parseInt(document.getElementById('productStock').value),
        variations: document.getElementById('productVariations').value,
        image: '📦'
    };

    products.push(newProduct);
    saveToDB('grocer360_products', products);
    document.getElementById('addProductForm').reset();
    loadProducts();
    showNotification('Product added successfully!');
}

function editProduct(id) {
    const products = getFromDB('grocer360_products');
    const product = products.find(p => p.id === id);
    if (!product) return;

    document.getElementById('productName').value = product.name;
    document.getElementById('productSKU').value = product.sku;
    document.getElementById('productBrand').value = product.brand;
    document.getElementById('productCategory').value = product.category;
    document.getElementById('productPrice').value = product.price;
    document.getElementById('productStock').value = product.stock;
    document.getElementById('productVariations').value = product.variations;

    editingProductId = id;
    showOwnerSection('addproduct');
    
    const form = document.getElementById('addProductForm');
    form.querySelector('button[type="submit"]').textContent = 'Update Product';
    form.onsubmit = (e) => {
        e.preventDefault();
        const index = products.findIndex(p => p.id === id);
        products[index] = {
            ...product,
            name: document.getElementById('productName').value,
            sku: document.getElementById('productSKU').value,
            brand: document.getElementById('productBrand').value,
            category: document.getElementById('productCategory').value,
            price: parseFloat(document.getElementById('productPrice').value),
            stock: parseInt(document.getElementById('productStock').value),
            variations: document.getElementById('productVariations').value
        };
        saveToDB('grocer360_products', products);
        form.reset();
        form.querySelector('button[type="submit"]').textContent = 'Add Product';
        editingProductId = null;
        loadProducts();
        showNotification('Product updated successfully!');
    };
}

function deleteProduct(id) {
    if (confirm('Are you sure you want to delete this product?')) {
        let products = getFromDB('grocer360_products');
        products = products.filter(p => p.id !== id);
        saveToDB('grocer360_products', products);
        loadProducts();
        showNotification('Product deleted successfully!');
    }
}

function handleBulkUpload() {
    const fileInput = document.getElementById('bulkUploadFile');
    const file = fileInput.files[0];
    if (!file) {
        alert('Please select a file');
        return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
        // Simulate bulk upload - in real app, parse Excel/CSV
        alert('Bulk upload feature - would parse Excel/CSV file here. For demo, please add products individually.');
    };
    reader.readAsText(file);
}

// Orders Management
function loadOrders() {
    const orders = getFromDB('grocer360_orders');
    const ordersList = document.getElementById('ordersList');
    if (!ordersList) return;

    ordersList.innerHTML = orders.length > 0
        ? orders.reverse().map(order => `
            <div class="order-item" style="padding: 1rem; border: 1px solid #ddd; border-radius: 5px; margin-bottom: 1rem;">
                <div style="display: flex; justify-content: space-between; align-items: center;">
                    <div>
                        <strong>Order #${order.id}</strong>
                        <p>Customer: ${order.customerName || 'In-store'}</p>
                        <p>Date: ${new Date(order.createdAt).toLocaleString()}</p>
                        <p>Items: ${order.items.length}</p>
                    </div>
                    <div style="text-align: right;">
                        <h3>৳${order.total.toFixed(2)}</h3>
                        <button class="btn-edit btn-small" onclick="editOrder(${order.id})">Edit</button>
                    </div>
                </div>
            </div>
        `).join('')
        : '<p>No orders found</p>';
}

function showCreateOrder() {
    alert('Create order feature - would open modal to create in-store order');
}

function editOrder(id) {
    const orders = getFromDB('grocer360_orders');
    const order = orders.find(o => o.id === id);
    if (!order) return;
    alert(`Edit order #${id} - would open edit modal`);
}

// Discount Management
function loadDiscounts() {
    const discounts = getFromDB('grocer360_discounts');
    const discountsList = document.getElementById('discountsList');
    if (!discountsList) return;

    discountsList.innerHTML = discounts.length > 0
        ? discounts.map(discount => `
            <div class="discount-item">
                <div>
                    <strong>${discount.type.toUpperCase()}: ${discount.type === 'product' ? 'Product ID ' + discount.productId : discount.type === 'brand' ? discount.brand : discount.category}</strong>
                    <p>${discount.percentage}% OFF</p>
                    <p>Valid: ${new Date(discount.startDate).toLocaleDateString()} - ${new Date(discount.endDate).toLocaleDateString()}</p>
                </div>
                <button class="btn-danger btn-small" onclick="deleteDiscount(${discount.id})">Delete</button>
            </div>
        `).join('')
        : '<p>No discounts found</p>';
}

function showCreateDiscount() {
    const type = prompt('Discount Type: (product/brand/category)');
    if (!type) return;

    let productId = null, brand = null, category = null;
    if (type === 'product') {
        productId = parseInt(prompt('Product ID:'));
    } else if (type === 'brand') {
        brand = prompt('Brand Name:');
    } else if (type === 'category') {
        category = prompt('Category:');
    }

    const percentage = parseFloat(prompt('Discount Percentage:'));
    const startDate = prompt('Start Date (YYYY-MM-DD):');
    const endDate = prompt('End Date (YYYY-MM-DD):');

    const discounts = getFromDB('grocer360_discounts');
    const newDiscount = {
        id: Date.now(),
        type,
        productId,
        brand,
        category,
        percentage,
        startDate,
        endDate
    };

    discounts.push(newDiscount);
    saveToDB('grocer360_discounts', discounts);
    loadDiscounts();
    showNotification('Discount created successfully!');
}

function deleteDiscount(id) {
    if (confirm('Delete this discount?')) {
        let discounts = getFromDB('grocer360_discounts');
        discounts = discounts.filter(d => d.id !== id);
        saveToDB('grocer360_discounts', discounts);
        loadDiscounts();
        showNotification('Discount deleted!');
    }
}

// Barcode Management
function generateBarcode() {
    const productId = document.getElementById('barcodeProduct').value;
    if (!productId) {
        alert('Please select a product');
        return;
    }

    const products = getFromDB('grocer360_products');
    const product = products.find(p => p.id === parseInt(productId));
    if (!product) return;

    const barcode = product.sku || `BC${product.id.toString().padStart(6, '0')}`;
    const display = document.getElementById('barcodeDisplay');
    display.innerHTML = `
        <h3>${product.name}</h3>
        <div class="barcode-image">${barcode}</div>
        <p>SKU: ${product.sku}</p>
        <p>Scan this code for quick access</p>
    `;
}

function printBarcode() {
    window.print();
}

function scanBarcode() {
    const barcode = document.getElementById('barcodeScanInput').value;
    if (!barcode) return;

    const products = getFromDB('grocer360_products');
    const product = products.find(p => p.sku === barcode || p.id === parseInt(barcode.replace('BC', '')));
    
    if (product) {
        showNotification(`Found: ${product.name}`);
        document.getElementById('barcodeScanInput').value = '';
    } else {
        showNotification('Product not found!');
    }
}

// Inventory Management
function loadInventory() {
    const products = getFromDB('grocer360_products');
    const transactions = getFromDB('grocer360_stock_transactions');
    const tbody = document.getElementById('inventoryTableBody');
    if (!tbody) return;

    tbody.innerHTML = products.map(product => {
        const lastTransaction = transactions.filter(t => t.productId === product.id).sort((a, b) => 
            new Date(b.date) - new Date(a.date))[0];
        
        let status = 'In Stock';
        if (product.stock === 0) status = 'Out of Stock';
        else if (product.stock < 10) status = 'Low Stock';

        return `
            <tr>
                <td>${product.name} (${product.sku})</td>
                <td class="${product.stock < 10 ? 'stock-low' : ''}">${product.stock}</td>
                <td class="${status === 'Out of Stock' ? 'stock-out' : (status === 'Low Stock' ? 'stock-low' : '')}">${status}</td>
                <td>${lastTransaction ? new Date(lastTransaction.date).toLocaleDateString() : 'N/A'}</td>
            </tr>
        `;
    }).join('');
}

function showStockIn() {
    const productId = prompt('Product ID:');
    const quantity = parseInt(prompt('Quantity:'));
    if (!productId || !quantity) return;

    let products = getFromDB('grocer360_products');
    const product = products.find(p => p.id === parseInt(productId));
    if (!product) {
        alert('Product not found!');
        return;
    }

    product.stock += quantity;
    saveToDB('grocer360_products', products);

    const transactions = getFromDB('grocer360_stock_transactions');
    transactions.push({
        id: Date.now(),
        productId: parseInt(productId),
        type: 'in',
        quantity,
        date: new Date().toISOString()
    });
    saveToDB('grocer360_stock_transactions', transactions);

    loadInventory();
    showNotification('Stock updated!');
}

function showStockOut() {
    const productId = prompt('Product ID:');
    const quantity = parseInt(prompt('Quantity:'));
    if (!productId || !quantity) return;

    let products = getFromDB('grocer360_products');
    const product = products.find(p => p.id === parseInt(productId));
    if (!product) {
        alert('Product not found!');
        return;
    }

    if (product.stock < quantity) {
        alert('Insufficient stock!');
        return;
    }

    product.stock -= quantity;
    saveToDB('grocer360_products', products);

    const transactions = getFromDB('grocer360_stock_transactions');
    transactions.push({
        id: Date.now(),
        productId: parseInt(productId),
        type: 'out',
        quantity,
        date: new Date().toISOString()
    });
    saveToDB('grocer360_stock_transactions', transactions);

    loadInventory();
    showNotification('Stock updated!');
}

// Stock Reports
function loadStockReports() {
    generateStockReport();
}

function generateStockReport() {
    const category = document.getElementById('reportCategory')?.value || 'all';
    const date = document.getElementById('reportDate')?.value;

    let products = getFromDB('grocer360_products');
    if (category !== 'all') {
        products = products.filter(p => p.category === category);
    }

    const reportContent = document.getElementById('stockReportContent');
    if (!reportContent) return;

    reportContent.innerHTML = `
        <table class="data-table">
            <thead>
                <tr>
                    <th>Product</th>
                    <th>SKU</th>
                    <th>Category</th>
                    <th>Brand</th>
                    <th>Stock</th>
                    <th>Status</th>
                </tr>
            </thead>
            <tbody>
                ${products.map(p => `
                    <tr>
                        <td>${p.name}</td>
                        <td>${p.sku}</td>
                        <td>${p.category}</td>
                        <td>${p.brand}</td>
                        <td>${p.stock}</td>
                        <td>${p.stock === 0 ? 'Out' : (p.stock < 10 ? 'Low' : 'OK')}</td>
                    </tr>
                `).join('')}
            </tbody>
        </table>
    `;
}

function exportReport(type) {
    alert(`Export ${type} report - would generate CSV/Excel/PDF`);
}

// Item Ledger
function loadLedger() {
    const products = getFromDB('grocer360_products');
    const transactions = getFromDB('grocer360_stock_transactions');
    const tbody = document.getElementById('ledgerTableBody');
    if (!tbody) return;

    tbody.innerHTML = products.map(product => {
        const productTransactions = transactions.filter(t => t.productId === product.id);
        const stockIn = productTransactions.filter(t => t.type === 'in').reduce((sum, t) => sum + t.quantity, 0);
        const stockOut = productTransactions.filter(t => t.type === 'out').reduce((sum, t) => sum + t.quantity, 0);
        const openingBalance = product.stock - stockIn + stockOut;
        const closingBalance = product.stock;

        return `
            <tr>
                <td>${product.name}</td>
                <td>${openingBalance}</td>
                <td>${stockIn}</td>
                <td>${stockOut}</td>
                <td>${closingBalance}</td>
            </tr>
        `;
    }).join('');
}

// POS System
function loadPOSProducts() {
    const products = getFromDB('grocer360_products').filter(p => p.stock > 0);
    const posProducts = document.getElementById('posProducts');
    if (!posProducts) return;

    posProducts.innerHTML = products.map(product => `
        <div class="product-card" onclick="addToPOSCart(${product.id})" style="cursor: pointer;">
            <div class="product-image">${product.image}</div>
            <div class="product-info">
                <h3>${product.name}</h3>
                <p>৳${product.price.toFixed(2)}</p>
                <p>Stock: ${product.stock}</p>
            </div>
        </div>
    `).join('');

    updatePOSCart();
}

function addToPOSCart() {
    const barcode = document.getElementById('posBarcodeInput').value;
    if (!barcode) return;

    const products = getFromDB('grocer360_products');
    let product = products.find(p => p.sku === barcode);
    if (!product) {
        product = products.find(p => p.id === parseInt(barcode));
    }

    if (!product || product.stock === 0) {
        showNotification('Product not found or out of stock!');
        document.getElementById('posBarcodeInput').value = '';
        return;
    }

    const existingItem = posCart.find(item => item.id === product.id);
    if (existingItem) {
        if (existingItem.quantity >= product.stock) {
            showNotification('Not enough stock!');
            return;
        }
        existingItem.quantity += 1;
    } else {
        posCart.push({ ...product, quantity: 1 });
    }

    document.getElementById('posBarcodeInput').value = '';
    updatePOSCart();
}

function updatePOSCart() {
    const posCartDiv = document.getElementById('posCart');
    if (!posCartDiv) return;

    if (posCart.length === 0) {
        posCartDiv.innerHTML = '<p>Cart is empty</p>';
        document.getElementById('posTotal').textContent = '0.00';
        return;
    }

    const discounts = getFromDB('grocer360_discounts').filter(d => {
        const now = new Date();
        return now >= new Date(d.startDate) && now <= new Date(d.endDate);
    });

    let total = 0;
    posCartDiv.innerHTML = posCart.map(item => {
        const discount = getProductDiscount(item, discounts);
        const finalPrice = discount ? item.price * (1 - discount.percentage / 100) : item.price;
        const itemTotal = finalPrice * item.quantity;
        total += itemTotal;

        return `
            <div class="pos-cart-item">
                <div>
                    <strong>${item.name}</strong>
                    <p>৳${finalPrice.toFixed(2)} x ${item.quantity}</p>
                </div>
                <button class="btn-danger btn-small" onclick="removeFromPOSCart(${item.id})">Remove</button>
            </div>
        `;
    }).join('');

    document.getElementById('posTotal').textContent = total.toFixed(2);
}

function removeFromPOSCart(productId) {
    posCart = posCart.filter(item => item.id !== productId);
    updatePOSCart();
}

function processPOSSale() {
    if (posCart.length === 0) {
        showNotification('Cart is empty!');
        return;
    }

    const orders = getFromDB('grocer360_orders');
    const products = getFromDB('grocer360_products');
    const discounts = getFromDB('grocer360_discounts').filter(d => {
        const now = new Date();
        return now >= new Date(d.startDate) && now <= new Date(d.endDate);
    });

    let total = 0;
    const orderItems = posCart.map(item => {
        const discount = getProductDiscount(item, discounts);
        const finalPrice = discount ? item.price * (1 - discount.percentage / 100) : item.price;
        total += finalPrice * item.quantity;

        const product = products.find(p => p.id === item.id);
        if (product) {
            product.stock -= item.quantity;
        }

        return {
            productId: item.id,
            name: item.name,
            quantity: item.quantity,
            price: finalPrice,
            total: finalPrice * item.quantity
        };
    });

    const newOrder = {
        id: Date.now(),
        items: orderItems,
        total: total,
        status: 'completed',
        type: 'pos',
        createdAt: new Date().toISOString()
    };

    orders.push(newOrder);
    saveToDB('grocer360_orders', orders);
    saveToDB('grocer360_products', products);

    posCart = [];
    updatePOSCart();
    loadPOSProducts();
    showNotification('Sale completed!');
}

function printReceipt() {
    if (posCart.length === 0) {
        alert('Cart is empty!');
        return;
    }
    alert('Print receipt - would print receipt here');
}

// Finance Management
function loadFinance() {
    const period = document.getElementById('financePeriod')?.value || 'monthly';
    const orders = getFromDB('grocer360_orders');
    const expenses = getFromDB('grocer360_expenses');
    const products = getFromDB('grocer360_products');

    const now = new Date();
    let startDate;
    if (period === 'daily') startDate = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    else if (period === 'weekly') startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    else if (period === 'monthly') startDate = new Date(now.getFullYear(), now.getMonth(), 1);
    else startDate = new Date(now.getFullYear(), 0, 1);

    const periodOrders = orders.filter(o => new Date(o.createdAt) >= startDate);
    const periodExpenses = expenses.filter(e => new Date(e.date) >= startDate);

    const totalSales = periodOrders.reduce((sum, o) => sum + o.total, 0);
    const totalExpenses = periodExpenses.reduce((sum, e) => sum + e.amount, 0);
    const netProfit = totalSales - totalExpenses;

    document.getElementById('totalSales').textContent = `৳${totalSales.toFixed(2)}`;
    document.getElementById('totalExpenses').textContent = `৳${totalExpenses.toFixed(2)}`;
    document.getElementById('netProfit').textContent = `৳${netProfit.toFixed(2)}`;
    document.getElementById('netProfit').parentElement.style.color = netProfit >= 0 ? 'green' : 'red';

    const expensesList = document.getElementById('expensesList');
    if (expensesList) {
        expensesList.innerHTML = periodExpenses.length > 0
            ? periodExpenses.reverse().map(expense => `
                <div style="padding: 1rem; border-bottom: 1px solid #ddd; display: flex; justify-content: space-between;">
                    <div>
                        <strong>${expense.description}</strong>
                        <p>${expense.category} - ${new Date(expense.date).toLocaleDateString()}</p>
                    </div>
                    <strong>৳${expense.amount.toFixed(2)}</strong>
                </div>
            `).join('')
            : '<p>No expenses recorded</p>';
    }
}

function addExpense() {
    const description = prompt('Expense Description:');
    if (!description) return;

    const category = prompt('Category (product cost/staff/rent/utilities/other):');
    const amount = parseFloat(prompt('Amount:'));
    const date = prompt('Date (YYYY-MM-DD) or leave blank for today:') || new Date().toISOString().split('T')[0];

    const expenses = getFromDB('grocer360_expenses');
    expenses.push({
        id: Date.now(),
        description,
        category,
        amount,
        date
    });

    saveToDB('grocer360_expenses', expenses);
    loadFinance();
    showNotification('Expense added!');
}

// User Management
function loadUsers() {
    const users = getFromDB('grocer360_users');
    const tbody = document.getElementById('usersTableBody');
    if (!tbody) return;

    tbody.innerHTML = users.map(user => `
        <tr>
            <td>${user.name}</td>
            <td>${user.email}</td>
            <td>${user.role}</td>
            <td>Full Access</td>
            <td>
                <button class="btn-edit btn-small" onclick="editUser(${user.id})">Edit</button>
                <button class="btn-danger btn-small" onclick="deleteUser(${user.id})" ${user.id === currentUser.id ? 'disabled' : ''}>Delete</button>
            </td>
        </tr>
    `).join('');
}

function showAddUser() {
    alert('Add user feature - would open modal to add employee/admin');
}

function editUser(id) {
    alert(`Edit user ${id} - would open edit modal`);
}

function deleteUser(id) {
    if (confirm('Delete this user?')) {
        let users = getFromDB('grocer360_users');
        users = users.filter(u => u.id !== id);
        saveToDB('grocer360_users', users);
        loadUsers();
        showNotification('User deleted!');
    }
}

// ==================== QR CODE FUNCTIONS ====================

function generateShopQRCode(shopId, shopName) {
    // Generate a unique QR code URL/data for the shop
    // This will be a link to the shop's page or unique identifier
    const qrData = `${window.location.origin}${window.location.pathname}?shop=${shopId}&name=${encodeURIComponent(shopName)}`;
    return {
        data: qrData,
        shopId: shopId,
        shopName: shopName
    };
}

function loadShopQRCode() {
    if (!currentUser || currentUser.role !== 'shopowner') return;
    
    // Check if QR code exists, if not generate it
    let users = getFromDB('grocer360_users');
    let user = users.find(u => u.id === currentUser.id);
    
    if (!user.shopQRCode && user.shopName) {
        user.shopQRCode = generateShopQRCode(user.id, user.shopName);
        user.qrCodeGeneratedAt = new Date().toISOString();
        const index = users.findIndex(u => u.id === user.id);
        users[index] = user;
        saveToDB('grocer360_users', users);
        currentUser = user;
        localStorage.setItem('currentUser', JSON.stringify(user));
    }
    
    if (user.shopQRCode) {
        const qrDisplay = document.getElementById('shopQRCodeDisplay');
        if (qrDisplay) {
            qrDisplay.innerHTML = '';
            new QRCode(qrDisplay, {
                text: user.shopQRCode.data,
                width: 256,
                height: 256,
                colorDark: '#000000',
                colorLight: '#ffffff',
                correctLevel: QRCode.CorrectLevel.H
            });
        }
        
        document.getElementById('qrShopName').textContent = user.shopName || 'N/A';
        document.getElementById('qrShopId').textContent = user.id;
        document.getElementById('qrGeneratedDate').textContent = user.qrCodeGeneratedAt 
            ? new Date(user.qrCodeGeneratedAt).toLocaleDateString() 
            : 'N/A';
    }
}

function downloadQRCode() {
    const qrDisplay = document.getElementById('shopQRCodeDisplay');
    if (!qrDisplay || !qrDisplay.querySelector('canvas')) {
        alert('QR code not generated yet!');
        return;
    }
    
    const canvas = qrDisplay.querySelector('canvas');
    const link = document.createElement('a');
    link.download = `shop-qr-code-${currentUser.id}.png`;
    link.href = canvas.toDataURL();
    link.click();
    showNotification('QR code downloaded successfully!');
}

function printQRCode() {
    const qrDisplay = document.getElementById('shopQRCodeDisplay');
    if (!qrDisplay || !qrDisplay.querySelector('canvas')) {
        alert('QR code not generated yet!');
        return;
    }
    
    const printWindow = window.open('', '', 'height=600,width=600');
    printWindow.document.write(`
        <html>
            <head>
                <title>Shop QR Code</title>
                <style>
                    body { 
                        display: flex; 
                        flex-direction: column; 
                        align-items: center; 
                        justify-content: center; 
                        height: 100vh;
                        margin: 0;
                        font-family: Arial, sans-serif;
                    }
                    h2 { margin-bottom: 1rem; }
                    p { margin: 0.5rem 0; }
                </style>
            </head>
            <body>
                <h2>${currentUser.shopName || 'Shop'} QR Code</h2>
                ${qrDisplay.innerHTML}
                <p><strong>Shop ID:</strong> ${currentUser.id}</p>
                <p><strong>Scan this QR code to visit our shop!</strong></p>
            </body>
        </html>
    `);
    printWindow.document.close();
    printWindow.print();
}

// ==================== SHOP SEARCH FUNCTIONS ====================

function loadShops() {
    const users = getFromDB('grocer360_users');
    const shops = users.filter(u => u.role === 'shopowner' && u.shopName);
    
    displayShops(shops);
}

function displayShops(shops) {
    const shopsGrid = document.getElementById('shopsGrid');
    if (!shopsGrid) return;
    
    if (shops.length === 0) {
        shopsGrid.innerHTML = '<p class="empty-shops">No shops found. Be the first to register!</p>';
        return;
    }
    
    shopsGrid.innerHTML = shops.map(shop => {
        const shopProducts = getFromDB('grocer360_products');
        const shopProductCount = shopProducts.length; // In a real system, this would be filtered by shop
        
        return `
            <div class="shop-card">
                <div class="shop-icon">
                    <i class="fas fa-store"></i>
                </div>
                <div class="shop-info">
                    <h3 class="shop-name">${shop.shopName}</h3>
                    <p class="shop-owner">Owner: ${shop.name}</p>
                    <p class="shop-products">Products: ${shopProductCount}</p>
                    <p class="shop-joined">Joined: ${new Date(shop.createdAt).toLocaleDateString()}</p>
                </div>
                <div class="shop-actions">
                    <button class="btn-primary" onclick="viewShopProducts(${shop.id})">
                        <i class="fas fa-eye"></i> View Shop
                    </button>
                    ${shop.shopQRCode ? `
                        <button class="btn-secondary" onclick="viewShopQR(${shop.id})">
                            <i class="fas fa-qrcode"></i> QR Code
                        </button>
                    ` : ''}
                </div>
            </div>
        `;
    }).join('');
}

function filterShops() {
    const searchTerm = document.getElementById('shopSearch').value.toLowerCase();
    const users = getFromDB('grocer360_users');
    let shops = users.filter(u => u.role === 'shopowner' && u.shopName);
    
    if (searchTerm) {
        shops = shops.filter(shop => 
            shop.shopName.toLowerCase().includes(searchTerm) ||
            shop.name.toLowerCase().includes(searchTerm) ||
            shop.email.toLowerCase().includes(searchTerm)
        );
    }
    
    displayShops(shops);
}

function viewShopProducts(shopId) {
    // Filter products by shop (in a real system, products would have shopId)
    // For now, show all products
    showCustomerSection('catalog');
    document.getElementById('customerSearch').value = '';
    loadCustomerCatalog();
    showNotification('Showing products from all shops');
}

function viewShopQR(shopId) {
    const users = getFromDB('grocer360_users');
    const shop = users.find(u => u.id === shopId);
    
    if (!shop || !shop.shopQRCode) {
        alert('QR code not available for this shop');
        return;
    }
    
    // Create a modal to show the QR code
    const modal = document.createElement('div');
    modal.className = 'modal active';
    modal.innerHTML = `
        <div class="modal-content">
            <span class="close-modal" onclick="this.closest('.modal').remove()">&times;</span>
            <h2>${shop.shopName} - QR Code</h2>
            <div id="viewShopQRDisplay" style="display: flex; justify-content: center; margin: 2rem 0;"></div>
            <p style="text-align: center;"><strong>Shop ID:</strong> ${shop.id}</p>
        </div>
    `;
    document.body.appendChild(modal);
    
    // Generate QR code
    setTimeout(() => {
        const qrDisplay = document.getElementById('viewShopQRDisplay');
        if (qrDisplay) {
            new QRCode(qrDisplay, {
                text: shop.shopQRCode.data,
                width: 200,
                height: 200,
                colorDark: '#000000',
                colorLight: '#ffffff',
                correctLevel: QRCode.CorrectLevel.H
            });
        }
    }, 100);
}

// Utility Functions
function showNotification(message, type = 'success') {
    const popup = document.getElementById('notificationPopup');
    if (popup) {
        popup.textContent = message;
        popup.className = `notification-popup show ${type}`;
        setTimeout(() => {
            popup.classList.remove('show');
        }, 3000);
    } else {
        alert(message);
    }
}

// Initialize product selectors when sections load
document.addEventListener('DOMContentLoaded', () => {
    setTimeout(() => {
        const barcodeProduct = document.getElementById('barcodeProduct');
        if (barcodeProduct) {
            const products = getFromDB('grocer360_products');
            barcodeProduct.innerHTML = '<option value="">Select Product</option>' +
                products.map(p => `<option value="${p.id}">${p.name} (${p.sku})</option>`).join('');
        }
    }, 100);
});
