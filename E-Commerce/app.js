const firebaseConfig = {
    apiKey: "AIzaSyBIdc1aX_bGb5UjBVicHNlun1wOcZEEhuY",
    authDomain: "test-beb80.firebaseapp.com",
    projectId: "test-beb80",
    storageBucket: "test-beb80.firebasestorage.app",
    messagingSenderId: "470643900381",
    appId: "1:470643900381:web:ed224bf9ec6741c9a88034",
    measurementId: "G-30NR7GLEX4"
    }

firebase.initializeApp(firebaseConfig);

const db = firebase.firestore();
const auth = firebase.auth();


let userID = null;

auth.signInAnonymously()
    .then(() => {
        userID = auth.currentUser.uid;
        console.log("Anonymous UID:", userID);

        if (document.getElementById("products"))
        {
            renderProducts();
        }

        if (document.getElementById("cart-items"))
        {
            renderCart();
        }
    })
    .catch(err => console.error("Auth error:", err));




async function renderProducts() {
    const productsDiv = document.getElementById("products");
    productsDiv.innerHTML = "";

    try{
        const snapshot = await db.collection("products").get();
        snapshot.forEach(doc => {
            const product = doc.data();
            const imagePath = product.imagePath || `imgs/${doc.id}.png`;
            const rupeeIconPath = product.rupeeIconPath || `imgs/green-rupee.png`;
            productsDiv.innerHTML += `
                <div class="product-card">
                    <img src="${imagePath}" alt="${product.name}" width= "100">
                    
                    <div class="product-info">
                        <h2>${product.name}</h2>
                        <p>${product.price} <img src="${rupeeIconPath}" class="rupee-icon"> </p>
                    </div>
    
                    <div class="product-details">
                        <p>${product.description}</p>
                        <p>Stock: ${product.stock}</p>
                        <button onclick="addToCart('${doc.id}')">Add to Stash</button>
                    </div>
                </div>
            `;
        });

    }
    catch (err) {
    console.error("Error fetching products:", err);
    productsDiv.innerHTML = "<p>Failed to load products.</p>";
    }
}

window.addToCart = async function(productID) {
    if(!userID) return;

    const cartRef = db.collection("carts").doc(userID);
    const productRef = db.collection("products").doc(productID)

    try{
        const cartDoc = await cartRef.get();
        let items = cartDoc.exists ? cartDoc.data().items : [];
        
        //Get current product stock
        const productDoc = await productRef.get();
        if(!productDoc.exists) {
            showToast("Product not found!", "error");
            return
        }

        // No more products in stock
        const product = productDoc.data();
        if(product.stock <= 0) {
            showToast("Sorry, this item is out of stock!", "error");
            return;
        }

        // Adds to cart
        const existing = items.find(item => item.productID === productID)
        if(existing) {
            existing.quantity += 1;
        } else {
            items.push({ productID, quantity: 1})
        }

        await cartRef.set({ items });

        await productRef.update({
            stock: product.stock - 1
        });

        showToast("Added to stash!", "success");

        renderProducts()
        renderCart()
    } catch (err) {
        console.error("Error adding to cart:", err)
    }

}


async function renderCart() {
    const cartDiv = document.getElementById("cart-items");
    const totalDiv = document.getElementById("cart-total");

    if (!cartDiv) return;

    const cartRef = db.collection("carts").doc(userID);
    const doc = await cartRef.get();

    cartDiv.innerHTML = "";

    let total = 0;

    if (!doc.exists || !doc.data().items.length) {
        cartDiv.innerHTML = "<p>Your stash is empty!</p>";
        totalDiv.innerText = "Total: 0";
        return;
    }

    const items = doc.data().items;

    for (const cartItem of items) {
        const productDoc = await db.collection("products").doc(cartItem.productID).get()
        if (!productDoc.exists) continue;

        const product = productDoc.data();
        const imagePath = product.imagePath || `imgs/${cartItem.productID}.png`;
        const rupeeIconPath = product.rupeeIconPath || `imgs/green-rupee.png`;
        total += product.price * cartItem.quantity;
    
        cartDiv.innerHTML += `
          <div class="product-card">
            <img src="${imagePath}" alt="${product.name}" width="100">
            <div class="product-info">
              <h3>${product.name}</h3>
              <p>${product.price} <img src="${rupeeIconPath}" class="rupee-icon"></p>
              <p>Qty: ${cartItem.quantity}</p>
            </div>
            <button onclick="removeFromCart('${cartItem.productID}')">Remove From Stash</button>
          </div>
        `;
    }

    totalDiv.innerText = `Total: ${total} RUPEES`;
    

}

window.removeFromCart = async function(productID) {

    const cartRef = db.collection("carts").doc(userID);
    const doc = await cartRef.get();
    if (!doc.exists) return;

    let items = doc.data().items;
    items = items.filter(item => item.productID !== productID);
    await cartRef.set({ items });

    renderCart();
};

function showToast(message, type = 'success') {
    // Remove any existing toast
    const existingToast = document.querySelector('.toast-notification');
    if (existingToast) {
        existingToast.remove();
    }

    // Create new toast
    const toast = document.createElement('div');
    toast.className = `toast-notification toast-${type}`;
    toast.textContent = message;
    document.body.appendChild(toast);

    // Trigger animation
    setTimeout(() => {
        toast.classList.add('show');
    }, 10);

    // Remove toast after 3 seconds
    setTimeout(() => {
        toast.classList.remove('show');
        setTimeout(() => {
            toast.remove();
        }, 300);
    }, 3000);
}

window.purchaseCart = async function() {
    if (!userID) return;

    const cartRef = db.collection("carts").doc(userID);
    
    try {
        const doc = await cartRef.get();
        
        if (!doc.exists || !doc.data().items || doc.data().items.length === 0) {
            showToast("Your stash is empty!", "error");
            return;
        }

        // Clear the cart
        await cartRef.set({ items: [] });

        // Show success message
        showToast("OHH Your Items Will Arrive Shortly! 📦✨", "purchase");

        // Re-render cart to show it's empty
        renderCart();
    } catch (err) {
        console.error("Error purchasing cart:", err);
        showToast("Purchase failed. Please try again.", "error");
    }
};
