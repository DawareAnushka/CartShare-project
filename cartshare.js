const $ = id => document.getElementById(id);

let currentUser = "";
let currentRoom = "";
let roomData = null;

const STORAGE_KEY = "cartshare_rooms";

function getRooms() {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || {};
}

function saveRooms(rooms) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(rooms));
}

function showMessage(message, success = false) {
    $("message").textContent = message;
    $("message").style.color = success ? "#269B78" : "#D14E67";
}

function showToast(message) {
    $("toast").textContent = message;
    $("toast").classList.add("show");

    setTimeout(() => {
        $("toast").classList.remove("show");
    }, 2500);
}

function generateCode() {
    const characters = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    let code = "";
    const rooms = getRooms();

    do {
        code = "";

        for (let i = 0; i < 6; i++) {
            code += characters[Math.floor(Math.random() * characters.length)];
        }

    } while (rooms[code]);

    return code;
}

function createRoom() {
    const name = $("name").value.trim();

    if (!name) {
        showMessage("Please enter your name first.");
        $("name").focus();
        return;
    }

    currentUser = name;
    currentRoom = generateCode();

    roomData = {
        code: currentRoom,
        members: [currentUser],
        cart: [],
        activity: []
    };

    addActivity(`${currentUser} created this room.`);

    const rooms = getRooms();
    rooms[currentRoom] = roomData;

    saveRooms(rooms);
    openDashboard();
}

function joinRoom() {
    const name = $("name").value.trim();
    const code = $("code").value.trim().toUpperCase();

    if (!name) {
        showMessage("Please enter your name first.");
        $("name").focus();
        return;
    }

    if (!code) {
        showMessage("Please enter a room code.");
        return;
    }

    const rooms = getRooms();

    if (!rooms[code]) {
        showMessage("Room not found. Please check the code.");
        return;
    }

    currentUser = name;
    currentRoom = code;
    roomData = rooms[code];

    if (!roomData.members.includes(currentUser)) {
        roomData.members.push(currentUser);
        addActivity(`${currentUser} joined the room.`);
        saveCurrentRoom();
    }

    openDashboard();
}

function openDashboard() {
    $("welcome").classList.add("d-none");
    $("dashboard").classList.remove("d-none");

    $("headerUser").textContent = currentUser;
    $("roomCode").textContent = currentRoom;

    renderDashboard();
}

function saveCurrentRoom() {
    const rooms = getRooms();
    rooms[currentRoom] = roomData;
    saveRooms(rooms);
}

function addActivity(message) {
    roomData.activity.unshift({
        message: message,
        time: new Date().toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit"
        })
    });

    roomData.activity = roomData.activity.slice(0, 30);
}

function addItem(event) {
    event.preventDefault();

    const name = $("item").value.trim();
    const price = Number($("price").value);
    const quantity = Number($("qty").value);

    if (!name || price < 0 || !Number.isFinite(price) ||
        !Number.isInteger(quantity) || quantity < 1 || quantity > 99) {
        showToast("Please enter valid item details.");
        return;
    }

    const item = {
        id: Date.now() + Math.random(),
        name: name,
        price: price,
        quantity: quantity,
        addedBy: currentUser
    };

    roomData.cart.push(item);

    addActivity(
        `${currentUser} added ${quantity} × ${name}.`
    );

    saveCurrentRoom();

    $("addForm").reset();
    $("qty").value = 1;

    renderDashboard();
    showToast("Item added to shared cart!");
}

function removeItem(id) {
    const item = roomData.cart.find(product => product.id === id);

    if (!item) return;

    roomData.cart = roomData.cart.filter(product => product.id !== id);

    addActivity(`${currentUser} removed ${item.name}.`);

    saveCurrentRoom();
    renderDashboard();

    showToast("Item removed.");
}

function renderCart() {
    const cartList = $("cartList");
    cartList.innerHTML = "";

    $("empty").style.display = roomData.cart.length ? "none" : "block";

    let total = 0;

    roomData.cart.forEach(item => {
        const subtotal = item.price * item.quantity;
        total += subtotal;

        const row = document.createElement("div");
        row.className = "cart-item";

        const details = document.createElement("div");

        const title = document.createElement("h3");
        title.textContent = item.name;

        const info = document.createElement("small");
        info.textContent = `${item.quantity} × ₹${item.price.toFixed(2)} · Added by ${item.addedBy}`;

        details.append(title, info);

        const price = document.createElement("div");
        price.className = "cart-price";
        price.textContent = `₹${subtotal.toFixed(2)}`;

        const remove = document.createElement("button");
        remove.className = "remove-btn";
        remove.textContent = "Remove";
        remove.addEventListener("click", () => removeItem(item.id));

        row.append(details, price, remove);
        cartList.appendChild(row);
    });

    $("itemCount").textContent = roomData.cart.length;
    $("total").textContent = `₹${total.toFixed(2)}`;
}

function renderMembers() {
    $("members").innerHTML = "";

    $("memberCount").textContent =
        `${roomData.members.length} member${roomData.members.length !== 1 ? "s" : ""}`;

    roomData.members.forEach(name => {
        const member = document.createElement("div");
        member.className = "member";

        const avatar = document.createElement("div");
        avatar.className = "avatar";
        avatar.textContent = name.charAt(0).toUpperCase();

        const details = document.createElement("div");

        const strong = document.createElement("strong");
        strong.textContent = name;

        const small = document.createElement("small");
        small.textContent = name === currentUser ? "You · Active" : "Room member";

        details.append(strong, small);
        member.append(avatar, details);

        $("members").appendChild(member);
    });
}

function renderActivity() {
    $("activity").innerHTML = "";

    if (!roomData.activity.length) {
        $("activity").textContent = "No activity yet.";
        return;
    }

    roomData.activity.forEach(entry => {
        const row = document.createElement("div");
        row.className = "activity-item";

        const dot = document.createElement("div");
        dot.className = "activity-dot";

        const details = document.createElement("div");

        const message = document.createElement("p");
        message.textContent = entry.message;

        const time = document.createElement("small");
        time.textContent = entry.time;

        details.append(message, time);
        row.append(dot, details);

        $("activity").appendChild(row);
    });
}

function renderDashboard() {
    renderCart();
    renderMembers();
    renderActivity();
}

function printReceipt() {
    if (!roomData.cart.length) {
        showToast("Add items before printing a receipt.");
        return;
    }

    const total = roomData.cart.reduce(
        (sum, item) => sum + item.price * item.quantity, 0
    );

    const rows = roomData.cart.map(item => `
        <tr>
            <td>${escapeHTML(item.name)}</td>
            <td>${item.quantity}</td>
            <td>₹${item.price.toFixed(2)}</td>
            <td>₹${(item.price * item.quantity).toFixed(2)}</td>
        </tr>
    `).join("");

    const receiptWindow = window.open("", "_blank", "width=700,height=700");

    if (!receiptWindow) {
        showToast("Please allow pop-ups to print the receipt.");
        return;
    }

    receiptWindow.document.write(`
        <!DOCTYPE html>
        <html>
        <head>
            <title>CartShare Receipt</title>
            <style>
                body {
                    font-family: Arial, sans-serif;
                    padding: 35px;
                    color: #24213B;
                }
                h1 { color: #8065D8; }
                table {
                    width: 100%;
                    border-collapse: collapse;
                    margin-top: 25px;
                }
                th, td {
                    padding: 12px;
                    border-bottom: 1px solid #ddd;
                    text-align: left;
                }
                th { background: #F0EBFF; }
                .total {
                    text-align: right;
                    margin-top: 25px;
                    font-size: 22px;
                    font-weight: bold;
                }
            </style>
        </head>
        <body>
            <h1>CartShare</h1>
            <h3>Group Shopping Receipt</h3>
            <p>Room Code: ${currentRoom}</p>
            <p>Generated by: ${escapeHTML(currentUser)}</p>
            <p>Date: ${new Date().toLocaleString()}</p>

            <table>
                <tr>
                    <th>Item</th>
                    <th>Qty</th>
                    <th>Price</th>
                    <th>Subtotal</th>
                </tr>
                ${rows}
            </table>

            <div class="total">Total: ₹${total.toFixed(2)}</div>

            <p>Thank you for shopping together!</p>

            <script>
                window.onload = function() {
                    window.print();
                };
            <\/script>
        </body>
        </html>
    `);

    receiptWindow.document.close();
}

function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[character]);
}

function leaveRoom() {
    currentUser = "";
    currentRoom = "";
    roomData = null;

    $("dashboard").classList.add("d-none");
    $("welcome").classList.remove("d-none");

    $("name").value = "";
    $("code").value = "";
    $("headerUser").textContent = "Guest";

    showToast("You left the room.");
}

function copyRoomCode() {
    navigator.clipboard.writeText(currentRoom)
        .then(() => showToast("Room code copied!"))
        .catch(() => showToast("Copy not supported in this browser."));
}

/* Cross-tab synchronization */

window.addEventListener("storage", event => {
    if (event.key !== STORAGE_KEY || !currentRoom) return;

    const rooms = getRooms();

    if (!rooms[currentRoom]) return;

    roomData = rooms[currentRoom];
    renderDashboard();
});

/* Button and form events */

$("create").addEventListener("click", createRoom);
$("join").addEventListener("click", joinRoom);
$("addForm").addEventListener("submit", addItem);
$("print").addEventListener("click", printReceipt);
$("copy").addEventListener("click", copyRoomCode);
$("leave").addEventListener("click", leaveRoom);
