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

    try{
        const snapshot = await db.collection("products").get();
        snapshot.forEach(doc => {
            const product = doc.data();
            productsDiv.innerHTML += `
                <div class="product-card">
                    <img src="${product.image}" alt="${product.name}" width= "100">
                    
                    <div class="product-info">
                        <h2>${product.name}</h2>
                        <p>${product.price} <img src="${product['green-rupee']}" </p>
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
            alert("Product not found!")
            return
        }

        // No more products in stock
        const product = productDoc.data();
        if(product.stock <= 0) {
            alert("Sorry, this item is out of stock!")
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

        alert("Added to stash!");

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
        total += product.price * cartItem.quantity;
    
        cartDiv.innerHTML += `
          <div class="product-card">
            <img src="${product.image}" alt="${product.name}" width="100">
            <div class="product-info">
              <h3>${product.name}</h3>
              <p>${product.price} <img src="${product['green-rupee']}" class="rupee-icon"></p>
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
// window.removeFromCart = async function(productID) {
//     if(!userID) return;
  
//     const cartRef = db.collection("carts").doc(userID);
//     const productRef = db.collection("products").doc(productID);

//     try{
//         await db.runTransaction(async (transaction) => {
//             const cartDoc = await transaction.get(cartRef);
//             if (!cartDoc.exists) return;

//             let items = doc.data().items;

//             const itemIndex = items.findIndex(item => item.productID === productID)
//             if (itemIndex === -1) return;

//             items.splice(itemIndex, 1);

//             transaction.set(cartRef, { items });

//             const productDoc = await transaction.get(productRef);
//             if (!productDoc.exists) return;

//             const currentStock = productDoc.data().stock;
//             transaction.update(productRef, { stock: currentStock + quantityToReturn})

//         })

//         renderCart();
//         renderProducts();
//     } catch (err) {
//         console.error("Error removing from cart:", err);
//     }

   
// };