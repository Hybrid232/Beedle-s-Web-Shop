let cart = [];

window.addToCart = function(productId) {
    cart.push(productId);
    console.log("Cart:", cart);
    alert("Added to cart!");
}


window.addEventListener("load", async () => {
    const db = firebase.firestore();
    const productsDiv = document.getElementById("products");
    
    if (!productsDiv) {
        console.error("No #products container found in HTML!");
        return;
    }

   try {
        const snapshot = await db.collection("products").get();
        snapshot.forEach(doc => {
            const product = doc.data();
            productsDiv.innerHTML += `
                <div class="product-card">
                    <img src="${product.image}" alt="${product.name}" width= "100">
                    <h3>${product.name}</h3>
                    <p>${product.price} Rupees</p>
                    <p>${product.description}</p>
                    <button onclick="addToCart('${doc.id}')">Add to Stash</button>
                </div>
            `;
        });
    } catch (err) {
        console.error("Error fetching products:", err);
        productsDiv.innerHTML = "<p>Failed to load products.</p>";
    }
});