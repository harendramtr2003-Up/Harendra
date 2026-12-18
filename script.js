// ==========================================
// GANESH MEDICAL STORE - SCRIPT.JS
// ==========================================

// LOCAL STORAGE
const STORAGE = {
    medicines: "gms_medicines_v2",
    sales: "gms_sales_v2",
    owner: "gms_owner_v2",
    customers: "gms_customers_v2",
    payments: "gms_payments_v2"
};

let medicines = readStore(STORAGE.medicines, []);
let sales = readStore(STORAGE.sales, []);
let owner = readStore(STORAGE.owner, {});
let customers = readStore(STORAGE.customers, []);
let payments = readStore(STORAGE.payments, []);

function readStore(key, fallback) {
    try {
        const value = localStorage.getItem(key);
        return value ? JSON.parse(value) : fallback;
    } catch (error) {
        console.warn("Data read error:", error);
        return fallback;
    }
}

function saveStore() {
    localStorage.setItem(STORAGE.medicines, JSON.stringify(medicines));
    localStorage.setItem(STORAGE.sales, JSON.stringify(sales));
    localStorage.setItem(STORAGE.owner, JSON.stringify(owner));
    localStorage.setItem(STORAGE.customers, JSON.stringify(customers));
    localStorage.setItem(STORAGE.payments, JSON.stringify(payments));
}

function el(id) {
    return document.getElementById(id);
}

function text(id, value) {
    const node = el(id);
    if (node) node.textContent = value;
}

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    }[char]));
}

// ==========================================
// EXPIRY DATE FUNCTIONS
// ==========================================

function daysToExpiry(dateString) {
    if (!dateString) return null;

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const expiry = new Date(dateString + "T00:00:00");

    if (Number.isNaN(expiry.getTime())) return null;

    return Math.round((expiry - today) / 86400000);
}

function expiryClass(dateString) {
    const days = daysToExpiry(dateString);

    if (days === null) return "normal";
    if (days < 0) return "expired";
    if (days <= 60) return "expiry-blink";
    if (days <= 90) return "expiry-warning";

    return "normal";
}

function expiryLabel(dateString) {
    const days = daysToExpiry(dateString);

    if (days === null) return "Date unavailable";
    if (days < 0) return "Expired";
    if (days === 0) return "Expires Today";
    if (days <= 60) return "Expiring in " + days + " days";
    if (days <= 90) return days + " days left - Warning";

    return "In date";
}

function isExpired(medicine) {
    const days = daysToExpiry(medicine.expiry);
    return days !== null && days < 0;
}

// ==========================================
// ADD MEDICINE
// ==========================================

function addMedicine(event) {
    event.preventDefault();

    const medicine = {
        id: Date.now(),
        name: el("medicineName").value.trim(),
        batch: el("batchNumber").value.trim(),
        company: el("company").value.trim(),
        supplier: el("supplier").value.trim(),
        category: el("category").value,
        purchasePrice: Number(el("purchasePrice").value),
        sellingPrice: Number(el("sellingPrice").value),
        stock: Number(el("stock").value),
        minStock: Number(el("minStock").value || 5),
        rack: el("rack").value.trim(),
        expiry: el("expiryDate").value
    };

    if (!medicine.name || !medicine.batch || !medicine.expiry) {
        alert("Medicine name, batch number and expiry date required.");
        return;
    }

    if (
        medicine.purchasePrice < 0 ||
        medicine.sellingPrice < 0 ||
        medicine.stock < 0 ||
        medicine.minStock < 0
    ) {
        alert("Please enter valid price and stock.");
        return;
    }

    if (isExpired(medicine)) {
        alert("Expired medicine cannot be added as saleable stock.");
        return;
    }

    medicines.push(medicine);

    saveStore();

    el("medicineForm").reset();
    el("minStock").value = 5;

    renderAll();

    alert("Medicine added successfully!");
}

// ==========================================
// DELETE MEDICINE
// ==========================================

function deleteMedicine(id) {
    if (!confirm("Are you sure you want to delete this medicine?")) {
        return;
    }

    medicines = medicines.filter(item => item.id !== id);

    saveStore();
    renderAll();
}

// ==========================================
// DISPLAY MEDICINES
// ==========================================

function renderMedicines(searchTerm = "") {
    const body = el("medicineTable");

    if (!body) return;

    const term = searchTerm.trim().toLowerCase();

    const filtered = medicines.filter(item =>
        [item.name, item.batch, item.company].some(value =>
            String(value || "").toLowerCase().includes(term)
        )
    );

    if (!filtered.length) {
        body.innerHTML = `
            <tr>
                <td colspan="10" class="empty-state">
                    No matching medicines found.
                </td>
            </tr>`;
        return;
    }

    body.innerHTML = filtered.map((item, index) => {

        const status = expiryClass(item.expiry);

        const pillClass =
            status === "expired" || status === "expiry-blink"
                ? "status-danger"
                : status === "expiry-warning"
                    ? "status-warning"
                    : "status-normal";

        return `
        <tr class="${status}">
            <td>${index + 1}</td>
            <td>
                <strong>${escapeHTML(item.name)}</strong>
                <br>
                <small>${escapeHTML(item.category || "")}</small>
            </td>
            <td>${escapeHTML(item.batch || "-")}</td>
            <td>${escapeHTML(item.company || "-")}</td>
            <td>₹${Number(item.purchasePrice || 0).toFixed(2)}</td>
            <td>₹${Number(item.sellingPrice || 0).toFixed(2)}</td>
            <td>${Number(item.stock || 0)}</td>
            <td>${escapeHTML(item.expiry || "-")}</td>
            <td>
                <span class="status-pill ${pillClass}">
                    ${escapeHTML(expiryLabel(item.expiry))}
                </span>
            </td>
            <td>
                <button class="delete-btn"
                    onclick="deleteMedicine(${Number(item.id)})">
                    Delete
                </button>
            </td>
        </tr>`;
    }).join("");
}

// ==========================================
// EXPIRY ALERTS
// ==========================================

function renderExpiryAlerts() {
    const box = el("expiryAlerts");

    if (!box) return;

    const alerts = medicines
        .filter(item => {
            const days = daysToExpiry(item.expiry);
            return days !== null && days <= 90;
        })
        .sort((a, b) =>
            daysToExpiry(a.expiry) - daysToExpiry(b.expiry)
        );

    if (!alerts.length) {
        box.innerHTML = `
            <p class="empty-state">
                No expiry alerts for next 90 days.
            </p>`;
        return;
    }

    box.innerHTML = alerts.map(item => {

        const status = expiryClass(item.expiry);

        return `
        <div class="alert-item ${status}">
            <div>
                <strong>${escapeHTML(item.name)}</strong>
                <small>
                    Batch: ${escapeHTML(item.batch || "-")}
                    · Stock: ${Number(item.stock || 0)}
                </small>
            </div>
            <b>${escapeHTML(expiryLabel(item.expiry))}</b>
        </div>`;
    }).join("");
    }

// ==========================================
// LOW STOCK ALERTS
// ==========================================

function renderLowStock() {
    const box = el("lowStockAlerts");

    if (!box) return;

    const lowStock = medicines.filter(item =>
        !isExpired(item) &&
        Number(item.stock) <= Number(item.minStock)
    );

    text("lowStockCount", lowStock.length);

    if (!lowStock.length) {
        box.innerHTML = `
            <p class="empty-state">
                No low-stock medicines.
            </p>`;
        return;
    }

    box.innerHTML = lowStock.map(item => `
        <div class="alert-item">
            <div>
                <strong>${escapeHTML(item.name)}</strong>
                <small>Batch: ${escapeHTML(item.batch || "-")}</small>
            </div>
            <b>${Number(item.stock)} left</b>
        </div>
    `).join("");
}

// ==========================================
// DASHBOARD
// ==========================================

function renderDashboard() {

    text("totalMedicines", medicines.length);

    const totalStock = medicines.reduce(
        (sum, item) => sum + Number(item.stock || 0), 0
    );

    const totalSales = sales.reduce(
        (sum, item) => sum + Number(item.total || 0), 0
    );

    text("totalStock", totalStock);

    text(
        "totalSales",
        "₹" + totalSales.toFixed(2)
    );
}

// ==========================================
// SALE MEDICINE DROPDOWN
// ==========================================

function loadSaleDropdown() {

    const select = el("saleMedicine");

    if (!select) return;

    const current = select.value;

    const available = medicines.filter(item =>
        Number(item.stock) > 0 && !isExpired(item)
    );

    select.innerHTML =
        `<option value="">Select medicine</option>` +

        available.map(item => `
            <option value="${Number(item.id)}">
                ${escapeHTML(item.name)}
                - Batch ${escapeHTML(item.batch || "-")}
                - Stock ${Number(item.stock)}
            </option>
        `).join("");

    if (available.some(item => String(item.id) === current)) {
        select.value = current;
    }

    updateBillPreview();
}

// ==========================================
// BILL TOTAL PREVIEW
// ==========================================

function updateBillPreview() {

    const medicine = medicines.find(item =>
        String(item.id) === el("saleMedicine")?.value
    );

    const quantity = Number(
        el("saleQuantity")?.value || 0
    );

    const total =
        medicine && quantity > 0
            ? medicine.sellingPrice * quantity
            : 0;

    text("billTotal", "₹" + total.toFixed(2));
}

// ==========================================
// COMPLETE SALE / UDHAAR SALE
// ==========================================

function completeSale(event) {

    event.preventDefault();

    const id = Number(el("saleMedicine").value);

    const quantity = Number(el("saleQuantity").value);

    const medicine = medicines.find(item => item.id === id);

    const customerName = el("customerName").value.trim();

    const customerPhone = el("customerPhone").value.trim();

    const paymentMode = el("salePaymentMode").value;

    if (!medicine) {
        alert("Please select a medicine.");
        return;
    }

    if (!Number.isInteger(quantity) || quantity <= 0) {
        alert("Enter a valid quantity.");
        return;
    }

    if (isExpired(medicine)) {
        alert("Expired medicine cannot be sold.");
        return;
    }

    if (medicine.stock < quantity) {
        alert("Not enough stock available.");
        return;
    }

    if (paymentMode === "udhar") {

        if (!customerName || !customerPhone) {
            alert("Udhar ke liye customer name aur mobile number zaroori hai.");
            return;
        }

        if (!/^[0-9+() -]{7,18}$/.test(customerPhone)) {
            alert("Please enter a valid mobile number.");
            return;
        }
    }

    const total = Number(
        (medicine.sellingPrice * quantity).toFixed(2)
    );

    medicine.stock -= quantity;

    const sale = {
        id: Date.now(),
        medicineName: medicine.name,
        batch: medicine.batch,
        quantity: quantity,
        price: medicine.sellingPrice,
        total: total,
        customer: customerName || "Walk-in Customer",
        customerPhone: customerPhone || "",
        paymentMode: paymentMode,
        date: new Date().toLocaleString("en-IN")
    };

    sales.unshift(sale);

    // ADD CUSTOMER UDHAAR
    if (paymentMode === "udhar") {

        let customer = customers.find(
            c => c.phone === customerPhone
        );

        if (!customer) {

            customer = {
                id: Date.now() + 1,
                name: customerName,
                phone: customerPhone,
                totalUdhar: 0,
                totalPaid: 0
            };

            customers.push(customer);

        } else {

            customer.name = customerName || customer.name;
        }

        customer.totalUdhar = Number(
            (
                Number(customer.totalUdhar || 0) + total
            ).toFixed(2)
        );

        sale.customerId = customer.id;
    }

    saveStore();

    el("saleForm").reset();

    renderAll();

    if (paymentMode === "udhar") {
        alert(
            "Udhar sale saved successfully!\nAmount: ₹" +
            total.toFixed(2)
        );
    } else {
        alert(
            "Sale completed!\nTotal: ₹" +
            total.toFixed(2)
        );
    }
}

// ==========================================
// SALES HISTORY
// ==========================================

function renderSales() {

    const body = el("salesTable");

    if (!body) return;

    if (!sales.length) {
        body.innerHTML = `
            <tr>
                <td colspan="7" class="empty-state">
                    No sales recorded yet.
                </td>
            </tr>`;
        return;
    }

    body.innerHTML = sales.map((sale, index) => `
        <tr>
            <td>${index + 1}</td>

            <td>
                ${escapeHTML(sale.medicineName)}
                <br>
                <small>Batch: ${escapeHTML(sale.batch || "-")}</small>
            </td>

            <td>${Number(sale.quantity)}</td>

            <td>₹${Number(sale.price).toFixed(2)}</td>

            <td>
                <strong>₹${Number(sale.total).toFixed(2)}</strong>
            </td>

            <td>
                ${escapeHTML(sale.customer || "Walk-in Customer")}
                <br>
                <small>
                    ${sale.paymentMode === "udhar" ? "UDHAR" : "PAID"}
                </small>
            </td>

            <td>${escapeHTML(sale.date || "")}</td>
        </tr>
    `).join("");
}
// ==========================================
// UDHAAR MANAGEMENT
// ==========================================

function customerBalance(customer) {

    return Math.max(
        0,
        Number(customer.totalUdhar || 0) -
        Number(customer.totalPaid || 0)
    );
}

// DISPLAY CUSTOMER UDHAAR
function renderUdhar() {

    const totalGiven = customers.reduce(
        (sum, c) => sum + Number(c.totalUdhar || 0), 0
    );

    const totalPaid = customers.reduce(
        (sum, c) => sum + Number(c.totalPaid || 0), 0
    );

    const totalBalance = customers.reduce(
        (sum, c) => sum + customerBalance(c), 0
    );

    text(
        "totalUdharGiven",
        "₹" + totalGiven.toFixed(2)
    );

    text(
        "totalUdharPaid",
        "₹" + totalPaid.toFixed(2)
    );

    text(
        "totalUdharBalance",
        "₹" + totalBalance.toFixed(2)
    );

    text(
        "udharCustomerCount",
        customers.filter(c => customerBalance(c) > 0).length
    );

    // CUSTOMER SEARCH
    const term = (
        el("udharSearch")?.value || ""
    ).trim().toLowerCase();

    const table = el("udharTable");

    const filtered = customers.filter(c =>
        `${c.name || ""} ${c.phone || ""}`
            .toLowerCase()
            .includes(term)
    );

    // CUSTOMER LEDGER TABLE
    if (table) {

        table.innerHTML = filtered.length
            ? filtered.map((c, i) => {

                const balance = customerBalance(c);

                return `
                <tr>
                    <td>${i + 1}</td>

                    <td>${escapeHTML(c.name)}</td>

                    <td>${escapeHTML(c.phone)}</td>

                    <td>
                        ₹${Number(c.totalUdhar || 0).toFixed(2)}
                    </td>

                    <td>
                        ₹${Number(c.totalPaid || 0).toFixed(2)}
                    </td>

                    <td>
                        <strong>₹${balance.toFixed(2)}</strong>
                    </td>

                    <td>
                        <span class="status-pill ${
                            balance > 0
                                ? "status-warning"
                                : "status-normal"
                        }">
                            ${balance > 0 ? "Payment Pending" : "Paid"}
                        </span>
                    </td>
                </tr>`;
            }).join("")

            : `
            <tr>
                <td colspan="7" class="empty-state">
                    No udhar records found.
                </td>
            </tr>`;
    }

    // OUTSTANDING CUSTOMER SUMMARY
    const summary = el("udharSummary");

    const dueCustomers = customers.filter(
        c => customerBalance(c) > 0
    );

    if (summary) {

        summary.innerHTML = dueCustomers.length
            ? dueCustomers.map(c => `
                <div class="alert-item customer-balance">
                    <div>
                        <strong>${escapeHTML(c.name)}</strong>
                        <small>${escapeHTML(c.phone)}</small>
                    </div>

                    <b>₹${customerBalance(c).toFixed(2)} due</b>
                </div>
            `).join("")

            : `
            <p class="empty-state">
                No outstanding customer balance.
            </p>`;
    }

    // PAYMENT CUSTOMER DROPDOWN
    const select = el("paymentCustomer");

    if (select) {

        const current = select.value;

        select.innerHTML =
            `<option value="">Select customer</option>` +

            customers
                .filter(c => customerBalance(c) > 0)
                .map(c => `
                    <option value="${Number(c.id)}">
                        ${escapeHTML(c.name)}
                        - ${escapeHTML(c.phone)}
                        - Due ₹${customerBalance(c).toFixed(2)}
                    </option>
                `).join("");

        if ([...select.options].some(o => o.value === current)) {
            select.value = current;
        }
    }

    // PAYMENT HISTORY
    const history = el("paymentHistoryTable");

    if (history) {

        history.innerHTML = payments.length
            ? payments.map((p, i) => `
                <tr>
                    <td>${i + 1}</td>

                    <td>${escapeHTML(p.customerName)}</td>

                    <td>${escapeHTML(p.phone)}</td>

                    <td>
                        <strong>₹${Number(p.amount).toFixed(2)}</strong>
                    </td>

                    <td>${escapeHTML(p.method)}</td>

                    <td>${escapeHTML(p.note || "-")}</td>

                    <td>${escapeHTML(p.date)}</td>
                </tr>
            `).join("")

            : `
            <tr>
                <td colspan="7" class="empty-state">
                    No payments recorded yet.
                </td>
            </tr>`;
    }
}

// ==========================================
// RECORD CUSTOMER PAYMENT
// ==========================================

function recordCustomerPayment(event) {

    event.preventDefault();

    const customerId = Number(
        el("paymentCustomer").value
    );

    const amount = Number(
        el("paymentAmount").value
    );

    const customer = customers.find(
        c => c.id === customerId
    );

    if (!customer) {
        alert("Please select a customer.");
        return;
    }

    if (!Number.isFinite(amount) || amount <= 0) {
        alert("Enter a valid payment amount.");
        return;
    }

    const due = customerBalance(customer);

    if (amount > due) {
        alert(
            "Payment remaining balance se zyada nahi ho sakta.\n" +
            "Remaining: ₹" + due.toFixed(2)
        );
        return;
    }

    // UPDATE CUSTOMER PAYMENT
    customer.totalPaid = Number(
        (
            Number(customer.totalPaid || 0) + amount
        ).toFixed(2)
    );

    // SAVE PAYMENT HISTORY
    payments.unshift({
        id: Date.now(),
        customerName: customer.name,
        phone: customer.phone,
        amount: amount,
        method: el("paymentMethod").value,
        note: el("paymentNote").value.trim(),
        date: new Date().toLocaleString("en-IN")
    });

    saveStore();

    el("paymentForm").reset();

    renderUdhar();
    renderDashboard();

    alert(
        "Payment received successfully!\n" +
        "Received: ₹" + amount.toFixed(2) + "\n" +
        "Remaining: ₹" +
        customerBalance(customer).toFixed(2)
    );
}
// ==========================================
// OWNER DETAILS
// ==========================================

function saveOwnerDetails(event) {

    event.preventDefault();

    owner = {

        name: el("ownerName").value.trim(),

        phone: el("ownerPhone").value.trim(),

        email: el("ownerEmail").value.trim(),

        storeName:
            el("storeName").value.trim() ||
            "Ganesh Medical Store",

        gst: el("ownerGst").value.trim(),

        license: el("drugLicense").value.trim(),

        address: el("ownerAddress").value.trim(),

        opening: el("openingTime").value,

        closing: el("closingTime").value
    };

    if (
        owner.phone &&
        !/^[0-9+() -]{7,18}$/.test(owner.phone)
    ) {
        alert("Please enter a valid phone number.");
        return;
    }

    saveStore();

    renderOwner();

    alert("Owner details saved successfully!");
}

// DISPLAY OWNER DETAILS
function renderOwner() {

    const fields = {

        ownerName: owner.name || "",

        ownerPhone: owner.phone || "",

        ownerEmail: owner.email || "",

        storeName:
            owner.storeName || "Ganesh Medical Store",

        ownerGst: owner.gst || "",

        drugLicense: owner.license || "",

        ownerAddress: owner.address || "",

        openingTime: owner.opening || "",

        closingTime: owner.closing || ""
    };

    Object.entries(fields).forEach(([id, value]) => {

        if (el(id)) {
            el(id).value = value;
        }

    });

    text(
        "previewOwnerName",
        owner.name || "Owner Name"
    );

    text(
        "previewStoreName",
        owner.storeName || "Ganesh Medical Store"
    );

    text(
        "previewPhone",
        owner.phone || "Not added"
    );

    text(
        "previewEmail",
        owner.email || "Not added"
    );

    text(
        "previewGst",
        owner.gst || "Not added"
    );

    text(
        "previewLicense",
        owner.license || "Not added"
    );

    text(
        "previewAddress",
        owner.address || "Not added"
    );

    const hours =
        owner.opening && owner.closing
            ? owner.opening + " - " + owner.closing
            : "Not added";

    text("previewHours", hours);
}

// ==========================================
// RENDER ALL WEBSITE DATA
// ==========================================

function renderAll() {

    renderMedicines(
        el("medicineSearch")?.value || ""
    );

    renderExpiryAlerts();

    renderLowStock();

    renderDashboard();

    renderSales();

    renderUdhar();

    loadSaleDropdown();

    renderOwner();
}

// ==========================================
// WEBSITE INITIALIZATION
// ==========================================

document.addEventListener("DOMContentLoaded", function () {

    text(
        "todayDate",
        new Date().toLocaleDateString("en-IN", {
            weekday: "short",
            day: "2-digit",
            month: "short",
            year: "numeric"
        })
    );

    text("year", new Date().getFullYear());

    // MEDICINE FORM
    el("medicineForm")?.addEventListener(
        "submit",
        addMedicine
    );

    // BILLING FORM
    el("saleForm")?.addEventListener(
        "submit",
        completeSale
    );

    // OWNER FORM
    el("ownerForm")?.addEventListener(
        "submit",
        saveOwnerDetails
    );

    // PAYMENT FORM
    el("paymentForm")?.addEventListener(
        "submit",
        recordCustomerPayment
    );

    // SEARCH MEDICINES
    el("medicineSearch")?.addEventListener(
        "input",
        event => renderMedicines(event.target.value)
    );

    // SEARCH UDHAAR CUSTOMERS
    el("udharSearch")?.addEventListener(
        "input",
        renderUdhar
    );

    // BILL TOTAL UPDATE
    el("saleMedicine")?.addEventListener(
        "change",
        updateBillPreview
    );

    el("saleQuantity")?.addEventListener(
        "input",
        updateBillPreview
    );

    // LOAD ALL DATA
    renderAll();

});


// ==================================================
// NEW ADDITION: HEADER CONTACT ACCESSIBILITY
// Existing medicine, billing, sales and udhar logic
// above remains unchanged.
// ==================================================

document.addEventListener("DOMContentLoaded", function () {
    const headerPhone = document.querySelector(".header-owner-contact a");

    if (headerPhone) {
        headerPhone.setAttribute(
            "aria-label",
            "Call Pro. Rakesh Kumar at 9520198005"
        );
    }
});